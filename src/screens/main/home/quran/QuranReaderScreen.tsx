import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Platform,
  Modal,
  Dimensions,
  Pressable,
  StatusBar,
} from 'react-native';
import PagerView from 'react-native-pager-view';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from '../../../../components/TextWrapper';
import { ReaderAyah } from '../../../../types/quranDb.types';
import { fetchReaderContent } from '../../../../repositories/quran/readerRepository';
import { saveLastReadSurah } from '../../../../utils/storage';
import { toggleBookmark, isBookmarked, getReaderFontSize, saveReaderFontSize } from '../../../../utils/storage';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Slider from '@react-native-community/slider';
import { getSurahInfoByPage } from '../../../../services/surahPageMapping';
import { AyahAudioPlayerModal } from '../../../../components/AyahAudioPlayerModal';

// Constants and configuration
const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const fontCss = Platform.select({
  android: `
    @font-face {
      font-family: 'surah_names';
      src: url('file:///android_asset/fonts/surah_names.ttf') format('truetype'),
           url('file:///android_asset/surah_names.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
    @font-face {
      font-family: 'UthmanicFont';
      src: url('file:///android_asset/fonts/KfgqpcHafsUthmanicScriptRegular-nARZ1.ttf') format('truetype'),
           url('file:///android_asset/KfgqpcHafsUthmanicScriptRegular-nARZ1.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
  `,
  ios: `
    @font-face {
      font-family: 'surah_names';
      src: url('surah_names.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
    @font-face {
      font-family: 'UthmanicFont';
      src: url('KfgqpcHafsUthmanicScriptRegular-nARZ1.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
  `,
});

interface ReaderRouteParams {
  route: { params: { mode: 'surah' | 'juz' | 'page'; targetId: number } };
  navigation: any;
}

interface MushafPageProps {
  pageNum: number;
  verses: ReaderAyah[];
  onToggleUi: () => void;
  onAyahLongPress?: (data: { surahNumber: number; ayahNumber: number }) => void;
  fontSize?: number;
  theme?: string;
  isUiVisible?: boolean;
}

// Constants for Quran display
const VISUAL_BISMILLAH = "﷽";
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const TOTAL_MUSHAF_PAGES = 604;
const ARABIC_FONT = 'KfgqpcHafsUthmanicScriptRegular-nARZ1';

// Cache for page data to avoid redundant fetches
const pageMemoryCache = new Map<number, ReaderAyah[]>();

// Utility function to convert numbers to Arabic digits
const toArabicNumber = (num: number) => {
  return num
    .toString()
    .split('')
    .map(d => ARABIC_DIGITS[parseInt(d, 10)] || d)
    .join('');
};

// Layout constants
const HEADER_HEIGHT = 50;
const FOOTER_HEIGHT = 50;

// Get surah header character for display
const getSurahHeaderCharacter = (surahNumber: number): string => {
  if (!surahNumber || surahNumber < 1 || surahNumber > 114) return '';
  return `surah${String(surahNumber).padStart(3, '0')}`;
};

// Get base URL for platform-specific asset loading
const getBaseUrl = (): string => {
  return Platform.OS === 'android' ? 'file:///android_asset/' : '';
};

// Clean verse text by removing Bismillah from first ayah
const cleanVerseText = (text: string, isFirstAyah: boolean): string => {
  let cleaned = text ? text.trim() : '';
  if (isFirstAyah) {
    const introductorySlice = cleaned.substring(0, 60);
    const bismiEndIndex = introductorySlice.indexOf("الرَّحِيمِ");
    const bismiEndAltIndex = introductorySlice.indexOf("الرحيم");

    if (bismiEndIndex !== -1) {
      cleaned = cleaned.substring(bismiEndIndex + "الرَّحِيمِ".length).trim();
    } else if (bismiEndAltIndex !== -1) {
      cleaned = cleaned.substring(bismiEndAltIndex + "الرحيم".length).trim();
    } else if (cleaned.startsWith('ب')) {
      cleaned = cleaned.substring(39).trim();
    }
  }

  return cleaned
    .replace(/\u06DF/g, '\u0652')
    .replace(/\u25CC/g, '')
    .trim();
};

