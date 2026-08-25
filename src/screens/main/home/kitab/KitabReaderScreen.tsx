import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

import dataset from '../../../../data/dataset.json';

export const KitabReaderScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();

  const [fontSize, setFontSize] = useState<number>(24);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  const routeParams = route.params || {};
  const kitabId = routeParams.kitabId || routeParams.itemId;
  const pageTitle = routeParams.title || 'Kitab Reader';

  useEffect(() => {
    console.log('====================================');
    console.log('[KITAB_READER]  Received routeParams:', JSON.stringify(routeParams));
    console.log('[KITAB_READER] Extracted kitabId:', kitabId);
    console.log('[KITAB_READER]  Dataset Type:', Array.isArray(dataset) ? 'Array' : typeof dataset);
    console.log('[KITAB_READER] Dataset Keys:', Object.keys(dataset || {}));
    console.log('====================================');
  }, [routeParams, kitabId]);

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactLight', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  const rawList = useMemo(() => {
    if (Array.isArray(dataset)) {
      console.log('[KITAB_READER]  Dataset is a top-level Array of length:', dataset.length);
      return dataset;
    }
    const flattened =
      (dataset as any)?.data ||
      (dataset as any)?.kitabs ||
      (dataset as any)?.items ||
      Object.values(dataset).flat();
    console.log('[KITAB_READER]  Dataset converted to array of length:', flattened?.length);
    return flattened;
  }, []);

  // Find selected Kitab
  const selectedKitab = useMemo(() => {
    if (!kitabId || !Array.isArray(rawList)) {
      console.log('[KITAB_READER] ❌ Cannot search: kitabId or rawList missing');
      return null;
    }

    const found = rawList.find(
      (item: any) =>
        String(item.id) === String(kitabId) ||
        String(item._id) === String(kitabId) ||
        String(item.key) === String(kitabId)
    );

    console.log('[KITAB_READER]  Selected Kitab Found:', found ? 'YES' : 'NO');
    if (found) {
      console.log('[KITAB_READER]  Selected Kitab Object Keys:', Object.keys(found));
      console.log('[KITAB_READER]  Selected Kitab Preview:', JSON.stringify(found).slice(0, 300));
    }
    return found;
  }, [kitabId, rawList]);

  // Extract content items dynamically
  const contentItems: any[] = useMemo(() => {
    if (!selectedKitab) return [];

    let items = Array.isArray(selectedKitab)
      ? selectedKitab
      : selectedKitab.items ||
        selectedKitab.verses ||
        selectedKitab.content ||
        selectedKitab.rows ||
        selectedKitab.data ||
        [];

    console.log('[KITAB_READER]  Extracted contentItems length:', items.length);
    return items;
  }, [selectedKitab]);

  const handleDecreaseFont = () => {
    triggerHaptic();
    setFontSize((prev) => Math.max(16, prev - 2));
  };

  const handleIncreaseFont = () => {
    triggerHaptic();
    setFontSize((prev) => Math.min(40, prev + 2));
  };

  const handleToggleBookmark = () => {
    triggerHaptic();
    setIsBookmarked((prev) => !prev);
  };

  const renderContentRow = ({ item, _index }: { item: any; _index: number }) => {
      if (!item) return null;

      //  DIVIDERS
      if (
        item.type === 'widget' ||
        item.type === 'divider' ||
        item.data?.ar === 'divider'
      ) {
        return (
          <View className="flex-row items-center justify-center my-3 px-8">
            <View className="flex-1 h-[1px] bg-[#C8D6C9]" />
            <View className="mx-3 flex-row items-center">
              <View className="w-1.5 h-1.5 rounded-full bg-[#1B5E20] opacity-60 mr-1" />
              <Icon name="rhombus-medium" size={14} color="#1B5E20" />
              <View className="w-1.5 h-1.5 rounded-full bg-[#1B5E20] opacity-60 ml-1" />
            </View>
            <View className="flex-1 h-[1px] bg-[#C8D6C9]" />
          </View>
        );
      }

      // Extract Repeat / Dhikr Counts
      const rawCount =
        item.data?.count ||
        item.data?.repeat ||
        item.data?.times ||
        item.count ||
        item.repeat ||
        null;

      const parsedCount = rawCount ? parseInt(String(rawCount), 10) : 0;
      const shouldShowCount = parsedCount > 1;

      // Extract English/Translation text if present
      const englishText = item.data?.en || item.en || null;

      //  HEADERS
      if (item.type === 'h1' || item.type === 'h2' || item.type === 'h3' || item.type === 'title') {
        const headerText = typeof item.data?.ar === 'string' ? item.data.ar : item.value || '';
        return (
          <View className="py-3 my-1 items-center justify-center border-b border-[#E8EFE9]">
            <Text
              style={[styles.uthmanicFont, { fontSize: fontSize + 4, lineHeight: (fontSize + 4) * 2 }]}
              className="text-center font-bold text-[#1B5E20]"
            >
              {headerText}
            </Text>
            {englishText && (
              <Text className="text-sm font-semibold text-[#556B59] mt-1 text-center">
                {englishText}
              </Text>
            )}
          </View>
        );
      }

      //  BAITHS (Double Hemistich Poetry)
      if (item.type === 'baith') {
        let hemistichs: string[] = [];

        // Parse JSON string array inside data.ar if needed
        if (typeof item.data?.ar === 'string') {
          try {
            const parsed = JSON.parse(item.data.ar);
            if (Array.isArray(parsed)) hemistichs = parsed;
          } catch (e) {
            hemistichs = [item.data.ar];
          }
        } else if (Array.isArray(item.data?.ar)) {
          hemistichs = item.data.ar;
        }

        const firstLine = hemistichs[0] || '';
        const secondLine = hemistichs[1] || '';

        return (
          <View className="py-1.5 my-0.5 px-2 border-b border-[#E8EFE9]/40">
            <View className="flex-row justify-between items-center">
              {/* Left Hemistich (Second Half) */}
              <Text
                style={[styles.uthmanicFont, { fontSize, lineHeight: fontSize * 2.05 }]}
                className="flex-1 text-center text-[#1C2A1E]"
              >
                {secondLine}
              </Text>

              {/* Middle Divider Icon */}
              {secondLine ? (
                <View className="px-2">
                  <Icon name="star-four-points-outline" size={12} color="#8F9E91" />
                </View>
              ) : null}

              {/* Right Hemistich (First Half) */}
              <Text
                style={[styles.uthmanicFont, { fontSize, lineHeight: fontSize * 2.05 }]}
                className="flex-1 text-center text-[#1C2A1E]"
              >
                {firstLine}
              </Text>
            </View>

            {/* Repeat Badge for Baiths (> 1) */}
            {shouldShowCount && (
              <View className="align-self-center items-center mt-1">
                <View className="bg-[#E8F5E9] border border-[#C8E6C9] px-2.5 py-0.5 rounded-full">
                  <Text className="text-[11px] font-bold text-[#2E7D32]">
                    {parsedCount}×
                  </Text>
                </View>
              </View>
            )}
          </View>
        );
      }

      //  STANDARD PROSE / HADITH / TEXT PARAGRAPHS
      const arabicContent = item.data?.ar || item.value || '';

      return (
        <View className="py-1 my-0.5 px-1">
          <View className="flex-row justify-between items-start">
            {/* Repeat Badge for Paragraphs (> 1) */}
            {shouldShowCount && (
              <View className="bg-[#E8F5E9] border border-[#A5D6A7] px-2 py-0.5 rounded-full mr-2 mt-1">
                <Text className="text-xs font-bold text-[#1B5E20]">
                  {parsedCount}×
                </Text>
              </View>
            )}

            {/* Arabic Content with Justified Alignment */}
            <Text
              style={[
                styles.uthmanicFont,
                {
                  fontSize,
                  lineHeight: fontSize * 2.05,
                  textAlign: 'justify',
                },
              ]}
              className="flex-1 text-[#111827]"
            >
              {arabicContent}
            </Text>
          </View>

          {/* Translation Block */}
          {englishText && (
            <Text className="text-left text-xs font-normal text-gray-500 mt-1 leading-5">
              {englishText}
            </Text>
          )}
        </View>
      );
    };

  return (
    <SafeAreaView className="flex-1 bg-[#FAFBF9]" edges={['top', 'left', 'right']}>
      {/* Header Bar */}
      <View className="flex-row items-center justify-between px-5 py-3 bg-[#1B5E20] shadow-md">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            triggerHaptic();
            navigation.goBack();
          }}
          className="w-10 h-10 bg-white/15 rounded-full items-center justify-center border border-white/10"
        >
          <Icon name="arrow-left" size={22} color="white" />
        </TouchableOpacity>

        <Text className="flex-1 text-center text-white text-base font-bold px-3" numberOfLines={1}>
          {pageTitle}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleToggleBookmark}
          className="w-10 h-10 bg-white/15 rounded-full items-center justify-center border border-white/10"
        >
          <Icon
            name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={isBookmarked ? '#FFD700' : 'white'}
          />
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      {!selectedKitab || contentItems.length === 0 ? (
        <View className="flex-1 justify-center items-center p-6">
          <Icon name="book-open-blank-variant" size={48} color="#9EA29F" />
          <Text className="mt-2 text-base font-medium text-[#556B59]">
            No content found for this Kitab.
          </Text>
        </View>
      ) : (
        <FlatList
          data={contentItems}
          keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
          renderItem={renderContentRow}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Reader Controls Footer */}
      {selectedKitab && contentItems.length > 0 && (
        <SafeAreaView edges={['bottom']} className="absolute bottom-0 left-0 right-0 bg-white border-t border-[#E0E6E0] shadow-lg">
          <View className="flex-row items-center justify-between px-6 py-3">
            {/* Font Control Group */}
            <View className="flex-row items-center bg-[#F0F4F1] rounded-xl px-2 py-1">
              <TouchableOpacity
                onPress={handleDecreaseFont}
                className="w-8 h-8 items-center justify-center rounded-lg bg-white shadow-xs active:bg-gray-100"
              >
                <Icon name="minus" size={18} color="#1C2A1E" />
              </TouchableOpacity>

              <View className="flex-row items-center px-3">
                <Icon name="format-size" size={18} color="#1B5E20" className="mr-1" />
                <Text className="text-xs font-bold text-[#1C2A1E]">{fontSize}pt</Text>
              </View>

              <TouchableOpacity
                onPress={handleIncreaseFont}
                className="w-8 h-8 items-center justify-center rounded-lg bg-white shadow-xs active:bg-gray-100"
              >
                <Icon name="plus" size={18} color="#1C2A1E" />
              </TouchableOpacity>
            </View>

            {/* Total Count */}
            <View className="items-center">
              <Text className="text-[11px] font-semibold text-[#556B59]">
                {contentItems.length} Items
              </Text>
            </View>
          </View>
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  uthmanicFont: {
    fontFamily: 'KfgqpcHafsUthmanicScriptRegular-1jGEe',
  },
});
