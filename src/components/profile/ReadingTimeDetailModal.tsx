import React, { useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  Pressable,
  Image,
  StyleSheet,
  StatusBar,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import Text from '../TextWrapper';

type ReaderType = 'quran' | 'kitab';

type Props = {
  visible: boolean;
  onClose: () => void;
  type: ReaderType;
  weeklyMinutes: number;
  dailyMinutes: { date: string; minutes: number }[];
  bestDayMinutes: number;
  allTimeMinutes: number;
};

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const formatMinutes = (min: number): string => {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

/** Convert a YYYY-MM-DD local date string to a 0-6 index (0 = Sunday). */
const dayLetterFor = (dateStr: string): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return DAY_LETTERS[date.getDay()];
};



const motivationText = (
  type: ReaderType,
  weekly: number,
  all: number,
  best: number,
): string => {
  const noun = type === 'quran' ? "Qur'an" : 'Kitab';
  if (weekly === 0 && all === 0) {
    return `Open the ${noun} reader to start tracking your time.`;
  }
  if (weekly === 0) {
    return `No ${noun} reading this week. Pick it back up.`;
  }
  if (best > 0 && weekly >= best) {
    return `New personal best week — beautiful consistency.`;
  }
  if (best > 0) {
    return `Your best day was ${best} minutes. Keep going.`;
  }
  return `Every minute with the ${noun} adds up.`;
};

/**
 * Reading-time modal — mirrors StreakDetailModal's layout and entry
 * animation. Shows the weekly total in the hero, a 7-day activity strip,
 * a Best-day + All-time stats row, a motivation line, and a CTA.
 */
export const ReadingTimeDetailModal: React.FC<Props> = ({
  visible,
  onClose,
  type,
  weeklyMinutes,
  dailyMinutes,
  bestDayMinutes,
  allTimeMinutes,
}) => {
  // ─── Entry animation (identical to StreakDetailModal) ───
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

  // ─── Type-specific theme ───
  const theme = useMemo(() => {
    if (type === 'quran') {
      return {
        icon: require('../../../assets/images/icons/quran.webp'),
        activeColor: '#10B981',
        inactiveColor: '#F3F4F6',
        title: "Qur'an",
      };
    }
    return {
      icon: require('../../../assets/images/icons/kithab.webp'),
      activeColor: '#F97316',
      inactiveColor: '#F3F4F6',
      title: 'Kitab',
    };
  }, [type]);

  const todayKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const motivation = motivationText(
    type,
    weeklyMinutes,
    allTimeMinutes,
    bestDayMinutes,
  );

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
                <Image
                  source={theme.icon}
                  style={styles.heroIcon}
                  resizeMode="contain"
                />
                <Text variant="semibold" style={styles.heroNumber}>
                  {formatMinutes(weeklyMinutes)}
                </Text>
                <Text variant="regular" style={styles.heroLabel}>
                  this week · {theme.title}
                </Text>
              </View>

              {/* 7-day strip */}
              <View style={styles.stripRow}>
                {dailyMinutes.map(({ date, minutes }) => {
                  const active = minutes > 0;
                  const today = date === todayKey;

                  const dotStyle: any[] = [
                    styles.dayDot,
                    { backgroundColor: active ? theme.activeColor : theme.inactiveColor },
                  ];
                  if (today && !active) {
                    dotStyle.push({
                      backgroundColor: '#FFFFFF',
                      borderWidth: 2,
                      borderColor: theme.activeColor,
                    });
                  } else if (today) {
                    dotStyle.push({
                      borderWidth: 2,
                      borderColor: '#111827',
                    });
                  }

                  return (
                    <View key={date} style={styles.dayCol}>
                      <View style={dotStyle}>
                        <Text
                          variant="semibold"
                          style={[
                            styles.dayLetter,
                            { color: active ? '#FFFFFF' : '#9CA3AF' },
                          ]}
                        >
                          {dayLetterFor(date)}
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
                    {formatMinutes(bestDayMinutes)}
                  </Text>
                  <Text variant="regular" style={styles.statLabel}>
                    BEST DAY
                  </Text>
                </View>

                <View style={styles.statsDivider} />

                <View style={styles.statBox}>
                  <Text variant="semibold" style={styles.statValue}>
                    {formatMinutes(allTimeMinutes)}
                  </Text>
                  <Text variant="regular" style={styles.statLabel}>
                    ALL TIME
                  </Text>
                </View>
              </View>

              {/* Motivation */}
              <Text variant="regular" style={styles.motivation}>
                {motivation}
              </Text>

              {/* Close CTA */}
              <TouchableOpacity
                testID="reading-time-modal-continue"
                activeOpacity={0.85}
                onPress={onClose}
                style={[styles.cta, { backgroundColor: theme.activeColor }]}
              >
                <Text variant="semibold" style={styles.ctaText}>
                  Keep reading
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
    marginTop: 8,
  },
  heroIcon: {
    width: 48,
    height: 48,
    marginBottom: 6,
  },
  heroNumber: {
    color: '#111827',
    fontSize: 40,
    letterSpacing: -1.4,
    lineHeight: 46,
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
  dayLetter: {
    fontSize: 12,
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
    borderRadius: 22,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