const INJECTED_LONG_PRESS_JS = `
  (function() {
    let timer = null;
    let isLongPressThresholdReached = false;
    let startX = 0;
    let startY = 0;
    let pendingAyahData = null;

    function getAyahContainer(target) {
      return target ? target.closest('.ayah-container') : null;
    }

    function triggerHapticFeedback() {
      if (window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(40);
      }
    }

    function handleStart(e) {
      const container = getAyahContainer(e.target);
      if (!container) return;

      const touch = e.touches ? e.touches[0] : e;
      startX = touch.clientX;
      startY = touch.clientY;
      isLongPressThresholdReached = false;

      // FIX: Store the ayah data immediately so it's ready when timer fires
      pendingAyahData = {
        surahNumber: container.getAttribute('data-surah'),
        ayahNumber: container.getAttribute('data-ayah')
      };

      if (timer) clearTimeout(timer);

      timer = setTimeout(function() {
        isLongPressThresholdReached = true;
        triggerHapticFeedback();
      }, 500);
    }

    function handleMove(e) {
      if (!timer && !isLongPressThresholdReached) return;
      const touch = e.touches ? e.touches[0] : e;
      const deltaX = Math.abs(touch.clientX - startX);
      const deltaY = Math.abs(touch.clientY - startY);
      if (deltaX > 10 || deltaY > 10) {
        handleCancel();
      }
    }

    function handleRelease(e) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      // If held for >500ms and we have data, post message!
      if (isLongPressThresholdReached && pendingAyahData) {
        if (window.ReactNativeWebView && pendingAyahData.surahNumber && pendingAyahData.ayahNumber) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'AYAH_LONG_PRESS',
            surahNumber: Number(pendingAyahData.surahNumber),
            ayahNumber: Number(pendingAyahData.ayahNumber)
          }));
        }
      }

      // Reset
      isLongPressThresholdReached = false;
      pendingAyahData = null;
    }

    function handleCancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      isLongPressThresholdReached = false;
      pendingAyahData = null;
    }

    // Touch Listeners
    document.addEventListener('touchstart', handleStart, { passive: true });
    document.addEventListener('touchmove', handleMove, { passive: true });
    document.addEventListener('touchend', handleRelease, { passive: true });

    // Mouse Listeners
    document.addEventListener('mousedown', handleStart);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleRelease);
    document.addEventListener('mouseleave', handleCancel);

    window.addEventListener('click', function(e) {
      if (isLongPressThresholdReached) {
        e.stopPropagation();
        e.preventDefault();
        isLongPressThresholdReached = false;
        return;
      }

      // If it wasn't a long press, toggle UI
      if (!pendingAyahData && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TOGGLE_UI' }));
      }
    }, true);
  })();
  true;
`;


