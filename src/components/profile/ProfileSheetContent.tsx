import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StatCircle } from './StatCircle';
import {
  ContinueReadingSection,
  LastReadQuran,
  LastReadKitab,
} from './ContinueReadingSection';
import Text from '../TextWrapper';
import { KhatamCard } from './KhatamCard';
import type { Khatam } from '../../types/khatam.types';

type Stats = {
  streak: number;
  streakLongest: number;
  quranMinutes: number;
  kitabMinutes: number;
};

type Props = {
  stats: Stats;
  lastReadQuran: LastReadQuran;
  lastReadKitab: LastReadKitab;
  replayKey: number;
  onStreakPress: () => void;
  onResumeQuran: (page: number) => void;
  onResumeKitab: (kitabId: string) => void;
  onQuranPress: () => void;
  onKitabPress: () => void;
  activeKhatam: Khatam | null;
  onKhatamPress: () => void;
};

const formatMinutes = (min: number): string => {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const ProfileSheetContent: React.FC<Props> = React.memo(
  ({
    stats,
    lastReadQuran,
    lastReadKitab,
    activeKhatam,
    onKhatamPress,
    replayKey,
    onStreakPress,
    onQuranPress,
    onKitabPress,
    onResumeQuran,
    onResumeKitab,
  }) => (
    <View style={styles.wrap}>
      <View style={styles.statsRow}>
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
          onPress={onQuranPress}
        />
        <StatCircle
          tint="#EFF6FF"
          icon={require('../../../assets/images/icons/kithab.webp')}
          value={formatMinutes(stats.kitabMinutes)}
          label="Kitab"
          delay={300}
          replayKey={replayKey}
          onPress={onKitabPress}
        />
      </View>

      <ContinueReadingSection
        lastReadQuran={lastReadQuran}
        lastReadKitab={lastReadKitab}
        onQuranPress={onResumeQuran}
        onKitabPress={onResumeKitab}
      />

      <View style={styles.khatamSection}>
        <Text variant="semibold" style={styles.sectionTitle}>
          Khatam journey
        </Text>
        <KhatamCard activeKhatam={activeKhatam} onPress={onKhatamPress} />
      </View>
    </View>
  ),
);

ProfileSheetContent.displayName = 'ProfileSheetContent';

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 32 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  khatamSection: { marginTop: 32 },
  sectionTitle: {
    color: '#111827',
    fontSize: 15,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
});
