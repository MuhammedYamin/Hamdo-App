import React, { useState, useCallback } from 'react';
import { View, TouchableOpacity, Platform, Modal } from 'react-native';
import WebView from 'react-native-webview';
import Text from '../../../../components/TextWrapper'; // Adjust path if needed
import AyahFrame from '../../../../components/AyahFrame';
import { BookmarkItem } from '../../../../utils/storage';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

export interface SurahItem {
    id: number;
    number: number;
    name_ar: string;
    name_en: string;
    total_verses: number;
}

export interface JuzListItem {
    id: number;
    juz_number: number;
    start_page: number;
    end_page: number;
    surah_names: string[];
}

export interface SavedRowItemProps {
  item: BookmarkItem;
  onPress: (item: BookmarkItem) => void;
  onUnsave: (item: BookmarkItem) => void;
}

const fontCss = Platform.select({
    android: `
        @font-face {
            font-family: 'surah_names';
            src: url('file:///android_asset/fonts/surah_names.ttf') format('truetype'),
                 url('file:///android_asset/surah_names.ttf') format('truetype');
        }
    `,
    ios: `
        @font-face {
            font-family: 'surah_names';
            src: url('surah_names.ttf') format('truetype');
        }
    `,
});

const getBaseUrl = (): string => {
    return Platform.OS === 'android' ? 'file:///android_asset/' : '';
};

// Helper function to convert Western Arabic numerals to Eastern Arabic numerals
const toArabicDigits = (num: number): string => {
    const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(num)
        .split('')
        .map((digit) => arabicDigits[parseInt(digit, 10)] || digit)
        .join('');
};