// MushafPage component - displays a single page of Quran
const MushafPage = React.memo(({
  pageNum,
  verses,
  onToggleUi,
  onAyahLongPress,
  fontSize = 20,
  theme = 'light',
  isUiVisible = true
}: MushafPageProps) => {
  const insets = useSafeAreaInsets();


  // 1. Your state in QuranReaderScreen.tsx
  const [selectedAyahAudio, setSelectedAyahAudio] = useState<{
    surahNum: number;
    ayahNum: number;
    surahNameAr?: string;
    ayahText?: string;
  } | null>(null);

  const [isAudioModalVisible, setAudioModalVisible] = useState(false);

  // 1. Long Press Handler (Finds Ayah text locally in verses without any API call)
  // 2. Handler for Next/Previous Ayah buttons inside the modal


  const surahGroups = useMemo(() => {
    if (!verses || verses.length === 0) return [];
    const groups: { [key: number]: ReaderAyah[] } = {};
    const order: number[] = [];
    verses.forEach(v => {
      const sNum = Number((v as any).surah_number || (v as any).surah_id || 1);
      if (!groups[sNum]) {
        groups[sNum] = [];
        order.push(sNum);
      }
      groups[sNum].push(v);
    });

    return order.map(sNum => {
      const groupVerses = groups[sNum];
      const firstAyah = groupVerses[0];
      const rawName = (firstAyah as any).surah_name_ar || (firstAyah as any).surah_name || `سُورَةُ ${sNum}`;
      const hasFirstAyah = groupVerses.some(v => Number(v.number_in_surah) === 1);

      const versesHtml = groupVerses.map(v => {
        const isFirstAyah = Number(v.number_in_surah) === 1;
        const cleanedText = cleanVerseText(v.text, isFirstAyah);
        const ayahNumberAr = toArabicNumber(Number(v.number_in_surah));

        return `
          <span class ="ayah-container" data-surah="${sNum}" data-ayah="${v.number_in_surah}">
            ${cleanedText} <span class="ayah-badge">${ayahNumberAr}</span>
          </span>
        `;
      }).join(' ');

      return {
        surahNumber: sNum,
        surahNameAr: rawName.startsWith('سُورَة') ? rawName : `سُورَةُ ${rawName}`,
        hasFirstAyah,
        versesHtml,
      };
    });
  }, [verses]);

  const isDark = theme === 'dark';
  const bgColor = isDark ? '#0f172a' : '#ffffff';
  const textColor = isDark ? '#f8fafc' : '#0f172a';
  const headerIconColor = isDark ? '#f1f5f9' : '#1e293b';
  const ayahBadgeColor = isDark ? '#f59e0b' : 'rgba(146, 64, 14, 0.85)';
  const badgeFontSize = Math.max(12, Math.round(fontSize * 0.85));

  const paddingTop = isUiVisible
      ? HEADER_HEIGHT + (insets.top || 0) + 8
      : (insets.top || 0) + 12;

    const paddingBottom = isUiVisible
      ? FOOTER_HEIGHT + (insets.bottom || 0) + 48
      : (insets.bottom || 0) + 38;

  const htmlContent = useMemo(() => {
    if (!verses || verses.length === 0) return '';

    const bodyMarkup = surahGroups.map(group => `
      <div class="surah-container">
        ${group.hasFirstAyah ? `
          <div class="surah-header-frame">
            <span class="surah-title-icon">${getSurahHeaderCharacter(group.surahNumber)}</span>
          </div>
        ` : ''}

        ${group.hasFirstAyah && group.surahNumber !== 9 ? `
          <div class="bismillah">
            ${VISUAL_BISMILLAH}
          </div>
        ` : ''}

        <div class="mushaf-text">
          ${group.versesHtml}
        </div>
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
          ${fontCss}

          * {
            box-sizing: border-box;
            user-select: none;
            -webkit-user-select: none;
            -webkit-touch-callout: none;
          }

          body {
            margin: 0;
            padding: ${paddingTop}px 14px ${paddingBottom}px 14px;
            background-color: ${bgColor};
            font-family: 'UthmanicFont', sans-serif;
            direction: rtl;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-height: 100vh;
            transition: background-color 0.2s ease;
          }

          .surah-container {
            margin-bottom: -35px;
            width: 100%;
          }

          .surah-header-frame {
            text-align: center;
            margin: 0px auto -40px auto;
            width: 100%;
            max-width: 360px;
            height: 160px;
            display: flex;
            justify-content: center;
            align-items: center;
            position: relative;
            background-image: url('file:///android_asset/images/surah_frame.png'), url('images/surah_frame.png'), url('surah_frame.png');
            background-size: 100% 100%;
            background-repeat: no-repeat;
            background-position: center;
            filter: ${isDark ? 'invert(1) hue-rotate(180deg)' : 'none'};
          }

          .surah-title-icon {
            font-family: 'surah_names' !important;
            font-size: 38px;
            color: ${headerIconColor};
            line-height: 1;
            display: inline-block;
            font-feature-settings: "liga" 1, "dlig" 1;
            -webkit-font-feature-settings: "liga" 1, "dlig" 1;
            text-rendering: optimizeLegibility;
            filter: ${isDark ? 'invert(1) hue-rotate(180deg)' : 'none'};
          }

          .bismillah {
            font-family: 'surah_names', sans-serif;
            text-align: center;
            font-size: 36px;
            color: ${headerIconColor};
            margin-top: 3px;
            margin-bottom: 12px;
            line-height: 1.2;
            display: block;
          }

          .mushaf-text {
            font-family: 'UthmanicFont', sans-serif;
            font-size: ${fontSize}px;
            line-height: 2.1;
            color: ${textColor};
            text-align: justify;
            text-align-last: right;
            -webkit-text-align-last: right;
            word-spacing: -0.5px;
          }

          .ayah-badge {
            font-family: 'UthmanicFont', sans-serif;
            color: ${ayahBadgeColor};
            font-size: ${badgeFontSize}px;
            white-space: nowrap;
            pointer-events: none;
          }

          .ayah-container {
            display: inline;
            touch-action: manipulation;
            -webkit-tap-highlight-color: transparent;
          }

          /* Active press feedback */
          .ayah-container:active {
          background-color: ${isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(217, 119, 6, 0.15)'};
            border-radius: 4px;
            opacity: 0.75;
          }
        </style>
      </head>
      <body>
        ${bodyMarkup}
      </body>
      </html>
    `;
  }, [surahGroups,
      verses,
      paddingTop,
      paddingBottom,
      fontSize,
      isDark,
      bgColor,
      textColor,
      headerIconColor,
      ayahBadgeColor,
      badgeFontSize]);

  if (!verses || verses.length === 0) {
    return (
      <View className={`flex-1 items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
        <ActivityIndicator size="small" color="#8e8e93" />
      </View>
    );
  }

  return (
    <View className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      <WebView
        key={`webview-page-${pageNum}-${fontSize}-${theme}-${isUiVisible}`}
        originWhitelist={['*']}
        source={{
          html: htmlContent,
          baseUrl: getBaseUrl(),
        }}
        androidLayerType="hardware"
        cacheEnabled={true}
        domStorageEnabled={true}
        javaScriptEnabled={true}
        injectedJavaScript={INJECTED_LONG_PRESS_JS}
        allowingReadAccessToURL="*"
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        scrollEnabled={true}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        style={{ flex: 1, backgroundColor: bgColor }}
        onMessage={(event) => {
          try {
              const data = JSON.parse(event.nativeEvent.data);

              if (data.type === 'TOGGLE_UI') {
                onToggleUi();
              } else if (data.type === 'AYAH_LONG_PRESS') {
                if (onAyahLongPress) {
                  onAyahLongPress({
                    surahNumber: Number(data.surahNumber),
                    ayahNumber: Number(data.ayahNumber),
                  });
                }
              }
            } catch (e) {
              if (event.nativeEvent.data === 'toggle_ui') {
                onToggleUi();
              }
            }
          }}
      />
    </View>
  );
});


const THEME_OPTIONS = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System Default', value: 'system' },
];

export const EnhancedQuranFooter = ({
  isUiVisible,
  sliderValue,
  setSliderValue,
  handlePageJump,
  previousPage,
  handleRevertPage,
  isDark,
  containerBg,
  borderBg,
  iconColor,
  setSettingsModalVisible,
  insets,
  uiOpacity,
}: any) => {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const isRevertEnabled = previousPage !== null;

  // Get Surah info dynamically based on current slider page
  const currentSurah = getSurahInfoByPage(Math.round(sliderValue));

  return (
    <Animated.View
      pointerEvents={isUiVisible ? 'auto' : 'none'}
      className={`absolute bottom-0 left-0 right-0 z-50 flex-col px-3 border-t ${containerBg} ${borderBg}`}
      style={{
        height: FOOTER_HEIGHT + (insets.bottom || 0) + 16,
        paddingBottom: (insets.bottom || 8) + 8,
        paddingTop: 8,
        opacity: uiOpacity,
      }}
    >
      {/* FLOATING TOOLTIP PREVIEW WHEN SCRUBBING */}
      {isScrubbing && (
        <View className="absolute -top-12 left-0 right-0 items-center justify-center pointer-events-none">
          <View className="bg-teal-800 px-4 py-1.5 rounded-full shadow-md flex-row items-center space-x-2">
            <Text className="text-white font-bold text-xs">
              {`${currentSurah.number}. ${currentSurah.nameTransliterated}`}
            </Text>
            <Text className="text-teal-200 text-xs">•</Text>
            <Text className="text-teal-100 font-semibold text-xs">
              {`Page ${Math.round(sliderValue)}`}
            </Text>
          </View>
        </View>
      )}

      {/* TOP ROW: SETTINGS + [SLIDER BOX] + REVERT */}
      <View className="flex-row items-center justify-between">

              <TouchableOpacity
                onPress={() => setSettingsModalVisible(true)}
                className="p-1 z-10"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons name="cog" size={22} color={iconColor} />
        </TouchableOpacity>

              <View className="flex-1 flex-row items-center justify-center mx-1">
                <TouchableOpacity
                  onPress={() => handlePageJump(Math.min(TOTAL_MUSHAF_PAGES, sliderValue + 1))}
                  className="z-10 p-0 -mr-3"
                  hitSlop={{ top: 10, bottom: 10, left: 4, right: 0 }}
                >
                  <MaterialCommunityIcons
                    name="chevron-left"
                    size={28}
                    color={isDark ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
                <View className="flex-1 justify-center">
                  <Slider
                    style={{ width: '100%', height: 36 }}
                    minimumValue={1}
                    maximumValue={TOTAL_MUSHAF_PAGES}
                    step={1}
                    inverted={true}
                    value={sliderValue}
                    onValueChange={(val) => {
                      if (!isScrubbing) setIsScrubbing(true);
                      setSliderValue(val);
                    }}
                    onSlidingComplete={(val) => {
                      setIsScrubbing(false);
                      handlePageJump(val);
                    }}
                    minimumTrackTintColor="#0F766E"
                    maximumTrackTintColor={isDark ? '#334155' : '#CBD5E1'}
                    thumbTintColor="#0F766E"
                  />
                </View>

                <TouchableOpacity
                  onPress={() => handlePageJump(Math.max(1, sliderValue - 1))}
                  className="z-10 p-0 -ml-3"
                  hitSlop={{ top: 10, bottom: 10, left: 0, right: 4 }}
                >
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={28}
                    color={isDark ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleRevertPage}
                disabled={!isRevertEnabled}
                className={`p-1.5 rounded-full z-10 ${
                  isRevertEnabled ? 'bg-teal-700 opacity-100' : 'bg-transparent opacity-30'
                }`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="undo-variant"
                  size={20}
                  color={
                    isRevertEnabled
                      ? '#FFFFFF'
                      : isDark
                      ? '#64748B'
                      : '#94A3B8'
                  }
                />
              </TouchableOpacity>
            </View>

      {/* BOTTOM ROW: CENTERED PAGE NUMBER */}
      <View className="items-center mt-1">
        <Text className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {`Page ${Math.round(sliderValue)} of ${TOTAL_MUSHAF_PAGES}`}
        </Text>
      </View>
    </Animated.View>
  );
};



// Main QuranReaderScreen component
export default function QuranReaderScreen({ route, navigation }: ReaderRouteParams) {
  const insets = useSafeAreaInsets();
  const uiOpacity = useRef(new Animated.Value(1)).current;
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [loadedPages, setLoadedPages] = useState<{ [pageNumber: number]: ReaderAyah[] }>({});
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [surahName, setSurahName] = useState<string>('');
  const pagerRef = useRef<PagerView>(null);
  const mode = route.params?.mode;
  const targetId = route.params?.targetId;
  const [_currentSurahNumber, setCurrentSurahNumber] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [theme, setTheme] = useState('system');
  const [isHapticEnabled] = useState(true);
  const activeTheme = theme === 'default' ? useColorScheme() || 'light' : theme;
  const isDark = activeTheme === 'dark';
  const containerBg = isDark ? 'bg-slate-900' : 'bg-white';
  const borderBg = isDark ? 'border-slate-800' : 'border-slate-100';
  const textColor = isDark ? 'text-slate-100' : 'text-slate-900';
  const iconColor = isDark ? '#94A3B8' : '#64748B';
  const [sliderValue, setSliderValue] = useState<number>(1);
  const [previousPage, setPreviousPage] = useState<number | null>(null);
  const [fontSize, setFontSize] = useState<number>(() => getReaderFontSize());
  const [audioModalVisible, setAudioModalVisible] = useState(false);
    const [selectedAyahAudio, setSelectedAyahAudio] = useState<{
      surahNum: number;
      ayahNum: number;
      surahNameAr?: string;
        ayahText?: string;
    } | null>(null);



  useEffect(() => {
    setSliderValue(currentPageNum);
  }, [currentPageNum]);

  const handleAyahChange = useCallback((newSurah: number, newAyah: number) => {
    // Search through all currently loaded page slots
    const allVerses = Object.values(loadedPages).flat();
    const matchedVerse = allVerses.find(
      (v: any) =>
        Number(v.surah_number || v.surah_id || 1) === Number(newSurah) &&
        Number(v.number_in_surah) === Number(newAyah)
    );

    setSelectedAyahAudio({
      surahNum: newSurah,
      ayahNum: newAyah,
      surahNameAr: (matchedVerse as any)?.surah_name_ar || `سورة ${newSurah}`,
      ayahText: (matchedVerse as any)?.text || '',
    });
  }, [loadedPages]);

  const fetchSinglePageData = useCallback(async (pNum: number): Promise<ReaderAyah[]> => {
    if (pageMemoryCache.has(pNum)) {
      return pageMemoryCache.get(pNum)!;
    }

    const res = await fetchReaderContent('page', pNum);
    if (res && res.length > 0) {
      const verses = res[0].verses;
      pageMemoryCache.set(pNum, verses);
      return verses;
    }

    return [];
  }, []);


  const loadWindow = useCallback(async (centerPage: number) => {
    const pagesToLoad = [centerPage - 1, centerPage, centerPage + 1].filter(
      p => p >= 1 && p <= TOTAL_MUSHAF_PAGES
    );

    const fetched: { [pNum: number]: ReaderAyah[] } = {};
    await Promise.all(
      pagesToLoad.map(async p => {
        fetched[p] = await fetchSinglePageData(p);
      })
    );

    setLoadedPages(prev => ({ ...prev, ...fetched }));
  }, [fetchSinglePageData]);

  // Jump to target page smoothly when slider is released
  const handlePageJump = useCallback(async (targetPage: number) => {
    const roundedPage = Math.round(targetPage);
    if (roundedPage === currentPageNum) return;

    // Read latest currentPageNum using functional update state logic
    setCurrentPageNum((prevCurrent) => {
      if (Math.abs(roundedPage - prevCurrent) > 2) {
        setPreviousPage(prevCurrent);
      } else {
        setPreviousPage(null);
      }
      return roundedPage;
    });

    setLoading(true);
    await loadWindow(roundedPage);

    if (pagerRef.current) {
      pagerRef.current.setPageWithoutAnimation(1);
    }
    setLoading(false);
  }, [currentPageNum, loadWindow]);

  // Revert back handler
  const handleRevertPage = useCallback(async () => {
    if (previousPage === null) return;
    const pageToReturnTo = previousPage;
    setPreviousPage(currentPageNum);
    setCurrentPageNum(pageToReturnTo);
    setLoading(true);
    await loadWindow(pageToReturnTo);
    if (pagerRef.current) {
      pagerRef.current.setPageWithoutAnimation(1);
    }
    setLoading(false);
  }, [previousPage, currentPageNum, loadWindow]);

  // Haptic feedback trigger
  const triggerHaptic = useCallback(() => {
    if (isHapticEnabled) {
      ReactNativeHapticFeedback.trigger("impactLight", {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
  }, [isHapticEnabled]);

  // Toggle UI elements visibility
  const toggleUi = useCallback(() => {
    setIsUiVisible((prev) => {
      const nextState = !prev;
      StatusBar.setHidden(!nextState, 'fade');

      Animated.timing(uiOpacity, {
        toValue: nextState ? 1 : 0,
        duration: 150,
        useNativeDriver: true,
      }).start();

      return nextState;
    });
  }, [uiOpacity]);

  // Handle bookmark press with animation
  const handleBookmarkPress = useCallback(() => {
    if (!_currentSurahNumber) return;
    triggerHaptic?.();
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    const currentVerses = loadedPages[currentPageNum];
    const firstAyah = currentVerses && currentVerses.length > 0 ? (currentVerses[0] as any) : null;
    const surahNameEnglish = firstAyah?.surah_name_en || firstAyah?.surah_name || `Surah ${_currentSurahNumber}`;
    const juzNum = firstAyah?.juz || firstAyah?.juz_number;
    const bookmarkId = `page_${currentPageNum}`;
    const nowSaved = toggleBookmark({
      id: bookmarkId,
      surahId: _currentSurahNumber,
      surahNameAr: surahName || "سُورَة",
      surahNameEn: surahNameEnglish,
      juzNumber: juzNum ? Number(juzNum) : undefined,
      pageNumber: currentPageNum,
    });
    setIsSaved(nowSaved);
  }, [_currentSurahNumber, loadedPages, currentPageNum, surahName, scaleAnim, triggerHaptic]);

  // Initialize reader with target page
  useEffect(() => {
    let cancelled = false;
    const initReader = async () => {
      try {
        setLoading(true);
        let targetPageNum = 1;

        if (mode === 'page') {
          targetPageNum = targetId;
        } else if (mode) {
          const initialData = await fetchReaderContent(mode, targetId);
          if (initialData && initialData.length > 0) {
            targetPageNum = initialData[0].pageNumber;
          }
        }
        if (!cancelled) {
          setCurrentPageNum(targetPageNum);
          await loadWindow(targetPageNum);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    initReader();
    return () => { cancelled = true; };
  }, [mode, targetId, loadWindow]);

  // Update surah name when page changes
  useEffect(() => {
    const verses = loadedPages[currentPageNum];
    if (verses && verses.length > 0) {
      const firstAyah = verses[0] as any;
      const sName = firstAyah.surah_name_ar || firstAyah.surah_name || `سُورَةُ ${firstAyah.surah_number || 1}`;
      setSurahName(sName.startsWith('سُورَة') ? sName : `سُورَةُ ${sName}`);

      const sNum = Number(firstAyah.surah_number || firstAyah.surah_id || 1);
      setCurrentSurahNumber(sNum);
    }
  }, [currentPageNum, loadedPages]);

  // Save last read surah
  useEffect(() => {
    if (_currentSurahNumber) {
      saveLastReadSurah(_currentSurahNumber);
    }
  }, [_currentSurahNumber]);

  // Check bookmark status for current page
  useEffect(() => {
    if (currentPageNum) {
      const bookmarkId = `page_${currentPageNum}`;
      setIsSaved(isBookmarked(bookmarkId));
    }
  }, [currentPageNum]);

  // Get active window slots for pager
  const activeWindowSlots = useMemo(() => {
    const prev = currentPageNum > 1 ? currentPageNum - 1 : null;
    const next = currentPageNum < TOTAL_MUSHAF_PAGES ? currentPageNum + 1 : null;
    return [prev, currentPageNum, next];
  }, [currentPageNum]);

  // Settings Modal component
  const SettingsModal = useMemo(() => {
    return (
      <Modal
        visible={settingsModalVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setSettingsModalVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className={`rounded-t-3xl  ${
              theme === 'dark' ? 'bg-slate-900' : 'bg-white'
            }`}
            style={{
              maxHeight: SCREEN_HEIGHT * 0.85,
              paddingBottom: insets.bottom || 20,
            }}
          >
            <View className={`flex-row items-center justify-between px-5 pt-4 pb-4 border-b ${
              theme === 'dark' ? 'border-slate-800' : 'border-gray-100'
            }`}>
              <Text className={`text-lg font-semibold ${
                theme === 'dark' ? 'text-slate-100' : 'text-gray-800'
              }`}>
                Reader Settings
              </Text>
              <TouchableOpacity
                onPress={() => setSettingsModalVisible(false)}
                className="p-2 -mr-2"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={theme === 'dark' ? '#94A3B8' : '#64748B'}
                />
              </TouchableOpacity>
            </View>

            <View className='px-5 py-4 '>
              <View className="mb-6">
                <View className="flex-row justify-between items-center">
                  <Text className={`text-base font-semibold ${
                    theme === 'dark' ? 'text-slate-200' : 'text-gray-700'
                  }`}>
                    Font Size
                  </Text>

                </View>
                <Slider
                  style={{ width: '100%', height: 40 }}
                  minimumValue={14}
                  maximumValue={36}
                  step={1}
                  value={fontSize}
                  onValueChange={(value) => {
                    setFontSize(value);
                    saveReaderFontSize(value);
                  }}
                  minimumTrackTintColor="#0F766E"
                  maximumTrackTintColor={theme === 'dark' ? '#334155' : '#CBD5E1'}
                  thumbTintColor="#0F766E"
                />
                <View className="flex-row justify-between px-1">
                  <Text className="text-xs text-gray-400">Small</Text>
                  <Text className="text-xs text-gray-400">Large</Text>
                </View>
              </View>
              {/* Theme Setting */}
              <View className="mb-3">
                <Text className={`text-base font-semibold mb-3 ${
                  theme === 'dark' ? 'text-slate-200' : 'text-gray-700'
                }`}>
                  Theme
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {THEME_OPTIONS.map((themeOption) => {
                    const isSelected = theme === themeOption.value;
                    return (
                      <TouchableOpacity
                        key={themeOption.value}
                        onPress={() => setTheme(themeOption.value)}
                        className={`px-4 py-2 rounded-full border ${
                          isSelected
                            ? 'bg-teal-50 border-teal-600'
                            : theme === 'dark'
                            ? 'border-slate-700 bg-slate-800'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        <Text className={`${
                          isSelected
                            ? 'text-teal-600 font-semibold'
                            : theme === 'dark'
                            ? 'text-slate-300'
                            : 'text-gray-600'
                        }`}>
                          {themeOption.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    );
  }, [
    settingsModalVisible,
    fontSize,
    theme,
    insets.bottom,
  ]);

  // Pager navigation refs and handlers
  const isSwipingRef = useRef(false);
  const pendingPageRef = useRef<number | null>(null);

  // Handle page scroll state changes
  const handlePageScrollStateChanged = useCallback((e: any) => {
    const state = e.nativeEvent.pageScrollState;

    if (state === 'dragging' || state === 'settling') {
      isSwipingRef.current = true;
    } else if (state === 'idle') {
      isSwipingRef.current = false;

      if (pendingPageRef.current !== null) {
        const target = pendingPageRef.current;
        pendingPageRef.current = null;
        setCurrentPageNum(target);
        loadWindow(target);
      }
    }
  }, [loadWindow]);

  // Handle page selection
  const handlePageSelected = useCallback((e: any) => {
    const pos = e.nativeEvent.position;
    let newPage = currentPageNum;

    if (pos === 0 && currentPageNum > 1) {
      newPage = currentPageNum - 1;
    } else if (pos === 2 && currentPageNum < TOTAL_MUSHAF_PAGES) {
      newPage = currentPageNum + 1;
    }

    if (newPage !== currentPageNum) {
      if (isSwipingRef.current) {
        pendingPageRef.current = newPage;
      } else {
        setCurrentPageNum(newPage);
        loadWindow(newPage);
      }
    }
  }, [currentPageNum, loadWindow]);

  // Loading state
  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#1c1c1e" />
      </SafeAreaView>
    );
  }




  // Main render
  return (
    <SafeAreaView edges={[]} className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}
      style={{ backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}>
            <StatusBar
              barStyle={isDark ? 'light-content' : 'dark-content'}
              backgroundColor="transparent"
              translucent
            />
      {/* HEADER */}
      <Animated.View
        pointerEvents={isUiVisible ? 'auto' : 'none'}
        className={`absolute top-0 left-0 right-0 z-50 flex-row items-center justify-between border-b px-4 ${containerBg} ${borderBg}`}
        style={{
          paddingTop: insets.top,
          height: HEADER_HEIGHT + insets.top,
          opacity: uiOpacity,
        }}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="p-2 z-10"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text className={`text-xl ${textColor}`}>←</Text>
        </TouchableOpacity>

        {/* Header Title View */}
        <View style={{ width: 240, height: 50, justifyContent: 'center', alignItems: 'center' }}>
          {_currentSurahNumber ? (
            <WebView
              key={`header-surah-${_currentSurahNumber}`}
              pointerEvents="none"
              originWhitelist={['*']}
              source={{
                baseUrl: getBaseUrl(),
                html: `
                  <!DOCTYPE html>
                  <html>
                  <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
                    <style>
                      ${fontCss}
                      * {
                        box-sizing: border-box;
                        margin: 0;
                        padding: 0;
                        -webkit-tap-highlight-color: transparent;
                        outline: none;
                      }
                      body {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100vh;
                        background: transparent;
                        overflow: hidden;
                        pointer-events: none;
                      }
                      .header-icon {
                        font-family: 'surah_names' !important;
                        font-size: 42px;
                        color: ${isDark ? '#F8FAFC' : '#0F172A'};
                        line-height: 1;
                        font-feature-settings: "liga" 1, "dlig" 1;
                        -webkit-font-feature-settings: "liga" 1, "dlig" 1;
                        text-rendering: optimizeLegibility;
                      }
                    </style>
                  </head>
                  <body>
                    <span class="header-icon">${getSurahHeaderCharacter(_currentSurahNumber)}</span>
                  </body>
                  </html>
                `,
              }}
              style={{ width: 240, height: 50, backgroundColor: 'transparent' }}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
            />
          ) : (
            <Text
              className={`text-center text-xl font-bold ${textColor}`}
              style={{ fontFamily: ARABIC_FONT }}
            >
              {surahName || "سُورَة"}
            </Text>
          )}
        </View>
        {/* Bookmark Button */}
        <TouchableOpacity
          onPress={handleBookmarkPress}
          activeOpacity={0.7}
          className="p-2 items-center justify-center z-10"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <MaterialCommunityIcons
              name={isSaved ? "bookmark" : "bookmark-outline"}
              size={24}
              color={isSaved ? "#0F766E" : iconColor}
            />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
      {/* RTL PAGER VIEW WITH WEBVIEW PAGES */}
      <View className="flex-1">
        <PagerView
          ref={pagerRef}
          style={{ flex: 1 }}
          initialPage={1}
          offscreenPageLimit={1}
          layoutDirection="rtl"
          onPageSelected={handlePageSelected}
          onPageScrollStateChanged={handlePageScrollStateChanged}
          pageMargin={0}
        >
          {activeWindowSlots.map((pNum, index) => (
            <View key={pNum ? `page-${pNum}` : `empty-${index}`} className="flex-1">
              {pNum ? (
                <MushafPage
                  pageNum={pNum}
                  verses={loadedPages[pNum] || []}
                  onToggleUi={toggleUi}
                  onAyahLongPress={({ surahNumber, ayahNumber }) => {
                              const pageVerses = loadedPages[pNum] || [];
                              const matchedVerse = pageVerses.find(
                                (v: any) =>
                                  Number(v.surah_number || v.surah_id || 1) === Number(surahNumber) &&
                                  Number(v.number_in_surah) === Number(ayahNumber)
                              );

                              setSelectedAyahAudio({
                                surahNum: Number(surahNumber),
                                ayahNum: Number(ayahNumber),
                                surahNameAr: matchedVerse?.surah_name_ar || `سورة ${surahNumber}`,
                                ayahText: matchedVerse?.text || '',
                              });
                              setAudioModalVisible(true);
                            }}
                  fontSize={fontSize}
                  theme={theme}
                  isUiVisible={isUiVisible}
                />
              ) : (
                <View className="flex-1 bg-white" />
              )}
            </View>
          ))}
        </PagerView>
      </View>
      {/* FOOTER */}
      <EnhancedQuranFooter
      isUiVisible={isUiVisible}
        toggleUi={toggleUi}
        sliderValue={sliderValue}
        setSliderValue={setSliderValue}
        handlePageJump={handlePageJump}
        previousPage={previousPage}
        handleRevertPage={handleRevertPage}
        isDark={isDark}
        containerBg={containerBg}
        borderBg={borderBg}
        iconColor={iconColor}
        setSettingsModalVisible={setSettingsModalVisible}
        insets={insets}
        uiOpacity={uiOpacity}
      />
      {/* SETTINGS MODAL */}
      {SettingsModal}
      {selectedAyahAudio && (
        <AyahAudioPlayerModal
          visible={audioModalVisible}
          onClose={() => setAudioModalVisible(false)}
          surahNumber={selectedAyahAudio.surahNum}
          ayahNumber={selectedAyahAudio.ayahNum}
          surahNameAr={selectedAyahAudio.surahNameAr || surahName}
          ayahText={selectedAyahAudio.ayahText} // <--- Added: passes the verse text
          onAyahChange={handleAyahChange}       // <--- Added: enables Next/Prev skipping
          isDark={isDark}
        />
      )}
    </SafeAreaView>
  );
}
