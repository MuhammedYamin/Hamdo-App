import React, { useEffect, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import Text from '../TextWrapper';
import type { Khatam } from '../../types/khatam.types';
import {
  getPageProgressPercent,
  getDaysRemaining,
  getStatusLabel,
} from '../../services/profile/khatamHelpers';

type Props = {
  activeKhatam: Khatam | null;
  onPress: () => void;
};

export const KhatamCard: React.FC<Props> = ({ activeKhatam, onPress }) => (
  <TouchableOpacity activeOpacity={0.9} onPress={onPress}>
    <LinearGradient
      colors={['#10B981', '#059669', '#047857']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      {activeKhatam ? (
        <ActiveContent khatam={activeKhatam} />
      ) : (
        <EmptyContent />
      )}
    </LinearGradient>
  </TouchableOpacity>
);

const ActiveContent: React.FC<{ khatam: Khatam }> = ({ khatam }) => {
  const percent = useMemo(() => getPageProgressPercent(khatam), [khatam]);
  const daysLeft = useMemo(() => getDaysRemaining(khatam), [khatam]);
  const status = useMemo(() => getStatusLabel(khatam), [khatam]);

  const animatedWidth = useSharedValue(0);

  useEffect(() => {
    animatedWidth.value = withTiming(percent, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [percent, animatedWidth]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedWidth.value}%`,
  }));

  return (
    <>
      <View style={styles.activeHeader}>
        <View style={styles.iconBubble}>
          <Feather name="book" size={18} color="#FFFFFF" />
        </View>
      </View>

      <Text variant="semibold" style={styles.bigNumber}>
        {percent}%
      </Text>
      <Text variant="regular" style={styles.numberSub}>
        Page {khatam.lastPage ?? 0} of 604
      </Text>

      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, fillStyle]} />
      </View>

      <View style={styles.metaRow}>
        <View style={styles.statusChip}>
          <Feather
            name={status === 'Behind' ? 'alert-triangle' : 'check-circle'}
            size={11}
            color="#FFFFFF"
          />
          <Text variant="semibold" style={styles.statusChipText}>
            {status}
          </Text>
        </View>
        <View style={styles.tapHint}>
          <Text variant="regular" style={styles.daysLeftText}>
            {daysLeft === 0
              ? 'Deadline passed'
              : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
          </Text>
          <Feather name="chevron-right" size={14} color="#FFFFFF" />
        </View>
      </View>
    </>
  );
};

const EmptyContent: React.FC = () => (
  <>
    <View style={styles.emptyIconBubble}>
      <Feather name="book" size={22} color="#FFFFFF" />
    </View>
    <Text variant="semibold" style={styles.emptyTitle}>
      Begin your Khatam
    </Text>
    <Text variant="regular" style={styles.emptySubtitle}>
      Track your Qur'an completion across every device
    </Text>
    <View style={styles.emptyCta}>
      <Text variant="semibold" style={styles.emptyCtaText}>
        Start a Khatam
      </Text>
      <Feather name="arrow-right" size={16} color="#047857" />
    </View>
  </>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    padding: 20,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 6,
  },

  // Empty
  emptyIconBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 18,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 12,
    gap: 8,
  },
  emptyCtaText: { color: '#047857', fontSize: 14 },

  // Active
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleBadge: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cycleBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  bigNumber: {
    color: '#FFFFFF',
    fontSize: 34,
    letterSpacing: -1,
    lineHeight: 40,
  },
  numberSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    marginTop: 2,
    marginBottom: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 0.2,
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  daysLeftText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
  },
});
