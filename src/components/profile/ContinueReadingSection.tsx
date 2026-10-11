import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  ImageSourcePropType,
} from 'react-native';

import Text from '../TextWrapper';
import { formatRelativeTimeShort } from '../../utils/formatRelativeTime';
import { getSurahInfoByPage } from '../../services/surahPageMapping';

export type LastReadQuran = { page: number; savedAt: number } | null;
export type LastReadKitab = {
  kitabId: string;
  kitabTitle: string;
  savedAt: number;
} | null;

type Props = {
  lastReadQuran: LastReadQuran;
  lastReadKitab: LastReadKitab;
  onQuranPress: (page: number) => void;
  onKitabPress: (kitabId: string) => void;
};

/**
 * "Continue reading" section — one card per reader.
 *
 * Filled state: shows the last-read position + a compact time chip.
 * Empty state: shows a "Start reading" prompt with the same card chrome,
 *   so the section doesn't jump in height on first use.
 */
export const ContinueReadingSection: React.FC<Props> = ({
  lastReadQuran,
  lastReadKitab,
  onQuranPress,
  onKitabPress,
}) => {
  const quranCard = lastReadQuran
    ? {
        title: "Resume Qur'an",
        subtitle: `${getSurahInfoByPage(lastReadQuran.page).nameTransliterated} · Page ${lastReadQuran.page}`,
        timeLabel: formatRelativeTimeShort(lastReadQuran.savedAt),
        onPress: () => onQuranPress(lastReadQuran.page),
      }
    : {
        title: "Start reading Qur'an",
        subtitle: 'Pick a surah and begin',
        timeLabel: null as string | null,
        onPress: () => onQuranPress(1),
      };

  const kitabCard = lastReadKitab
    ? {
        title: 'Resume Kitab',
        subtitle: lastReadKitab.kitabTitle,
        timeLabel: formatRelativeTimeShort(lastReadKitab.savedAt),
        onPress: () => onKitabPress(lastReadKitab.kitabId),
      }
    : {
        title: 'Start reading Kitab',
        subtitle: 'Pick a book and begin',
        timeLabel: null as string | null,
        onPress: () => onKitabPress(''),
      };

  return (
    <View style={styles.section}>
      <Text variant="semibold" style={styles.sectionTitle}>
        Continue reading
      </Text>

      <ResumeCard
        icon={require('../../../assets/images/icons/quran.webp')}
        {...quranCard}
      />

      <ResumeCard
        icon={require('../../../assets/images/icons/kithab.webp')}
        {...kitabCard}
        style={styles.spacedCard}
      />
    </View>
  );
};

// ─── Card ───
type ResumeCardProps = {
  icon: ImageSourcePropType;
  title: string;
  subtitle: string;
  timeLabel: string | null;
  onPress: () => void;
  style?: object;
};

const ResumeCard: React.FC<ResumeCardProps> = ({
  icon,
  title,
  subtitle,
  timeLabel,
  onPress,
  style,
}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.card, style]}
  >
    <Image source={icon} style={styles.cardIcon} resizeMode="contain" />

    <View style={styles.cardContent}>
      <View style={styles.cardTitleRow}>
        <Text
          variant="semibold"
          style={styles.cardTitle}
          numberOfLines={1}
        >
          {title}
        </Text>
        {timeLabel ? (
          <View style={styles.timeChip}>
            <Text variant="medium" style={styles.timeChipText}>
              {timeLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        variant="regular"
        style={styles.cardSubtitle}
        numberOfLines={1}
      >
        {subtitle}
      </Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  section: { marginTop: 32 },
  sectionTitle: {
    color: '#111827',
    fontSize: 15,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  spacedCard: { marginTop: 12 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#0e3611',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  cardIcon: {
    width: 44,
    height: 44,
  },
  cardContent: {
    flex: 1,
    marginLeft: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  cardTitle: {
    color: '#111827',
    fontSize: 14,
    flexShrink: 1,
  },
  cardSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  timeChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginLeft: 8,
  },
  timeChipText: {
    color: '#6B7280',
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
