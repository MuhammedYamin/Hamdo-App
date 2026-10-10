import React from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import Text from '../TextWrapper';

const BANNER_HEIGHT = 84;

type VerifyProps = {
  variant: 'verify';
  onPress: () => void;
  loading?: boolean;
};

type PremiumProps = {
  variant: 'premium';
  onPress: () => void;
};

type Props = VerifyProps | PremiumProps;

export const ProfileBanner = (props: Props) => {
  if (props.variant === 'verify') {
    const { onPress, loading } = props;
    return (
      <TouchableOpacity
        testID="profile-banner-verify"
        onPress={onPress}
        activeOpacity={0.9}
        disabled={loading}
        style={styles.shell}
      >
        <LinearGradient
          colors={['#FFFBEB', '#FEF3C7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {/* Left: red-accented warning bubble */}
          <View style={styles.verifyBubble}>
            <Feather name="alert-circle" size={22} color="#B91C1C" />
          </View>

          <View style={styles.flex}>
            <Text
              variant="semibold"
              numberOfLines={1}
              style={styles.verifyTitle}
            >
              Verify your email
            </Text>
            <Text
              variant="regular"
              numberOfLines={2}
              style={styles.verifySubtitle}
            >
              Unlock interactions, ask questions & join discussions
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color="#B91C1C" />
          ) : (
            <View style={styles.verifyArrowBubble}>
              <Feather name="chevron-right" size={16} color="#FFFFFF" />
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const { onPress } = props;
  return (
    <TouchableOpacity
      testID="profile-banner-premium"
      onPress={onPress}
      activeOpacity={0.9}
      style={styles.shell}
    >
      <LinearGradient
        colors={['#FBBF24', '#F59E0B', '#D97706']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.premiumBubble}>
          <Feather name="star" size={22} color="#FFFFFF" />
        </View>

        <View style={styles.flex}>
          <Text
            variant="semibold"
            numberOfLines={1}
            style={styles.premiumTitle}
          >
            Become a Hamdoo Member
          </Text>
          <Text
            variant="regular"
            numberOfLines={2}
            style={styles.premiumSubtitle}
          >
            Premium content, exclusive kitabs & a badge of honour
          </Text>
        </View>

        <View style={styles.premiumArrowBubble}>
          <Feather name="chevron-right" size={16} color="#D97706" />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },

  shell: {
    height: BANNER_HEIGHT,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },

  gradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  // ─── Verify (warning, red accent) ───
  verifyBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FECACA',       // red-200 — clearly a warning
    borderWidth: 1,
    borderColor: '#FCA5A5',           // red-300 outline for definition
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  verifyTitle: {
    color: '#991B1B',                 // red-800 — deeper than the subtitle
    fontSize: 14,
    marginBottom: 2,
  },
  verifySubtitle: {
    color: '#92400E',                 // amber-800 — warm, readable
    fontSize: 11,
    lineHeight: 14,
    opacity: 0.9,
  },
  verifyArrowBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#DC2626',       // red-600 — solid action affordance
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },

  // ─── Premium (gold) ───
  premiumBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  premiumTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 2,
  },
  premiumSubtitle: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 11,
    lineHeight: 14,
  },
  premiumArrowBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
});
