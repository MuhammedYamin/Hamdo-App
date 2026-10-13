import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import Feather from 'react-native-vector-icons/Feather';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';

import Text from '../../../components/TextWrapper';
import { KhatamSetupModal } from '../../../components/profile/KhatamSetupModal';
import { ProfileStackParamList } from '../../../navigation/types';
import { useKhatam } from '../../../hooks/useKhatam';
import {
  getDaysRemaining,
  getStatusLabel,
  getPageProgressPercent,
  getPagesCompleted,
  TOTAL_MUSHAF_PAGES,
} from '../../../services/profile/khatamHelpers';
import {
  getCompletedKhatams,
  clearKhatamHistory,
} from '../../../services/profile/khatamHistory';
import {
  getBestDayMinutes,
  getAllTimeMinutes,
  getDailyMinutes,
} from '../../../services/profile/readingSession';
import { formatRelativeTimeShort } from '../../../utils/formatRelativeTime';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Khatam'>;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Hero ring geometry
const RING_SIZE = 176;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const CENTER = RING_SIZE / 2;

// Green ring gradient
const RING_COLORS = ['#34D399', '#10B981', '#047857'];

let heroRingId = 0;

// Mon-Sun labels, index 0 = Monday
const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const getHeatColor = (min: number): string => {
  if (min <= 0) return '#F3F4F6';
  if (min < 15) return '#D1FAE5';
  if (min < 30) return '#6EE7B7';
  if (min < 60) return '#10B981';
  return '#047857';
};

const toDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const buildCurrentWeek = (): { date: string; label: string; isToday: boolean }[] => {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const monday = new Date(now);
  monday.setDate(now.getDate() - daysSinceMonday);

  const today = toDateKey(now);
  const out: { date: string; label: string; isToday: boolean }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    out.push({
      date: toDateKey(d),
      label: WEEK_LABELS[i],
      isToday: toDateKey(d) === today,
    });
  }
  return out;
};

