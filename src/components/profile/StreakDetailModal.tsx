import React, { useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import Text from '../TextWrapper';

type Props = {
  visible: boolean;
  onClose: () => void;
  current: number;
  longest: number;
  activeDates: string[];
};

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const toLocalDateString = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const buildLast7Days = (): {
  date: string;
  dayLetter: string;
  isToday: boolean;
}[] => {
  const out: { date: string; dayLetter: string; isToday: boolean }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    out.push({
      date: toLocalDateString(d),
      dayLetter: DAY_LETTERS[d.getDay()],
      isToday: i === 0,
    });
  }
  return out;
};

const motivation = (current: number, longest: number): string => {
  if (current === 0) {
    return 'Open Hamdoo tomorrow to start a new streak.';
  }
  if (current === 1 && longest <= 1) {
    return 'Great start. Come back tomorrow to build it.';
  }
  if (current === longest) {
    return 'New personal best — keep it going!';
  }
  const toGo = longest - current + 1;
  return `${toGo} more ${toGo === 1 ? 'day' : 'days'} to beat your record of ${longest}.`;
};

export const StreakDetailModal: React.FC<Props> = ({
  visible,
  onClose,
  current,
  longest,
  activeDates,
}) => {
  const days = useMemo(buildLast7Days, [visible]);
  const activeSet = useMemo(() => new Set(activeDates), [activeDates]);

  const totalDays = activeDates.length;
  const motivationText = motivation(current, longest);

  // ─── Entry animation ───
  const backdropOpacity = useSharedValue(0);
  const cardScale = useSharedValue(0.85);
  const cardOpacity = useSharedValue(0);

  React.useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 180 });
      cardOpacity.value = withTiming(1, { duration: 160 });
      cardScale.value = withSpring(1, {
        damping: 14,
        stiffness: 180,
        mass: 0.9,
      });
    } else {
      // Reset for next open. No exit animation — modal unmounts instantly.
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
          <Animated.View style={[styles.card, cardAnimatedStyle]}>
            <Pressable onPress={(e) => e.stopPropagation()}>
                        {/* Hero */}
              <View style={styles.heroWrap}>
                <Text style={styles.fireEmoji}>🔥</Text>
                <Text variant="semibold" style={styles.heroNumber}>
                  {current}
                </Text>
                <Text variant="regular" style={styles.heroLabel}>
                  day streak
                </Text>
              </View>

              {/* 7-day strip */}
              <View style={styles.stripRow}>
                {days.map(({ date, dayLetter, isToday }) => {
                  const active = activeSet.has(date);
                  const dotStyles = [
                    styles.dayDot,
                    active ? styles.dayDotActive : styles.dayDotInactive,
                  ];
                  if (isToday && !active) dotStyles.push(styles.dayDotToday);

                  return (
                    <View key={date} style={styles.dayCol}>
                      <View style={dotStyles}>
                        <Text
                          variant="semibold"
                          style={[
                            styles.dayLetter,
                            active
                              ? styles.dayLetterActive
                              : styles.dayLetterInactive,
                          ]}
                        >
                          {dayLetter}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Stats row */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text variant="semibold" style={styles.statValue}>
                    {longest}
                  </Text>
                  <Text variant="regular" style={styles.statLabel}>
                    LONGEST
                  </Text>
                </View>

                <View style={styles.statsDivider} />

                <View style={styles.statBox}>
                  <Text variant="semibold" style={styles.statValue}>
                    {totalDays}
                  </Text>
                  <Text variant="regular" style={styles.statLabel}>
                    TOTAL DAYS
                  </Text>
                </View>
              </View>

              {/* Motivation */}
              <Text variant="regular" style={styles.motivation}>
                {motivationText}
              </Text>

              {/* Close CTA */}
              <TouchableOpacity
                testID="streak-modal-continue"
                activeOpacity={0.85}
                onPress={onClose}
                style={styles.cta}
              >
                <Text variant="semibold" style={styles.ctaText}>
                  Keep going
                </Text>
              </TouchableOpacity>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  backdropInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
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

  heroWrap: {
    alignItems: 'center',
    marginTop: 4,
  },
  fireEmoji: {
    fontSize: 44,
    lineHeight: 52,
    marginBottom: 4,
  },
  heroNumber: {
    color: '#111827',
    fontSize: 44,
    letterSpacing: -1.5,
    lineHeight: 50,
  },
  heroLabel: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 2,
    letterSpacing: 0.2,
  },

  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginTop: 24,
    marginBottom: 24,
  },
  dayCol: {
    alignItems: 'center',
  },
  dayDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDotActive: {
    backgroundColor: '#F97316',
  },
  dayDotInactive: {
    backgroundColor: '#F3F4F6',
  },
  dayDotToday: {
    borderWidth: 2,
    borderColor: '#F97316',
    backgroundColor: '#FFFFFF',
  },
  dayLetter: {
    fontSize: 12,
  },
  dayLetterActive: {
    color: '#FFFFFF',
  },
  dayLetterInactive: {
    color: '#9CA3AF',
  },

  statsRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    backgroundColor: '#F9FAFB',
    borderRadius: 18,
    paddingVertical: 14,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statsDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
  statValue: {
    color: '#111827',
    fontSize: 20,
    letterSpacing: -0.4,
  },
  statLabel: {
    color: '#9CA3AF',
    fontSize: 9,
    marginTop: 3,
    letterSpacing: 1.4,
  },

  motivation: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 22,
    marginBottom: 20,
    paddingHorizontal: 4,
  },

  cta: {
    alignSelf: 'stretch',
    backgroundColor: '#111827',
    borderRadius: 22,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
