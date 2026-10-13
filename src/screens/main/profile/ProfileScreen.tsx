import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StatusBar,
  Image,
  Alert,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import Feather from 'react-native-vector-icons/Feather';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  interpolateColor,
  Extrapolate,
} from 'react-native-reanimated';

import Text from '../../../components/TextWrapper';
import { useAuth } from '../../../hooks/useAuth';
import { ProfileBanner } from '../../../components/profile/ProfileBanner';
import { ProfileStackParamList } from '../../../navigation/types';
import { ApiError } from '../../../types/api.types';
import { authErrorMessage } from '../../../utils/authErrors';
import { getStreak } from '../../../services/profile/streak';
import {
  getWeeklyMinutes,
  getDailyMinutes,
  getBestDayMinutes,
  getAllTimeMinutes,
} from '../../../services/profile/readingSession';
import { ProfileSheetContent } from '../../../components/profile/ProfileSheetContent';
import { StreakDetailModal } from '../../../components/profile/StreakDetailModal';
import { ReadingTimeDetailModal } from '../../../components/profile/ReadingTimeDetailModal';
import { getActiveDates } from '../../../services/profile/streak';
import {
  getLastReadQuran,
  getLastReadKitab,
} from '../../../services/profile/recentReads';
import type {
  LastReadQuran,
  LastReadKitab,
} from '../../../components/profile/ContinueReadingSection';
import { useKhatam } from '../../../hooks/useKhatam';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 720;

// ─── Layout constants ───
const AVATAR_LARGE = isSmallScreen ? 84 : 96;
const AVATAR_SMALL = 56;

const TALL_EXTRA = isSmallScreen ? 210 : 226;
const COLLAPSED_EXTRA = 72;
const SCROLL_RANGE = TALL_EXTRA - COLLAPSED_EXTRA;

const AVATAR_INITIAL_TOP = 56;
const COLLAPSED_AVATAR_TOP_FROM_INSETS = 1;
const COLLAPSED_AVATAR_LEFT = 20;

const SHEET_RADIUS = 40;

const DEFAULT_NAME_BLOCK_WIDTH = 160;

