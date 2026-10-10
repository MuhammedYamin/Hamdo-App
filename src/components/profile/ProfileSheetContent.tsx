import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { StatCircle } from './StatCircle';

import Text from '../TextWrapper';

type Stats = {
  streak: number;
  streakLongest: number;
  quranMinutes: number;
  kitabMinutes: number;
};

type Props = {
  stats: Stats;
  onSignOut: () => void;
  replayKey: number;
  onStreakPress: () => void;
};

const formatMinutes = (min: number): string => {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const ProfileSheetContent: React.FC<Props> = React.memo(
  ({ stats, onSignOut, replayKey, onStreakPress }) => {
    return (
      <View className="px-5 pt-7">
        <View className="flex-row" style={styles.statsRow}>
          <StatCircle
            tint="#FFF7ED"
            emoji="🔥"
            value={stats.streak}
            label="Streak"
            delay={0}
            replayKey={replayKey}
            onPress={onStreakPress}
          />
          <StatCircle
            tint="#ECFDF5"
            icon={require('../../../assets/images/icons/quran.webp')}
            value={formatMinutes(stats.quranMinutes)}
            label="Quran"
            delay={150}
            replayKey={replayKey}
          />
          <StatCircle
            tint="#EFF6FF"
            icon={require('../../../assets/images/icons/kithab.webp')}
            value={formatMinutes(stats.kitabMinutes)}
            label="Kitab"
            delay={300}
            replayKey={replayKey}
          />
        </View>


        {/* ─── Continue reading ─── */}
        <View className="mt-8">
          <Text variant="semibold" style={styles.sectionTitle}>
            Continue reading
          </Text>

          <TouchableOpacity activeOpacity={0.85} style={styles.readCard}>
            <Image
              source={require('../../../assets/images/icons/quran.webp')}
              style={styles.readIcon}
              resizeMode="contain"
            />
            <View style={[styles.flex, styles.readTextWrap]}>
              <Text variant="semibold" style={styles.readTitle}>
                Resume Qur'an
              </Text>
              <Text variant="regular" style={styles.readSubtitle}>
                Pick up where you left off
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.readCard, styles.readCardSpaced]}
          >
            <Image
              source={require('../../../assets/images/icons/kithab.webp')}
              style={styles.readIcon}
              resizeMode="contain"
            />
            <View style={[styles.flex, styles.readTextWrap]}>
              <Text variant="semibold" style={styles.readTitle}>
                Resume Kitab
              </Text>
              <Text variant="regular" style={styles.readSubtitle}>
                Continue your book
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* ─── Khatam hero ─── */}
        <View className="mt-8">
          <Text variant="semibold" style={styles.sectionTitle}>
            Khatam journey
          </Text>

          <LinearGradient
            colors={['#10B981', '#059669', '#047857']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.khatamCard}
          >
            <View style={styles.khatamTopRow}>
              <View style={styles.khatamBubble}>
                <Feather name="book" size={20} color="#FFFFFF" />
              </View>
              <View style={styles.khatamBadge}>
                <Text variant="semibold" style={styles.khatamBadgeText}>
                  NEW
                </Text>
              </View>
            </View>

            <Text variant="semibold" style={styles.khatamTitle}>
              Begin your Khatam
            </Text>
            <Text variant="regular" style={styles.khatamSubtitle}>
              Track your Qur'an completion across every device
            </Text>

            <TouchableOpacity activeOpacity={0.9} style={styles.khatamCta}>
              <Text variant="semibold" style={styles.khatamCtaText}>
                Start a Khatam
              </Text>
              <Feather name="arrow-right" size={16} color="#059669" />
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* ─── Quick links ─── */}
        <View className="mt-8">
          <Text variant="semibold" style={styles.sectionTitle}>
            Quick links
          </Text>

          <View className="flex-row flex-wrap gap-3">
            <QuickLink
              icon="bookmark"
              label="Bookmarks"
              tintStyle={styles.quickLinkTintOrange}
              iconColor="#C2410C"
            />
            <QuickLink
              icon="clock"
              label="History"
              tintStyle={styles.quickLinkTintBlue}
              iconColor="#1D4ED8"
            />
            <QuickLink
              icon="users"
              label="Invite friends"
              tintStyle={styles.quickLinkTintGreen}
              iconColor="#15803D"
            />
            <QuickLink
              icon="help-circle"
              label="Help & support"
              tintStyle={styles.quickLinkTintPurple}
              iconColor="#6D28D9"
            />
          </View>
        </View>

        {/* ─── Sign out ─── */}
        <View className="mt-10 mb-4 items-center">
          <TouchableOpacity
            testID="profile-sign-out"
            onPress={onSignOut}
            activeOpacity={0.7}
            style={styles.signOutButton}
          >
            <Feather name="log-out" size={16} color="#DC2626" />
            <Text variant="semibold" style={styles.signOutText}>
              Sign out
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  },
);