export default function KhatamScreen() {
  const navigation = useNavigation<Nav>();
  const khatam = useKhatam();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState<'setup' | 'manage'>('setup');
  const [history, setHistory] = useState(() => getCompletedKhatams());
  const [dailyMinutes, setDailyMinutes] = useState(() => getDailyMinutes('quran', 7));
  const [bestDay, setBestDay] = useState(() => getBestDayMinutes('quran'));
  const [allTime, setAllTime] = useState(() => getAllTimeMinutes('quran'));
  const [clearConfirmVisible, setClearConfirmVisible] = useState(false);

  // Refresh local caches on mount and whenever the modal closes.
  const refreshLocalStats = useCallback(() => {
    setHistory(getCompletedKhatams());
    setDailyMinutes(getDailyMinutes('quran', 7));
    setBestDay(getBestDayMinutes('quran'));
    setAllTime(getAllTimeMinutes('quran'));
  }, []);

  useEffect(() => {
    refreshLocalStats();
  }, [refreshLocalStats]);

  const active = khatam.activeKhatam;
  const percent = active ? getPageProgressPercent(active) : 0;
  const pagesRead = active ? getPagesCompleted(active) : 0;
  const daysLeft = active ? getDaysRemaining(active) : 0;
  const status = active ? getStatusLabel(active) : 'On schedule';

  // Hero ring animation
  const gradientId = useMemo(() => `khatamRing-${++heroRingId}`, []);
  const drawProgress = useSharedValue(0);

  useEffect(() => {
    drawProgress.value = 0;
    const timer = setTimeout(() => {
      drawProgress.value = withTiming(active ? percent / 100 : 0, {
        duration: 1400,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [percent, active, drawProgress]);

  const ringAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - drawProgress.value),
  }));

  // ─── Clear-history confirm modal animation ───
  const confirmBackdrop = useSharedValue(0);
  const confirmCardScale = useSharedValue(0.85);
  const confirmCardOpacity = useSharedValue(0);

  useEffect(() => {
    if (clearConfirmVisible) {
      confirmBackdrop.value = withTiming(1, { duration: 180 });
      confirmCardOpacity.value = withTiming(1, { duration: 160 });
      confirmCardScale.value = withSpring(1, {
        damping: 14,
        stiffness: 180,
        mass: 0.9,
      });
    } else {
      confirmBackdrop.value = 0;
      confirmCardOpacity.value = 0;
      confirmCardScale.value = 0.85;
    }
  }, [clearConfirmVisible, confirmBackdrop, confirmCardOpacity, confirmCardScale]);

  const confirmBackdropStyle = useAnimatedStyle(() => ({
    opacity: confirmBackdrop.value,
  }));
  const confirmCardStyle = useAnimatedStyle(() => ({
    opacity: confirmCardOpacity.value,
    transform: [{ scale: confirmCardScale.value }],
  }));

  const handleConfirmClear = useCallback(() => {
    clearKhatamHistory();
    setHistory([]);
    setClearConfirmVisible(false);
  }, []);

  const openSetup = useCallback(() => {
    setModalMode('setup');
    setModalVisible(true);
  }, []);

  const openManage = useCallback(() => {
    setModalMode('manage');
    setModalVisible(true);
  }, []);

  const continueReading = useCallback(() => {
    const target = active?.lastPage ?? 1;
    navigation.navigate('QuranReader', { mode: 'page', targetId: target });
  }, [navigation, active]);

  const handleModalClose = useCallback(() => {
    setModalVisible(false);
    setTimeout(refreshLocalStats, 250);
  }, [refreshLocalStats]);

  // ─── Week summary ───
  const week = useMemo(() => buildCurrentWeek(), []);
  const minutesByDate = useMemo(() => {
    const map = new Map(dailyMinutes.map((d) => [d.date, d.minutes]));
    return map;
  }, [dailyMinutes]);

  const weeklyTotal = week.reduce(
    (sum, d) => sum + (minutesByDate.get(d.date) ?? 0),
    0,
  );
  const activeDays = week.filter((d) => (minutesByDate.get(d.date) ?? 0) > 0).length;

  return (
    <View style={styles.root}>
      {/* Top gradient */}
      <LinearGradient
        colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
        locations={[0, 0.1, 0.4, 0.85]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={styles.topGradient}
      />

      {/* Header */}
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeHeader}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            testID="khatam-back"
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
            style={styles.backBtn}
          >
            <Feather name="arrow-left" size={20} color="#111827" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerArabic}>ختم القرآن</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>
      </SafeAreaView>

      {/* Sheet */}
      <ScrollView
        style={styles.sheet}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero ring */}
        <View style={styles.heroWrap}>
          <View style={styles.ringWrap}>
            <Svg
              width={RING_SIZE}
              height={RING_SIZE}
              viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            >
              <Defs>
                <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={RING_COLORS[0]} />
                  <Stop offset="0.5" stopColor={RING_COLORS[1]} />
                  <Stop offset="1" stopColor={RING_COLORS[2]} />
                </SvgLinearGradient>
              </Defs>

              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RING_RADIUS}
                stroke="#F3F4F6"
                strokeWidth={RING_STROKE}
                fill="transparent"
              />

              <AnimatedCircle
                cx={CENTER}
                cy={CENTER}
                r={RING_RADIUS}
                stroke={`url(#${gradientId})`}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                fill="transparent"
                strokeDasharray={[RING_CIRCUMFERENCE, RING_CIRCUMFERENCE]}
                strokeDashoffset={RING_CIRCUMFERENCE}
                animatedProps={ringAnimatedProps}
                rotation={-90}
                origin={`${CENTER}, ${CENTER}`}
              />
            </Svg>

            <View style={styles.ringCenter} pointerEvents="none">
              {active ? (
                <>
                  <Text variant="semibold" style={styles.ringPercent}>
                    {percent}%
                  </Text>
                  <Text variant="regular" style={styles.ringLabel}>
                    completed
                  </Text>
                </>
              ) : (
                <>
                  <Feather name="book-open" size={34} color="#047857" />
                  <Text variant="semibold" style={styles.ringEmptyTitle}>
                    No khatam
                  </Text>
                  <Text variant="regular" style={styles.ringEmptyLabel}>
                    Start one below
                  </Text>
                </>
              )}
            </View>
          </View>

          {active ? (
            <>
              <Text variant="semibold" style={styles.heroMeta}>
                Page {active.lastPage ?? 0} of {TOTAL_MUSHAF_PAGES}
              </Text>
              <Text variant="regular" style={styles.heroSub}>
                {pagesRead} of {TOTAL_MUSHAF_PAGES} pages read
              </Text>
              <View style={styles.heroStatusRow}>
                <View
                  style={[
                    styles.statusChip,
                    status === 'Behind'
                      ? styles.statusChipWarn
                      : styles.statusChipOk,
                  ]}
                >
                  <Feather
                    name={status === 'Behind' ? 'alert-triangle' : 'check-circle'}
                    size={11}
                    color={status === 'Behind' ? '#B45309' : '#047857'}
                  />
                  <Text
                    variant="semibold"
                    style={[
                      styles.statusChipText,
                      status === 'Behind'
                        ? styles.statusChipTextWarn
                        : styles.statusChipTextOk,
                    ]}
                  >
                    {status}
                  </Text>
                </View>
                <Text variant="regular" style={styles.heroDaysLeft}>
                  {daysLeft === 0
                    ? 'Deadline passed'
                    : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
                </Text>
              </View>
            </>
          ) : (
            <Text variant="regular" style={styles.heroEmptySub}>
              Begin a journey through the entire Qur'an
            </Text>
          )}
        </View>

        {/* Stats — Quran-specific only */}
        <View style={styles.statsRow}>
          <View style={styles.statTile}>
            <View style={[styles.statIconCircle, styles.statIconGreen]}>
              <Feather name="award" size={18} color="#047857" />
            </View>
            <Text variant="semibold" style={styles.statValue}>
              {history.length}
            </Text>
            <Text variant="regular" style={styles.statLabel}>
              Khatams
            </Text>
          </View>

          <View style={styles.statTile}>
            <View style={[styles.statIconCircle, styles.statIconLime]}>
              <Feather name="trending-up" size={18} color="#047857" />
            </View>
            <Text variant="semibold" style={styles.statValue}>
              {bestDay}m
            </Text>
            <Text variant="regular" style={styles.statLabel}>
              Best day
            </Text>
          </View>

          <View style={styles.statTile}>
            <View style={[styles.statIconCircle, styles.statIconTeal]}>
              <Feather name="clock" size={18} color="#047857" />
            </View>
            <Text variant="semibold" style={styles.statValue}>
              {allTime >= 60 ? `${Math.round(allTime / 60)}h` : `${allTime}m`}
            </Text>
            <Text variant="regular" style={styles.statLabel}>
              All time
            </Text>
          </View>
        </View>

        {/* Current khatam card */}
        {active ? (
          <View style={styles.currentCard}>
            <View style={styles.currentTopRow}>
              <Text variant="semibold" style={styles.currentTitle}>
                Current Khatam
              </Text>
            </View>

            <View style={styles.currentProgressTrack}>
              <View
                style={[styles.currentProgressFill, { width: `${percent}%` }]}
              />
            </View>

            <View style={styles.currentMetaRow}>
              <Text variant="regular" style={styles.currentMeta}>
                Juz {active.currentJuz} · Page {active.lastPage ?? '—'}
              </Text>
              <Text variant="regular" style={styles.currentMeta}>
                {pagesRead} / {TOTAL_MUSHAF_PAGES} pages
              </Text>
            </View>

            <View style={styles.currentActions}>
              <TouchableOpacity
                testID="khatam-continue"
                activeOpacity={0.9}
                onPress={continueReading}
                style={styles.primaryCta}
              >
                <Text variant="semibold" style={styles.primaryCtaText}>
                  Continue reading
                </Text>
                <Feather name="arrow-right" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                testID="khatam-manage"
                activeOpacity={0.85}
                onPress={openManage}
                style={styles.ghostCta}
              >
                <Feather name="sliders" size={16} color="#047857" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            testID="khatam-start-cta"
            activeOpacity={0.9}
            onPress={openSetup}
            style={styles.startCard}
          >
            <Feather name="plus-circle" size={20} color="#FFFFFF" />
            <Text variant="semibold" style={styles.startCardText}>
              Start a new Khatam
            </Text>
          </TouchableOpacity>
        )}

        {/* Consistency — Mon to Sun, week names inside circles */}
        <View style={styles.section}>
          <Text variant="semibold" style={styles.sectionTitle}>
            Reading consistency
          </Text>
          <View style={styles.heatmapRow}>
            {week.map((d) => {
              const minutes = minutesByDate.get(d.date) ?? 0;
              return (
                <View key={d.date} style={styles.heatmapCol}>
                  <View
                    style={[
                      styles.heatmapCell,
                      { backgroundColor: getHeatColor(minutes) },
                      d.isToday && styles.heatmapCellToday,
                    ]}
                  >
                    <Text
                      variant="semibold"
                      style={[
                        styles.heatmapCellLetter,
                        minutes > 0 && styles.heatmapCellLetterActive,
                      ]}
                    >
                      {d.label}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
          <Text variant="regular" style={styles.heatmapSummary}>
            {weeklyTotal === 0
              ? 'No Qur\u2019an reading this week'
              : `This week · ${weeklyTotal} min · ${activeDays} active ${
                  activeDays === 1 ? 'day' : 'days'
                }`}
          </Text>
        </View>

        {/* History */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text variant="semibold" style={styles.sectionTitleInline}>
              Past Khatams
            </Text>
            {history.length > 0 ? (
              <TouchableOpacity
                testID="khatam-clear-history"
                onPress={() => setClearConfirmVisible(true)}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.clearBtn}
              >
                <Feather name="trash-2" size={14} color="#9CA3AF" />
              </TouchableOpacity>
            ) : null}
          </View>

          {history.length === 0 ? (
            <View style={styles.historyEmpty}>
              <Feather name="award" size={28} color="#D1D5DB" />
              <Text variant="regular" style={styles.historyEmptyText}>
                Complete your first Khatam to see it here
              </Text>
            </View>
          ) : (
            <View style={styles.historyList}>
              {history.map((h) => {
                const days =
                  Math.round(
                    (new Date(h.completedAt).getTime() -
                      new Date(h.startedAt).getTime()) /
                      (24 * 60 * 60 * 1000),
                  ) || 1;
                return (
                  <View key={h.id} style={styles.historyRow}>
                    <View style={styles.historyIconBubble}>
                      <Feather name="award" size={16} color="#047857" />
                    </View>
                    <View style={styles.historyBody}>
                      <Text variant="semibold" style={styles.historyTitle}>
                        {h.targetJuz} juz · {days} {days === 1 ? 'day' : 'days'}
                      </Text>
                      <Text variant="regular" style={styles.historyMeta}>
                        Completed{' '}
                        {formatRelativeTimeShort(
                          new Date(h.completedAt).getTime(),
                        )}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {khatam.isLoading ? (
          <ActivityIndicator color="#047857" style={styles.loader} />
        ) : null}
      </ScrollView>

      <KhatamSetupModal
        visible={modalVisible}
        mode={modalMode}
        activeKhatam={khatam.activeKhatam}
        onClose={handleModalClose}
      />

      {/* Clear-history confirmation modal */}
      <Modal
        animationType="none"
        transparent
        visible={clearConfirmVisible}
        onRequestClose={() => setClearConfirmVisible(false)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <Animated.View style={[styles.confirmBackdrop, confirmBackdropStyle]}>
          <Pressable
            style={styles.confirmBackdropInner}
            onPress={() => setClearConfirmVisible(false)}
          >
            <Animated.View style={[styles.confirmCard, confirmCardStyle]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.confirmIconBubble}>
                  <Feather name="trash-2" size={22} color="#DC2626" />
                </View>

                <Text variant="semibold" style={styles.confirmTitle}>
                  Clear past khatams?
                </Text>
                <Text variant="regular" style={styles.confirmBody}>
                  This removes your {history.length}{' '}
                  {history.length === 1 ? 'khatam' : 'khatams'} from this
                  device. This cannot be undone.
                </Text>

                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    testID="khatam-clear-cancel"
                    activeOpacity={0.85}
                    onPress={() => setClearConfirmVisible(false)}
                    style={styles.confirmCancelBtn}
                  >
                    <Text variant="semibold" style={styles.confirmCancelText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    testID="khatam-clear-confirm"
                    activeOpacity={0.85}
                    onPress={handleConfirmClear}
                    style={styles.confirmDeleteBtn}
                  >
                    <Text variant="semibold" style={styles.confirmDeleteText}>
                      Clear
                    </Text>
                  </TouchableOpacity>
                </View>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#121212' },

  topGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: SCREEN_HEIGHT * 0.4,
  },

  safeHeader: { zIndex: 10 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 18,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerArabic: {
    fontSize: 30,
    color: '#FFFFFF',
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerSpacer: { width: 42 },

  sheet: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 60,
  },

  heroWrap: { alignItems: 'center', marginTop: 4, marginBottom: 24 },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPercent: {
    color: '#111827',
    fontSize: 40,
    letterSpacing: -1.4,
    lineHeight: 46,
  },
  ringLabel: { color: '#6B7280', fontSize: 12, marginTop: 2, letterSpacing: 0.3 },
  ringEmptyTitle: {
    color: '#047857',
    fontSize: 15,
    marginTop: 8,
    letterSpacing: -0.2,
  },
  ringEmptyLabel: { color: '#9CA3AF', fontSize: 11, marginTop: 2 },
  heroMeta: {
    color: '#111827',
    fontSize: 16,
    marginTop: 14,
    letterSpacing: -0.2,
  },
  heroSub: { color: '#6B7280', fontSize: 12, marginTop: 3 },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusChipOk: { backgroundColor: '#ECFDF5' },
  statusChipWarn: { backgroundColor: '#FEF3C7' },
  statusChipText: { fontSize: 11, letterSpacing: 0.2 },
  statusChipTextOk: { color: '#047857' },
  statusChipTextWarn: { color: '#B45309' },
  heroDaysLeft: { color: '#6B7280', fontSize: 12 },
  heroEmptySub: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },

  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statTile: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#0e3611',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  statIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statIconGreen: { backgroundColor: '#ECFDF5' },
  statIconLime: { backgroundColor: '#F0FDF4' },
  statIconTeal: { backgroundColor: '#CCFBF1' },
  statValue: { color: '#111827', fontSize: 22, letterSpacing: -0.5 },
  statLabel: {
    color: '#9CA3AF',
    fontSize: 9,
    marginTop: 2,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },

  currentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  currentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  currentTitle: { color: '#111827', fontSize: 15 },
  currentProgressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
    marginBottom: 14,
  },
  currentProgressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#059669',
  },
  currentMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  currentMeta: { color: '#6B7280', fontSize: 12 },
  currentActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 20,
    paddingVertical: 12,
    gap: 8,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 14 },
  ghostCta: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
  },

  startCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 24,
    paddingVertical: 18,
    gap: 10,
    marginBottom: 24,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 5,
  },
  startCardText: { color: '#FFFFFF', fontSize: 15 },

  section: { marginBottom: 28 },
  sectionTitle: {
    color: '#111827',
    fontSize: 15,
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleInline: {
    color: '#111827',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  clearBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },

  // Heatmap — Mon to Sun, round circles, letter inside
  heatmapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heatmapCol: { alignItems: 'center' },
  heatmapCell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapCellToday: {
    borderWidth: 2,
    borderColor: '#047857',
  },
  heatmapCellLetter: {
    fontSize: 13,
    color: '#6B7280',
  },
  heatmapCellLetterActive: {
    color: '#FFFFFF',
  },
  heatmapSummary: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },

  historyList: { gap: 10 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    gap: 12,
  },
  historyIconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBody: { flex: 1 },
  historyTitle: { color: '#111827', fontSize: 14, marginBottom: 2 },
  historyMeta: { color: '#9CA3AF', fontSize: 11 },
  historyEmpty: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  historyEmptyText: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center',
  },

  loader: { marginTop: 8 },

  // Clear-history confirm modal
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  confirmBackdropInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingVertical: 24,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 12,
  },
  confirmIconBubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    color: '#111827',
    fontSize: 17,
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  confirmBody: {
    color: '#6B7280',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: { color: '#374151', fontSize: 14 },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteText: { color: '#FFFFFF', fontSize: 14 },
});
