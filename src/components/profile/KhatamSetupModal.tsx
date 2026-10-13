import React, { useEffect, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import Text from '../TextWrapper';
import type { Khatam } from '../../types/khatam.types';
import { useKhatam } from '../../hooks/useKhatam';
import {
  KHATAM_TOTAL_JUZ,
  getDaysRemaining,
  getEndPageOfJuz,
  getNextJuz,
  getNextCompletedJuz,
  getPageProgressPercent,
  getPagesCompleted,
  TOTAL_MUSHAF_PAGES,
} from '../../services/profile/khatamHelpers';
import { recordCompletedKhatam } from '../../services/profile/khatamHistory';
import { ApiError } from '../../types/api.types';
import { authErrorMessage } from '../../utils/authErrors';

type Mode = 'setup' | 'manage';

type Props = {
  visible: boolean;
  mode: Mode;
  activeKhatam: Khatam | null;
  onClose: () => void;
};

const DAYS_PRESETS = [30, 60, 90, 180, 365] as const;
const MIN_DAYS = 1;
const MAX_DAYS = 3650;
const DEFAULT_DAYS = 30;

/** Parse a free-text days input into a validated integer. */
const parseDays = (text: string): number => {
  const n = parseInt(text.replace(/[^0-9]/g, ''), 10);
  if (Number.isNaN(n)) return 0;
  return Math.min(MAX_DAYS, Math.max(0, n));
};

export const KhatamSetupModal: React.FC<Props> = ({
  visible,
  mode,
  activeKhatam,
  onClose,
}) => {
  const khatam = useKhatam();

  // Text input is the source of truth while editing; the numeric value is
  // derived. Keeps the field editable even mid-typing (e.g. clearing it).
  const [daysText, setDaysText] = useState<string>(String(DEFAULT_DAYS));
  const [isCustomizing, setIsCustomizing] = useState(false);

  const targetDays = parseDays(daysText);
  const isValidDays = targetDays >= MIN_DAYS && targetDays <= MAX_DAYS;

  useEffect(() => {
    if (visible && mode === 'setup') {
      setDaysText(String(DEFAULT_DAYS));
      setIsCustomizing(false);
    }
  }, [visible, mode]);

  const backdropOpacity = useSharedValue(0);
  const cardScale = useSharedValue(0.85);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 180 });
      cardOpacity.value = withTiming(1, { duration: 160 });
      cardScale.value = withSpring(1, {
        damping: 14,
        stiffness: 180,
        mass: 0.9,
      });
    } else {
      backdropOpacity.value = 0;
      cardOpacity.value = 0;
      cardScale.value = 0.85;
    }
  }, [visible, backdropOpacity, cardOpacity, cardScale]);

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const handleStart = () => {
    if (!isValidDays) return;
    khatam.start.mutate(
      { targetDays },
      {
        onSuccess: () => onClose(),
        onError: (err) => {
          if (err instanceof ApiError && err.code === 'KHATAM_ALREADY_ACTIVE') {
            Alert.alert(
              'Khatam already active',
              'Complete your current khatam before starting a new one.',
            );
            return;
          }
          Alert.alert('Could not start khatam', authErrorMessage(err));
        },
      },
    );
  };

  const handleMarkJuz = () => {
    if (!activeKhatam) return;

    const nextCompleted = getNextCompletedJuz(activeKhatam);
    const nextJuz = Math.min(KHATAM_TOTAL_JUZ, nextCompleted);
    const endPage = getEndPageOfJuz(nextCompleted);
    // Never move lastPage backwards — reader sync or a previous juz mark
    // may already have advanced it further.
    const newLastPage = Math.max(activeKhatam.lastPage ?? 0, endPage);

    // Final juz → auto-complete the khatam.
    if (nextCompleted >= KHATAM_TOTAL_JUZ) {
      khatam.updateProgress.mutate(
        { completedJuz: KHATAM_TOTAL_JUZ, currentJuz: KHATAM_TOTAL_JUZ, lastPage: newLastPage },
        {
          onSuccess: () => {
            khatam.complete.mutate(undefined, {
              onSuccess: (completed) => {
                recordCompletedKhatam(completed);
                onClose();
              },
              onError: (err) =>
                Alert.alert('Could not complete', authErrorMessage(err)),
            });
          },
          onError: (err) =>
            Alert.alert('Could not update', authErrorMessage(err)),
        },
      );
      return;
    }

    khatam.updateProgress.mutate(
      { completedJuz: nextCompleted, currentJuz: nextJuz, lastPage: newLastPage },
      {
        onError: (err) =>
          Alert.alert('Could not update', authErrorMessage(err)),
      },
    );
  };

  const handleComplete = () => {
    Alert.alert(
      'Complete this khatam?',
      'Alhamdulillah! Mark this khatam as complete.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          style: 'default',
          onPress: () => {
            khatam.complete.mutate(undefined, {
              onSuccess: (completed) => {
                recordCompletedKhatam(completed);
                onClose();
              },
              onError: (err) => {
                Alert.alert('Could not complete', authErrorMessage(err));
              },
            });
          },
        },
      ],
    );
  };

  const isSetup = mode === 'setup';
  const title = isSetup ? 'Start a Khatam' : 'Manage Khatam';

  return (
    <Modal
      animationType="none"
      transparent
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
        <Pressable style={styles.backdropInner} onPress={onClose}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.kavWrap}
          >
            <Animated.View style={[styles.card, cardAnimatedStyle]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <TouchableOpacity
                  testID="khatam-modal-close"
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={18} color="#9CA3AF" />
                </TouchableOpacity>

                <View style={styles.headerWrap}>
                  <View style={styles.headerIconBubble}>
                    <Feather name="book" size={20} color="#047857" />
                  </View>
                  <Text variant="semibold" style={styles.title}>
                    {title}
                  </Text>
                </View>

                {isSetup ? (
                  <SetupBody
                    daysText={daysText}
                    onChangeDaysText={setDaysText}
                    targetDays={targetDays}
                    isValidDays={isValidDays}
                    isCustomizing={isCustomizing}
                    onToggleCustomize={() => setIsCustomizing((v) => !v)}
                    isPending={khatam.start.isPending}
                    onStart={handleStart}
                  />
                ) : activeKhatam ? (
                  <ManageBody
                    khatam={activeKhatam}
                    isMarkingJuz={khatam.updateProgress.isPending}
                    isCompleting={khatam.complete.isPending}
                    onMarkJuz={handleMarkJuz}
                    onComplete={handleComplete}
                  />
                ) : null}
              </Pressable>
            </Animated.View>
          </KeyboardAvoidingView>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

const SetupBody: React.FC<{
  daysText: string;
  onChangeDaysText: (v: string) => void;
  targetDays: number;
  isValidDays: boolean;
  isCustomizing: boolean;
  onToggleCustomize: () => void;
  isPending: boolean;
  onStart: () => void;
}> = ({
  daysText,
  onChangeDaysText,
  targetDays,
  isValidDays,
  isCustomizing,
  onToggleCustomize,
  isPending,
  onStart,
}) => {
  const activePreset = DAYS_PRESETS.find((d) => d === targetDays);

  return (
    <>
      <Text variant="regular" style={styles.setupIntro}>
        {isCustomizing
          ? 'Pick any number of days. You can finish early or take longer \u2014 the date is just a guide.'
          : 'Start right away with a 30-day Qur\u2019an goal. Customize anytime.'}
      </Text>

      <TouchableOpacity
        testID="khatam-modal-start"
        activeOpacity={0.9}
        onPress={onStart}
        disabled={isPending || !isValidDays}
        style={[
          styles.cta,
          (isPending || !isValidDays) && styles.ctaDisabled,
        ]}
      >
        {isPending ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text variant="semibold" style={styles.ctaText}>
              {isCustomizing && isValidDays
                ? `Start \u00b7 30 juz in ${targetDays} days`
                : 'Start now \u00b7 30 juz in 30 days'}
            </Text>
            <Feather name="arrow-right" size={16} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onToggleCustomize}
        style={styles.customizeLink}
      >
        <Feather
          name={isCustomizing ? 'chevron-up' : 'sliders'}
          size={13}
          color="#6B7280"
        />
        <Text variant="regular" style={styles.customizeText}>
          {isCustomizing ? 'Hide options' : 'Customize target'}
        </Text>
      </TouchableOpacity>

      {isCustomizing && (
        <>
          <Text variant="semibold" style={[styles.label, styles.labelSpaced]}>
            Finish in how many days?
          </Text>

          <View style={styles.presetRow}>
            {DAYS_PRESETS.map((d) => {
              const active = activePreset === d;
              return (
                <TouchableOpacity
                  key={d}
                  activeOpacity={0.85}
                  onPress={() => onChangeDaysText(String(d))}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                >
                  <Text
                    variant="semibold"
                    style={[
                      styles.presetChipText,
                      active && styles.presetChipTextActive,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              styles.daysInputRow,
              activePreset == null && styles.daysInputRowCustom,
              !isValidDays && styles.daysInputRowInvalid,
            ]}
          >
            <TextInput
              testID="khatam-modal-days-input"
              value={daysText}
              onChangeText={(t) =>
                onChangeDaysText(t.replace(/[^0-9]/g, '').slice(0, 4))
              }
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={4}
              placeholder="30"
              placeholderTextColor="#D1D5DB"
              style={styles.daysInput}
              selectTextOnFocus
            />
            <Text variant="regular" style={styles.daysInputUnit}>
              days
            </Text>
          </View>

          <Text
            variant="regular"
            style={[
              styles.helperText,
              !isValidDays && styles.helperTextInvalid,
            ]}
          >
            {isValidDays
              ? `Between 1 and ${MAX_DAYS} days`
              : `Enter a number between 1 and ${MAX_DAYS}`}
          </Text>

          <View style={styles.preview}>
            <Feather name="info" size={13} color="#047857" />
            <Text variant="regular" style={styles.previewText}>
              {isValidDays
                ? `30 juz \u00b7 ~${(30 / targetDays).toFixed(
                    1,
                  )} juz/day \u00b7 ~${Math.round(
                    TOTAL_MUSHAF_PAGES / targetDays,
                  )} pages/day`
                : 'Enter a number of days to see your daily pace.'}
            </Text>
          </View>
        </>
      )}
    </>
  );
};

const ManageBody: React.FC<{
  khatam: Khatam;
  isMarkingJuz: boolean;
  isCompleting: boolean;
  onMarkJuz: () => void;
  onComplete: () => void;
}> = ({ khatam, isMarkingJuz, isCompleting, onMarkJuz, onComplete }) => {
  const percent = getPageProgressPercent(khatam);
  const pagesRead = getPagesCompleted(khatam);
  const daysLeft = getDaysRemaining(khatam);
  const nextJuz = getNextJuz(khatam.currentJuz);

  return (
    <>
      <View style={styles.manageHero}>
        <Text variant="semibold" style={styles.manageBig}>
          {percent}%
        </Text>
        <Text variant="regular" style={styles.manageSub}>
          Page {khatam.lastPage ?? 0} of {TOTAL_MUSHAF_PAGES}
        </Text>
        <Text variant="regular" style={styles.manageSubTiny}>
          {pagesRead} of {TOTAL_MUSHAF_PAGES} pages
        </Text>
      </View>

      <View style={styles.manageTrack}>
        <View style={[styles.manageFill, { width: `${percent}%` }]} />
      </View>

      <View style={styles.manageMeta}>
        <Text variant="regular" style={styles.manageMetaText}>
          Juz {khatam.currentJuz}
        </Text>
        <Text variant="regular" style={styles.manageMetaText}>
          {daysLeft === 0 ? 'Deadline passed' : `${daysLeft} days left`}
        </Text>
      </View>

      <TouchableOpacity
        testID="khatam-modal-mark-juz"
        activeOpacity={0.9}
        onPress={onMarkJuz}
        disabled={isMarkingJuz || khatam.completedJuz >= khatam.targetJuz}
        style={[
          styles.actionBtn,
          styles.actionBtnPrimary,
          (isMarkingJuz || khatam.completedJuz >= khatam.targetJuz) &&
            styles.ctaDisabled,
        ]}
      >
        {isMarkingJuz ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Feather name="check" size={16} color="#FFFFFF" />
            <Text variant="semibold" style={styles.actionBtnPrimaryText}>
              {khatam.completedJuz >= khatam.targetJuz
                ? 'All juz complete'
                : `Mark juz ${nextJuz} complete`}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        testID="khatam-modal-complete"
        activeOpacity={0.85}
        onPress={onComplete}
        disabled={isCompleting}
        style={[styles.actionBtn, styles.actionBtnGhost]}
      >
        <Feather name="award" size={16} color="#047857" />
        <Text variant="semibold" style={styles.actionBtnGhostText}>
          I've finished the Khatam
        </Text>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.45)' },
  backdropInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  kavWrap: { width: '100%', alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingVertical: 26,
    paddingHorizontal: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 12,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    zIndex: 2,
  },

  headerWrap: { alignItems: 'center', marginBottom: 18 },
  headerIconBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: { color: '#111827', fontSize: 18, letterSpacing: -0.3 },
  setupIntro: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 8,
  },

  label: { color: '#374151', fontSize: 13, marginBottom: 10, marginLeft: 2 },
  labelSpaced: { marginTop: 20 },

  presetRow: { flexDirection: 'row', gap: 8 },
  presetChip: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingVertical: 10,
    alignItems: 'center',
  },
  presetChipActive: { borderColor: '#059669', backgroundColor: '#ECFDF5' },
  presetChipText: { color: '#111827', fontSize: 14, letterSpacing: -0.2 },
  presetChipTextActive: { color: '#047857' },

  daysInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  daysInputRowCustom: { borderColor: '#059669', backgroundColor: '#ECFDF5' },
  daysInputRowInvalid: { borderColor: '#F87171', backgroundColor: '#FEF2F2' },
  daysInput: {
    color: '#047857',
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.4,
    minWidth: 70,
    textAlign: 'center',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  daysInputUnit: { color: '#6B7280', fontSize: 14 },

  helperText: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 6,
    marginLeft: 4,
  },
  helperTextInvalid: { color: '#DC2626' },

  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  previewText: { color: '#047857', fontSize: 11, flex: 1, lineHeight: 15 },

  cta: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 22,
    paddingVertical: 15,
    gap: 8,
  },
  ctaDisabled: { opacity: 0.6 },
  ctaText: { color: '#FFFFFF', fontSize: 15 },

  customizeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  customizeText: { color: '#6B7280', fontSize: 12 },

  manageHero: { alignItems: 'center', marginBottom: 12 },
  manageBig: {
    color: '#111827',
    fontSize: 44,
    letterSpacing: -1.4,
    lineHeight: 48,
  },
  manageSub: { color: '#374151', fontSize: 14, marginTop: 4 },
  manageSubTiny: { color: '#9CA3AF', fontSize: 11, marginTop: 3 },
  manageTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
    marginBottom: 14,
    marginTop: 12,
  },
  manageFill: { height: '100%', borderRadius: 5, backgroundColor: '#059669' },
  manageMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  manageMetaText: { color: '#6B7280', fontSize: 12 },

  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    paddingVertical: 14,
    gap: 8,
  },
  actionBtnPrimary: { backgroundColor: '#059669' },
  actionBtnPrimaryText: { color: '#FFFFFF', fontSize: 14 },
  actionBtnGhost: {
    marginTop: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  actionBtnGhostText: { color: '#047857', fontSize: 14 },
});