// Gradient configuration — identical in both the fixed background and the
// header, so they render pixel-for-pixel the same and no seam ever shows.
const GRADIENT_COLORS = ['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611'];
const GRADIENT_LOCATIONS = [0, 0.04, 0.17, 0.5];
const GRADIENT_HEIGHT_BASE = 450;

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
    const khatam = useKhatam();
  const { user, isEmailVerified, resendVerificationOtp, refreshUser } =
    useAuth();

  const [isQuranModalVisible, setIsQuranModalVisible] = useState(false);
  const [isKitabModalVisible, setIsKitabModalVisible] = useState(false);
  const [quranDaily, setQuranDaily] = useState(() => getDailyMinutes('quran'));
  const [kitabDaily, setKitabDaily] = useState(() => getDailyMinutes('kitab'));
  const [quranBest, setQuranBest] = useState(() => getBestDayMinutes('quran'));
  const [kitabBest, setKitabBest] = useState(() => getBestDayMinutes('kitab'));
  const [quranAll, setQuranAll] = useState(() => getAllTimeMinutes('quran'));
  const [kitabAll, setKitabAll] = useState(() => getAllTimeMinutes('kitab'));
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [nameBlockWidth, setNameBlockWidth] = useState(DEFAULT_NAME_BLOCK_WIDTH);
  const [nameBlockHeight, setNameBlockHeight] = useState(40);
  const [focusKey, setFocusKey] = useState(0);
  const [isStreakModalVisible, setIsStreakModalVisible] = useState(false);
  const [activeDates, setActiveDates] = useState<string[]>(() => getActiveDates());
  const [lastReadQuran, setLastReadQuran] = useState<LastReadQuran>(
    () => getLastReadQuran(),
  );
  const [lastReadKitab, setLastReadKitab] = useState<LastReadKitab>(
    () => getLastReadKitab(),
  );

  const handleKhatamPress = useCallback(() => {
    navigation.navigate('Khatam');
  }, [navigation]);





  const [stats, setStats] = useState(() => {
    const streak = getStreak();
    return {
      streak: streak.current,
      streakLongest: streak.longest,
      quranMinutes: getWeeklyMinutes('quran'),
      kitabMinutes: getWeeklyMinutes('kitab'),
    };
  });

  useFocusEffect(
    useCallback(() => {
      // Refresh stats
      const streak = getStreak();
      const next = {
        streak: streak.current,
        streakLongest: streak.longest,
        quranMinutes: getWeeklyMinutes('quran'),
        kitabMinutes: getWeeklyMinutes('kitab'),
      };
      setStats((prev) =>
        prev.streak === next.streak &&
        prev.streakLongest === next.streakLongest &&
        prev.quranMinutes === next.quranMinutes &&
        prev.kitabMinutes === next.kitabMinutes
          ? prev
          : next,
      );
      setActiveDates(getActiveDates());
      setLastReadQuran(getLastReadQuran());
      setLastReadKitab(getLastReadKitab());
      setQuranDaily(getDailyMinutes('quran'));
      setKitabDaily(getDailyMinutes('kitab'));
      setQuranBest(getBestDayMinutes('quran'));
      setKitabBest(getBestDayMinutes('kitab'));
      setQuranAll(getAllTimeMinutes('quran'));
      setKitabAll(getAllTimeMinutes('kitab'));

      // Trigger ring replay on every visit
      setFocusKey((k) => k + 1);
    }, []),
  );

  const dynamic = useMemo(
    () => ({
      gradientHeight: { height: GRADIENT_HEIGHT_BASE + insets.top },
      settingsRowPadding: {
        paddingTop: Math.max(insets.top, 32) + 8,
      },
      spacerHeight: { height: insets.top + TALL_EXTRA },
      sheetScrollPadding: { paddingBottom: insets.bottom + 90 },
    }),
    [insets.top, insets.bottom],
  );

  // ─── Animation ───
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollY.value,
      [0, SCROLL_RANGE],
      [0, 1],
      Extrapolate.CLAMP,
    );
    const extra = TALL_EXTRA - progress * SCROLL_RANGE;
    return { height: insets.top + extra };
  });

  const avatarAnimatedStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollY.value,
      [0, SCROLL_RANGE],
      [0, 1],
      Extrapolate.CLAMP,
    );
    const size = AVATAR_LARGE - progress * (AVATAR_LARGE - AVATAR_SMALL);
    const centerX = (SCREEN_WIDTH - AVATAR_LARGE) / 2;
    const left = centerX + progress * (COLLAPSED_AVATAR_LEFT - centerX);
    const collapsedTop = insets.top + COLLAPSED_AVATAR_TOP_FROM_INSETS;
    const top =
      AVATAR_INITIAL_TOP + progress * (collapsedTop - AVATAR_INITIAL_TOP);
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
      left,
      top,
      borderWidth: 3 - progress * 2,
    };
  });

  const nameBlockAnimatedStyle = useAnimatedStyle(() => {
    const vProgress = interpolate(
      scrollY.value,
      [0, SCROLL_RANGE],
      [0, 1],
      Extrapolate.CLAMP,
    );

    const hProgress = interpolate(
      scrollY.value,
      [SCROLL_RANGE * 0.5, SCROLL_RANGE * 0.95],
      [0, 1],
      Extrapolate.CLAMP,
    );

    const avatarCenterY =
      insets.top + COLLAPSED_AVATAR_TOP_FROM_INSETS + AVATAR_SMALL / 2;

    const initialTop = AVATAR_INITIAL_TOP + AVATAR_LARGE + 12;
    const finalTop = avatarCenterY - nameBlockHeight / 2;
    const top = initialTop + vProgress * (finalTop - initialTop);

    const initialCenter = SCREEN_WIDTH / 2;
    const finalCenter =
      COLLAPSED_AVATAR_LEFT + AVATAR_SMALL + 16 + nameBlockWidth / 2;
    const translateX = hProgress * (finalCenter - initialCenter);

    return { top, transform: [{ translateX }] };
  }, [nameBlockHeight, nameBlockWidth, insets.top]);

  const nameColorStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollY.value,
      [SCROLL_RANGE * 0.35, SCROLL_RANGE * 0.7],
      [0, 1],
      Extrapolate.CLAMP,
    );
    return {
      color: interpolateColor(progress, [0, 1], ['#FFFFFF', '#111827']),
    };
  });

  const emailColorStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollY.value,
      [SCROLL_RANGE * 0.35, SCROLL_RANGE * 0.7],
      [0, 1],
      Extrapolate.CLAMP,
    );
    return {
      color: interpolateColor(
        progress,
        [0, 1],
        ['rgba(255,255,255,0.78)', '#6B7280'],
      ),
    };
  });

  // ─── Handlers ───
  const handleSettings = useCallback(() => {
    navigation.navigate('Settings');
  }, [navigation]);

  const handleVerifyPress = useCallback(async () => {
    if (isSendingOtp) return;
    setIsSendingOtp(true);
    try {
      await resendVerificationOtp();
      navigation.navigate('OtpVerification');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ALREADY_VERIFIED') {
        await refreshUser();
        return;
      }
      Alert.alert('Could not send code', authErrorMessage(err));
    } finally {
      setIsSendingOtp(false);
    }
  }, [isSendingOtp, resendVerificationOtp, refreshUser, navigation]);

  const handlePremiumPress = useCallback(() => {
    Alert.alert(
      'Coming soon',
      "Hamdoo Membership is launching soon. We'll let you know.",
    );
  }, []);

  const handleStreakPress = useCallback(() => {
    // Refresh in case something changed since last focus.
    setActiveDates(getActiveDates());
    setIsStreakModalVisible(true);
  }, []);

  const handleQuranPress = useCallback(() => {
    setQuranDaily(getDailyMinutes('quran'));
    setQuranBest(getBestDayMinutes('quran'));
    setQuranAll(getAllTimeMinutes('quran'));
    setIsQuranModalVisible(true);
  }, []);

  const handleKitabPress = useCallback(() => {
    setKitabDaily(getDailyMinutes('kitab'));
    setKitabBest(getBestDayMinutes('kitab'));
    setKitabAll(getAllTimeMinutes('kitab'));
    setIsKitabModalVisible(true);
  }, []);

  const handleResumeQuran = useCallback(
    (page: number) => {
      navigation.navigate('QuranReader', {
        mode: 'page',
        targetId: page,
      });
    },
    [navigation],
  );

  const handleResumeKitab = useCallback(
    (kitabId: string) => {
      // Empty state: user taps "Start reading Kitab" with no resume target.
      // Send them to Kitab home inside the Home tab.
      if (!kitabId) {
        navigation.getParent()?.navigate('Home', { screen: 'Kitab' });
        return;
      }

      // Resume state: push the reader into the Profile stack so back
      // returns to Profile, matching the Quran resume flow.
      const title = lastReadKitab?.kitabTitle;
      navigation.navigate('KitabReader', { kitabId, title });
    },
    [navigation, lastReadKitab],
  );

  const showVerifyBanner = !isEmailVerified;
  const showPremiumBanner = isEmailVerified && !user?.isPremium;
  const hasBanner = showVerifyBanner || showPremiumBanner;

  return (
    <View className="flex-1 bg-white">
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Fixed gradient — the same config used inside the header. */}
      <LinearGradient
        pointerEvents="none"
        colors={GRADIENT_COLORS}
        locations={GRADIENT_LOCATIONS}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.9 }}
        style={[styles.gradient, dynamic.gradientHeight]}
      />

      <Animated.ScrollView
        style={styles.flex}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={dynamic.sheetScrollPadding}
      >
        {/* Collapse spacer */}
        <View style={dynamic.spacerHeight} />

        {/* Sheet */}
        <View
          className="bg-white"
          style={{
            borderTopLeftRadius: SHEET_RADIUS,
            borderTopRightRadius: SHEET_RADIUS,
          }}
        >
          {hasBanner && (
            <View className="px-5" style={styles.sheetBannerWrap}>
              {showVerifyBanner ? (
                <ProfileBanner
                  variant="verify"
                  onPress={handleVerifyPress}
                  loading={isSendingOtp}
                />
              ) : (
                <ProfileBanner
                  variant="premium"
                  onPress={handlePremiumPress}
                />
              )}
            </View>
          )}

          <ProfileSheetContent
            stats={stats}
            lastReadQuran={lastReadQuran}
            lastReadKitab={lastReadKitab}
            replayKey={focusKey}
            onStreakPress={handleStreakPress}
            onResumeQuran={handleResumeQuran}
            onResumeKitab={handleResumeKitab}
            onQuranPress={handleQuranPress}
            onKitabPress={handleKitabPress}
            activeKhatam={khatam.activeKhatam}
            onKhatamPress={handleKhatamPress}
          />
        </View>
      </Animated.ScrollView>


      <Animated.View
        pointerEvents="box-none"
        style={[styles.header, headerAnimatedStyle]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={GRADIENT_COLORS}
          locations={GRADIENT_LOCATIONS}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.9 }}
          style={[styles.gradient, dynamic.gradientHeight]}
        />

        {/* Settings gear */}
        <View
          className="flex-row justify-end px-5"
          style={[styles.settingsRow, dynamic.settingsRowPadding]}
        >
          <TouchableOpacity
            testID="profile-settings-button"
            onPress={handleSettings}
            activeOpacity={0.85}
            style={styles.settingsButton}
          >
            <Feather name="settings" size={18} color="#0e3611" />
          </TouchableOpacity>
        </View>

        {/* Avatar */}
        <Animated.View style={[styles.avatarWrap, avatarAnimatedStyle]}>
          {user?.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={styles.avatarImage}
            />
          ) : (
            <Feather
              name="user"
              size={isSmallScreen ? 34 : 40}
              color="#1B5E20"
            />
          )}
        </Animated.View>

        {/* Name + email — single sliding block */}
        <Animated.View
          pointerEvents="none"
          style={[styles.nameBlockWrap, nameBlockAnimatedStyle]}
        >
          <View
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && Math.abs(width - nameBlockWidth) > 1) {
                setNameBlockWidth(width);
              }
              if (height > 0 && Math.abs(height - nameBlockHeight) > 1) {
                setNameBlockHeight(height);
              }
            }}
            style={styles.nameBlockInner}
          >
            <Animated.Text
              testID="profile-name-text"
              numberOfLines={1}
              style={[styles.nameText, nameColorStyle]}
            >
              {user?.name ?? ''}
            </Animated.Text>
            <Animated.Text
              testID="profile-email-text"
              numberOfLines={1}
              style={[styles.emailText, emailColorStyle]}
            >
              {user?.email ?? ''}
            </Animated.Text>
          </View>
        </Animated.View>
      </Animated.View>

      <StreakDetailModal
        visible={isStreakModalVisible}
        onClose={() => setIsStreakModalVisible(false)}
        current={stats.streak}
        longest={stats.streakLongest}
        activeDates={activeDates}
      />
      <ReadingTimeDetailModal
        visible={isQuranModalVisible}
        onClose={() => setIsQuranModalVisible(false)}
        type="quran"
        weeklyMinutes={stats.quranMinutes}
        dailyMinutes={quranDaily}
        bestDayMinutes={quranBest}
        allTimeMinutes={quranAll}
      />

      <ReadingTimeDetailModal
        visible={isKitabModalVisible}
        onClose={() => setIsKitabModalVisible(false)}
        type="kitab"
        weeklyMinutes={stats.kitabMinutes}
        dailyMinutes={kitabDaily}
        bestDayMinutes={kitabBest}
        allTimeMinutes={kitabAll}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },

  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },

  // Header — rounded bottom corners, gradient inside
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderBottomLeftRadius: SHEET_RADIUS,
    borderBottomRightRadius: SHEET_RADIUS,
  },

  settingsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
  },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },

  avatarWrap: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(255,255,255,0.7)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },

  nameBlockWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  nameBlockInner: {
    alignItems: 'center',
  },
  nameText: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: '600',
  },
  emailText: {
    fontSize: 12,
    marginTop: 1,
  },

  sheetBannerWrap: { marginTop: 24 },
  statsCard: {
    shadowColor: '#0e3611',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  statsDivider: {
    width: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 18,
  },
  streakIconBubble: { backgroundColor: '#ECFDF5' },
  quranIconBubble: { backgroundColor: '#EFF6FF' },
  kitabIconBubble: { backgroundColor: '#FFF7ED' },

  placeholderCard: { height: 140 },
  placeholderCardTall: { height: 180 },
  quickLinkRow: { gap: 12 },
  quickLinkTile: { width: '48%', height: 100 },
  signOutPlaceholder: { width: 160, height: 48 },
});

export default ProfileScreen;