export const SurahRow = React.memo(({ item, onPress }: { item: SurahItem; onPress: (id: number) => void }) => {
    const surahNum = item.number || item.id;
    const surahFontCode = `surah${String(surahNum).padStart(3, '0')}`;

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
            <style>
                ${fontCss}
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body {
                    display: flex;
                    justify-content: flex-end;
                    align-items: center;
                    height: 100vh;
                    background: transparent;
                    overflow: hidden;
                }
                .surah-calligraphy {
                    font-family: 'surah_names' !important;
                    font-size: 35px;
                    margin-right: 10px;
                    color: #065f46;
                    line-height: 1;
                    font-feature-settings: "liga" 1, "dlig" 1;
                    -webkit-font-feature-settings: "liga" 1, "dlig" 1;
                    text-rendering: optimizeLegibility;
                }
            </style>
        </head>
        <body>
            <span class="surah-calligraphy">${surahFontCode}</span>
        </body>
        </html>
    `;

    return (
        <TouchableOpacity
            onPress={() => onPress(item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-3 border-b border-gray-100"
        >
            <View className="flex-row items-center flex-1">
                <AyahFrame
                    number={surahNum}
                    size={48}
                />

                <View className="ml-4 flex-1">
                    <Text
                        variant="medium"
                        className="text-[17px] text-[#065f46]"
                    >
                        {item.name_en}
                    </Text>

                    <Text className="mt-1 text-[13px] text-zinc-500">
                        Surah {surahNum}
                    </Text>
                </View>
            </View>

            <View className="items-end">
                <View style={{ width: 120, height: 36, justifyContent: 'center' }}>
                    <WebView
                        originWhitelist={['*']}
                        source={{ html: htmlContent, baseUrl: getBaseUrl() }}
                        style={{ backgroundColor: 'transparent' }}
                        scrollEnabled={false}
                        showsVerticalScrollIndicator={false}
                        showsHorizontalScrollIndicator={false}
                        androidLayerType="hardware"
                    />
                </View>
                <Text className="text-gray-400 text-[11px] mt-0.5 tracking-wide uppercase">{item.total_verses} Ayahs</Text>
            </View>
        </TouchableOpacity>
    );
});

// MEMOIZED JUZ ROW WITH EXPANDABLE SURAH LIST & EASTERN ARABIC NUMERALS
export const JuzRow = React.memo(({ item, onPress }: { item: JuzListItem; onPress: (id: number) => void }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const maxVisibleTags = 2;
    const hasMore = item.surah_names.length > maxVisibleTags;
    const visibleSurahs = isExpanded ? item.surah_names : item.surah_names.slice(0, maxVisibleTags);
    const hiddenCount = item.surah_names.length - maxVisibleTags;

    return (
        <TouchableOpacity
            onPress={() => onPress(item.id)}
            activeOpacity={0.7}
            className="flex-col py-2 border-b border-gray-100"
        >
            <View className="flex-row items-center justify-between">
                {/* Left Side: Number Icon & Info */}
                <View className="flex-row items-center flex-1 pr-2">
                    <AyahFrame
                        number={item.juz_number}
                        size={48}
                    />

                    <View className="ml-4 flex-1 flex-row items-center flex-wrap">
                        <Text
                            variant="medium"
                            className="text-[17px] text-[#065f46]"
                        >
                            Juz {item.juz_number}
                        </Text>

                        <Text className="text-zinc-400 mx-1.5 text-[13px]">•</Text>

                        <Text className="text-[13px] text-zinc-500">
                            Pages {item.start_page} – {item.end_page}
                        </Text>
                    </View>
                </View>

                {/* Right Side: Arabic Calligraphy / Text */}
                <View className="items-end">
                    <Text variant="bold" className="text-[#065f46] text-[20px] font-arabic">
                        الجزء {toArabicDigits(item.juz_number)}
                    </Text>

                </View>
            </View>

            {/* Surah Badges Container */}
            {item.surah_names && item.surah_names.length > 0 && (
                <View className="flex-row flex-wrap items-center ml-[64px]">
                    {visibleSurahs.map((name) => (
                        <View
                            key={name}
                            className="bg-emerald-50 border border-emerald-100/70 rounded-full px-2.5 py-0.5 mr-1.5 mb-1.5"
                        >
                            <Text className="text-[11px] text-emerald-800 font-medium">{name}</Text>
                        </View>
                    ))}

                    {hasMore && (
                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation(); // Prevents triggering row onPress navigation
                                setIsExpanded(!isExpanded);
                            }}
                            activeOpacity={0.6}
                            className="bg-emerald-100/60 border border-emerald-200 rounded-full px-2.5 py-0.5 mr-1.5 mb-1.5"
                        >
                            <Text className="text-[11px] text-emerald-900 font-semibold">
                                {isExpanded ? 'Show less' : `+${hiddenCount} more`}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
});


export const SavedRowItem: React.FC<SavedRowItemProps> = React.memo(({ item, onPress, onUnsave }) => {
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const surahNum = item.surahId;
  const surahFontCode = `surah${String(surahNum).padStart(3, '0')}`;

  // Formatted saved date (e.g. "Jul 29, 2026")
  const savedDate = new Date(item.timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });



  // Reusable WebView HTML structure (identical to SurahRow)
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
            ${fontCss}
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
                display: flex;
                justify-content: flex-end;
                align-items: center;
                height: 100vh;
                background: transparent;
                overflow: hidden;
            }
            .surah-calligraphy {
                font-family: 'surah_names' !important;
                font-size: 35px;
                margin-right: 10px;
                color: #065f46;
                line-height: 1;
                font-feature-settings: "liga" 1, "dlig" 1;
                -webkit-font-feature-settings: "liga" 1, "dlig" 1;
                text-rendering: optimizeLegibility;
            }
        </style>
    </head>
    <body>
        <span class="surah-calligraphy">${surahFontCode}</span>
    </body>
    </html>
  `;

  const handleConfirmRemove = useCallback(() => {
    setShowConfirmModal(false);
    onUnsave(item);
  }, [item, onUnsave]);

  return (
    <>
      <TouchableOpacity
        onPress={() => onPress(item)}
        activeOpacity={0.7}
        className="flex-row items-center justify-between py-3 border-b border-gray-100"
      >
        {/* Left Side: AyahFrame Number + English Name + Page Subtitle */}
        <View className="flex-row items-center flex-1">
          <AyahFrame number={surahNum} size={48} />

          <View className="ml-4 flex-1">
            <Text variant="medium" className="text-[17px] text-[#065f46]">
              {item.surahNameEn}
            </Text>

            <Text className=" text-[13px] text-zinc-500">
              Page {item.pageNumber ?? 'N/A'} {item.juzNumber != null ? `• Juz ${item.juzNumber}` : ''}
            </Text>
          </View>
        </View>

        {/* Right Side: Calligraphy WebView + Saved Date + Red Remove Action */}
        <View className="items-end flex-row">
          <View className="items-end">
            <View style={{ width: 120, height: 36, justifyContent: 'center' }}>
              <WebView
                originWhitelist={['*']}
                source={{ html: htmlContent, baseUrl: getBaseUrl() }}
                style={{ backgroundColor: 'transparent' }}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                androidLayerType="hardware"
              />
            </View>
            <Text className="text-gray-400 text-[11px] mt-0.5 tracking-wide uppercase">
              {savedDate}
            </Text>
          </View>

          <TouchableOpacity
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="p-4 rounded-full  justify-center items-center"
            onPress={(e) => {
              e.stopPropagation();
              setShowConfirmModal(true);
            }}
          >
            <MaterialCommunityIcons
              name="bookmark-remove-outline"
              size={30}
              color="#DC2626"
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Custom Confirmation Modal */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/55 px-8">
          <View
            className="w-full max-w-[310px] rounded-3xl bg-white"
            style={{
              elevation: 10,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
            }}
          >
            {/* Content */}
            <View className="px-6 pt-6 pb-5 items-center">
              <Text className="text-[20px] font-bold text-red-600">
                Remove Bookmark
              </Text>

              <Text className="mt-2 text-center text-[14px] leading-5 text-gray-500">
                Remove{" "}
                <Text className="font-semibold text-gray-900">
                  {item.surahNameEn}
                </Text>
                {"\n"}
                (Page {item.pageNumber}) from your bookmarks?
              </Text>
            </View>

            {/* Buttons */}
            <View className="flex-row gap-2 px-5 pb-5">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowConfirmModal(false)}
                className="flex-1 h-11 items-center justify-center rounded-xl bg-gray-100"
              >
                <Text className="font-semibold text-gray-700">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleConfirmRemove}
                className="flex-1 h-11 items-center justify-center rounded-xl bg-red-600"
              >
                <Text className="font-semibold text-white">
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
});