ProfileSheetContent.displayName = 'ProfileSheetContent';

// ─── Quick link tile ───
const QuickLink: React.FC<{
  icon: string;
  label: string;
  tintStyle: object;
  iconColor: string;
}> = ({ icon, label, tintStyle, iconColor }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    style={[styles.quickLink, tintStyle]}
  >
    <View style={styles.quickLinkIconWrap}>
      <Feather name={icon as any} size={20} color={iconColor} />
    </View>
    <Text variant="semibold" style={styles.quickLinkLabel}>
      {label}
    </Text>
  </TouchableOpacity>
);

// ─── Styles ───
const styles = StyleSheet.create({
  flex: { flex: 1 },

  sectionTitle: {
    color: '#111827',
    fontSize: 15,
    marginBottom: 12,
    letterSpacing: -0.2,
  },

  // ─── Stat cards ───
  statCard: {
    flex: 1,
    aspectRatio: 1,         // ← height always equals width
    borderRadius: 999,      // ← always larger than half — safe everywhere
    paddingVertical: 20,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',   // ← center contents vertically now that it's a circle
  },
  statCardStreak: { backgroundColor: '#FFF7ED' },
  statCardQuran: { backgroundColor: '#ECFDF5' },
  statCardKitab: { backgroundColor: '#EFF6FF' },

  statsRow: {
    justifyContent: 'space-between',
  },

  statIcon: {
    width: 54,
    height: 54,
    marginBottom: 5,
  },
  fireEmoji: {
    fontSize: 38,
    lineHeight: 44,
    marginBottom: 5,
  },
  statValue: {
    color: '#111827',
    fontSize: 20,
    letterSpacing: -0.5,
  },
  statLabel: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 2,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },

  // ─── Continue reading ───
  readCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#0e3611',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  readCardSpaced: {
    marginTop: 12,
  },
  readIcon: {
    width: 44,
    height: 44,
  },
  readTextWrap: {
    marginLeft: 16,
  },
  readTitle: {
    color: '#111827',
    fontSize: 14,
    marginBottom: 2,
  },
  readSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
  },

  // ─── Khatam hero ───
  khatamCard: {
    borderRadius: 28,
    padding: 20,
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 6,
  },
  khatamTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  khatamBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  khatamBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  khatamBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  khatamTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  khatamSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 18,
  },
  khatamCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  khatamCtaText: {
    color: '#059669',
    fontSize: 14,
    marginRight: 8,
  },

  // ─── Quick links ───
  quickLink: {
    width: '48%',
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'flex-start',
  },
  quickLinkTintOrange: { backgroundColor: '#FFF7ED' },
  quickLinkTintBlue: { backgroundColor: '#EFF6FF' },
  quickLinkTintGreen: { backgroundColor: '#F0FDF4' },
  quickLinkTintPurple: { backgroundColor: '#F5F3FF' },
  quickLinkIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  quickLinkLabel: {
    color: '#111827',
    fontSize: 13,
    letterSpacing: -0.2,
  },

  // ─── Sign out ───
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  signOutText: {
    color: '#DC2626',
    fontSize: 14,
    marginLeft: 8,
  },
});
