import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Platform,
  Modal,
  Pressable,
  StatusBar,
  useColorScheme,
  UIManager
} from 'react-native';
import PagerView from 'react-native-pager-view';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView , { WebViewMessageEvent } from 'react-native-webview';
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
import { SystemBars } from 'react-native-edge-to-edge';
import { saveLastReadQuran } from '../../../../services/profile/recentReads';
import { useReadingSession } from '../../../../hooks/useReadingSession';
import { useKhatam } from '../../../../hooks/useKhatam';

// Constants and configuration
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

const getSurahHeaderCharacter = (surahNumber: number): string => {
  if (!surahNumber || surahNumber < 1 || surahNumber > 114) return '';
  return `surah${String(surahNumber).padStart(3, '0')}`;
};

const getBaseUrl = (): string => {
  return Platform.OS === 'android' ? 'file:///android_asset/' : '';
};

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

const isFabric = (globalThis as any).nativeFabricUIManager != null;

if (Platform.OS === 'android' && !isFabric && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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


const MushafPage = React.memo(({
  pageNum,
  verses,
  onToggleUi,
  onAyahLongPress,
  fontSize = 30,
  theme = 'light',
  isUiVisible,
}: MushafPageProps) => {
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<React.ElementRef<typeof WebView>>(null);

    const paddingTopWithUi = (insets.top || 0) + HEADER_HEIGHT + 16;
    const paddingTopNoUi = (insets.top || 0) + 16;

    const paddingBottomWithUi = (insets.bottom || 0) + FOOTER_HEIGHT + 24;
    const paddingBottomNoUi = (insets.bottom || 0) + 20;

      useEffect(() => {
        if (!webViewRef.current) return;

        const targetTop = isUiVisible ? paddingTopWithUi : paddingTopNoUi;
        const targetBottom = isUiVisible ? paddingBottomWithUi : paddingBottomNoUi;
        const badgeFontSize = Math.max(13, Math.round(fontSize * 0.95));

        const script = `
          (function() {
            if (document.body) {
              document.body.style.paddingTop = '${targetTop}px';
              document.body.style.paddingBottom = '${targetBottom}px';
            }
            const textElements = document.querySelectorAll('.mushaf-text');
                    textElements.forEach(el => {
                      el.style.fontSize = '${fontSize}px';
                    });

                    const badgeElements = document.querySelectorAll('.ayah-badge');
                    badgeElements.forEach(el => {
                      el.style.fontSize = '${badgeFontSize}px';
                    });
          })();
          true;
        `;

        webViewRef.current.injectJavaScript(script);
      }, [isUiVisible, paddingTopWithUi, paddingTopNoUi, paddingBottomWithUi, paddingBottomNoUi, fontSize]);

      const initialPaddingTop = isUiVisible ? paddingTopWithUi : paddingTopNoUi;
      const initialPaddingBottom = isUiVisible ? paddingBottomWithUi : paddingBottomNoUi;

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
  const badgeFontSize = Math.max(13, Math.round(fontSize * 0.95));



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

        html {
          height: 100%;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
        }

        body {
            margin: 0;
            padding-top: ${initialPaddingTop}px;
            padding-bottom: ${initialPaddingBottom}px;
            padding-left: 16px;
            padding-right: 16px;
            background-color: ${bgColor};
            font-family: 'UthmanicFont', sans-serif;
            direction: rtl;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-height: 100%;
            box-sizing: border-box;
            transition: padding 0.25s cubic-bezier(0.4, 0, 0.2, 1);
            -webkit-font-smoothing: antialiased
            }

            .surah-container {
            margin-bottom: 0px;
            width: 100%;
            padding-top: 8px;
            padding-bottom: 8px;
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
          will-change: transform;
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
          line-height: 1.8;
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

        .ayah-container:active {
          background-color: ${isDark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(217, 119, 6, 0.15)'};
          border-radius: 4px;
        }
      </style>
    </head>
    <body>
      ${bodyMarkup}
    </body>
    </html>
    `;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahGroups,
      verses,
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
        ref={webViewRef}
        key={`webview-page-${pageNum}-${theme}`}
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
        onMessage={(event: WebViewMessageEvent) => {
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
          } catch {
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

export const Footer = ({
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
  const isButtonNav = (insets.bottom || 0) > 35;
  const bottomInsetPadding = isButtonNav ? 6 : (insets.bottom || 0);
  const currentSurah = getSurahInfoByPage(Math.round(sliderValue));

  return (
    <Animated.View
      pointerEvents={isUiVisible ? 'auto' : 'none'}
      className={`absolute bottom-0 left-0 right-0 z-50 flex-col px-3 border-t ${containerBg} ${borderBg}`}
      style={{
        paddingBottom: bottomInsetPadding + 8,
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
const EMPTY_VERSES: ReaderAyah[] = [];

export default function QuranReaderScreen({ route, navigation }: ReaderRouteParams) {
  const systemColorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  useReadingSession('quran');
  const uiOpacity = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pagerRef = useRef<PagerView>(null);
  const [canInitialize, setCanInitialize] = useState(false);
  const [sidesReady, setSidesReady] = useState(false);
  // Swipe locks
  const isSwipingRef = useRef(false);
  const pendingPageRef = useRef<number | null>(null);

  // States
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [loadedPages, setLoadedPages] = useState<{ [pageNumber: number]: ReaderAyah[] }>({});
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [surahName, setSurahName] = useState<string>('');
  const [_currentSurahNumber, setCurrentSurahNumber] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [theme, setTheme] = useState('system');
  const [isHapticEnabled] = useState(true);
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

  // Route Params
  const mode = route.params?.mode;
  const targetId = route.params?.targetId;

  // Theme computations
  const activeTheme = theme === 'system' ? (systemColorScheme || 'light') : theme;
  const isDark = activeTheme === 'dark';
  const containerBg = isDark ? 'bg-slate-900' : 'bg-white';
  const borderBg = isDark ? 'border-slate-800' : 'border-slate-100';
  const textColor = isDark ? 'text-slate-100' : 'text-slate-900';
  const iconColor = isDark ? '#94A3B8' : '#64748B';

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

  const loadWindow = useCallback(
    async (centerPage: number) => {
      const pagesToLoad = [centerPage - 1, centerPage, centerPage + 1].filter(
        (p) => p >= 1 && p <= TOTAL_MUSHAF_PAGES
      );

      const fetched: { [pNum: number]: ReaderAyah[] } = {};
      await Promise.all(
        pagesToLoad.map(async (p) => {
          fetched[p] = await fetchSinglePageData(p);
        })
      );

      setLoadedPages((prev) => ({ ...prev, ...fetched }));
    },
    [fetchSinglePageData]
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('transitionEnd', () => {
      setCanInitialize(true);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (!canInitialize) return;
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
  }, [canInitialize, mode, targetId, loadWindow]);

  useEffect(() => {
    if (!loading) {
      setSidesReady(false);
      let frame1: number;
      let frame2: number;
      frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          setSidesReady(true);
        });
      });
      return () => {
        cancelAnimationFrame(frame1);
        if (frame2) cancelAnimationFrame(frame2);
      };
    }
  }, [currentPageNum, loading]);


  useEffect(() => {
    setSliderValue(currentPageNum);
  }, [currentPageNum]);

  // Audio Handler
  const handleAyahChange = useCallback(
    (newSurah: number, newAyah: number) => {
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
    },
    [loadedPages]
  );

  // Ayah Long Press Callback
  const handleAyahLongPress = useCallback(
    (pNum: number, { surahNumber, ayahNumber }: { surahNumber: number; ayahNumber: number }) => {
      const pageVerses = loadedPages[pNum] || EMPTY_VERSES;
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
    },
    [loadedPages]
  );





  // Jump page handler
  const handlePageJump = useCallback(
    async (targetPage: number) => {
      const roundedPage = Math.round(targetPage);
      if (roundedPage === currentPageNum) return;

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
    },
    [currentPageNum, loadWindow]
  );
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

  const triggerHaptic = useCallback(() => {
    if (isHapticEnabled) {
      ReactNativeHapticFeedback.trigger('impactLight', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
  }, [isHapticEnabled]);

  // 2. Trigger LayoutAnimation when toggling UI
  const toggleUi = useCallback(() => {
    setIsUiVisible((prev) => {
      const nextState = !prev;
      StatusBar.setHidden(!nextState, 'fade');
      Animated.timing(uiOpacity, {
        toValue: nextState ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();

      return nextState;
    });
  }, [uiOpacity]);

  // Handle bookmark trigger
  const handleBookmarkPress = useCallback(() => {
    if (!_currentSurahNumber) return;
    triggerHaptic();
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    const currentVerses = loadedPages[currentPageNum];
    const firstAyah = currentVerses && currentVerses.length > 0 ? (currentVerses[0] as any) : null;
    const surahNameEnglish =
      firstAyah?.surah_name_en || firstAyah?.surah_name || `Surah ${_currentSurahNumber}`;
    const juzNum = firstAyah?.juz || firstAyah?.juz_number;
    const bookmarkId = `page_${currentPageNum}`;

    const nowSaved = toggleBookmark({
      id: bookmarkId,
      surahId: _currentSurahNumber,
      surahNameAr: surahName || 'سُورَة',
      surahNameEn: surahNameEnglish,
      juzNumber: juzNum ? Number(juzNum) : undefined,
      pageNumber: currentPageNum,
    });
    setIsSaved(nowSaved);
  }, [_currentSurahNumber, loadedPages, currentPageNum, surahName, scaleAnim, triggerHaptic]);


  useEffect(() => {
    const verses = loadedPages[currentPageNum];
    if (verses && verses.length > 0) {
      const firstAyah = verses[0] as any;
      const sName =
        firstAyah.surah_name_ar || firstAyah.surah_name || `سُورَةُ ${firstAyah.surah_number || 1}`;
      setSurahName(sName.startsWith('سُورَة') ? sName : `سُورَةُ ${sName}`);

      const sNum = Number(firstAyah.surah_number || firstAyah.surah_id || 1);
      setCurrentSurahNumber(sNum);
    }
  }, [currentPageNum, loadedPages]);

  useEffect(() => {
    if (_currentSurahNumber) {
      saveLastReadSurah(_currentSurahNumber);
    }
  }, [_currentSurahNumber]);

  useEffect(() => {
    if (currentPageNum >= 1 && currentPageNum <= TOTAL_MUSHAF_PAGES) {
      saveLastReadQuran(currentPageNum);
    }
  }, [currentPageNum]);

  // Check bookmark status
  useEffect(() => {
    if (currentPageNum) {
      const bookmarkId = `page_${currentPageNum}`;
      setIsSaved(isBookmarked(bookmarkId));
    }
  }, [currentPageNum]);


  const { activeKhatam, updateProgress } = useKhatam();
  const mutateProgress = updateProgress.mutate;      // stable

  const lastSyncedPageRef = useRef<number | null>(null);
  const latestPageRef = useRef(currentPageNum);
  const activeKhatamRef = useRef(activeKhatam);
  latestPageRef.current = currentPageNum;
  activeKhatamRef.current = activeKhatam;

  // Debounced save while reading
  useEffect(() => {
    if (!activeKhatam) return;
    if (currentPageNum <= (activeKhatam.lastPage ?? 0)) return;
    if (lastSyncedPageRef.current === currentPageNum) return;

    const timer = setTimeout(() => {
      lastSyncedPageRef.current = currentPageNum;
      mutateProgress({ lastPage: currentPageNum });
    }, 2000);

    return () => clearTimeout(timer);
  }, [currentPageNum, activeKhatam, mutateProgress]);

  // Flush on unmount (swipe fast → back button)
  useEffect(() => {
    return () => {
      const page = latestPageRef.current;
      const k = activeKhatamRef.current;
      if (!k || k.lastPage === page || lastSyncedPageRef.current === page) return;
      lastSyncedPageRef.current = page;
      mutateProgress({ lastPage: page });
    };
  }, [mutateProgress]);

    const activeWindowSlots = useMemo(() => {
      if (currentPageNum === 1) {
        return [1, 2, 3];
      }
      if (currentPageNum === TOTAL_MUSHAF_PAGES) {
        return [TOTAL_MUSHAF_PAGES - 2, TOTAL_MUSHAF_PAGES - 1, TOTAL_MUSHAF_PAGES];
      }
      return [currentPageNum - 1, currentPageNum, currentPageNum + 1];
    }, [currentPageNum]);

    const displayPages = useMemo(() => {
      return [...activeWindowSlots].reverse();
    }, [activeWindowSlots]);

    const initialPageIndex = useMemo(() => {
      const idx = displayPages.indexOf(currentPageNum);
      return idx !== -1 ? idx : 1;
    }, [currentPageNum, displayPages]);

    useEffect(() => {
      if (loadWindow) {
        loadWindow(currentPageNum);
      }
    }, [currentPageNum, loadWindow]);

  const handlePageSelected = (position: number) => {
      const targetPageNum = displayPages[position];

      if (targetPageNum && targetPageNum !== currentPageNum) {
        if (isSwipingRef.current) {
          pendingPageRef.current = targetPageNum;
        } else {
          setCurrentPageNum(targetPageNum);

          let newTargetIndex = 1;
          if (targetPageNum === 1) newTargetIndex = 2;
          if (targetPageNum === TOTAL_MUSHAF_PAGES) newTargetIndex = 0;

          pagerRef.current?.setPageWithoutAnimation(newTargetIndex);
        }
      }
    };

  const SettingsModal = useMemo(() => {
    return (
      <Modal
        visible={settingsModalVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <SystemBars style={isDark ? 'light' : 'dark'} />

        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setSettingsModalVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className={`rounded-t-3xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}
            style={{
              maxHeight: 400,
              paddingBottom: (insets.bottom || 16) + 12,
            }}
          >
            {/* Header */}
            <View
              className={`flex-row items-center justify-between px-6 pt-5 pb-4 border-b ${
                isDark ? 'border-slate-800' : 'border-gray-100'
              }`}
            >
              <Text
                variant="bold"
                className={`text-lg ${
                  isDark ? 'text-slate-100' : 'text-gray-800'
                }`}
              >
                Reader Settings
              </Text>
              <TouchableOpacity
                onPress={() => setSettingsModalVisible(false)}
                className="p-1.5 -mr-1"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={isDark ? '#94A3B8' : '#64748B'}
                />
              </TouchableOpacity>
            </View>

            {/* Settings Body */}
            <View className="px-6 pt-5 pb-2">
              <View className="mb-2">
                <Text
                  variant="semibold"
                  className={`text-sm mb-1 ${
                    isDark ? 'text-slate-200' : 'text-gray-700'
                  }`}
                >
                  Text Size
                </Text>
                <Slider
                  style={{ width: '100%', height: 36 }}
                  minimumValue={24}
                  maximumValue={30}
                  step={0.1}
                  value={fontSize}
                  onValueChange={(value) => {
                    setFontSize(Number(value.toFixed(1)));
                  }}
                  onSlidingComplete={(value) => {
                    saveReaderFontSize(Number(value.toFixed(1)));
                  }}
                  minimumTrackTintColor="#0F766E"
                  maximumTrackTintColor={isDark ? '#334155' : '#CBD5E1'}
                  thumbTintColor="#0F766E"
                />
              </View>

              {/* Theme Selection */}
              <View className="mb-2">
                <Text
                  variant="semibold"
                  className={`text-sm mb-2.5 ${
                    isDark ? 'text-slate-200' : 'text-gray-700'
                  }`}
                >
                  Theme
                </Text>
                <View className="flex-row flex-wrap gap-2.5">
                  {THEME_OPTIONS.map((themeOption) => {
                    const isSelected = theme === themeOption.value;
                    return (
                      <TouchableOpacity
                        key={themeOption.value}
                        onPress={() => setTheme(themeOption.value)}
                        activeOpacity={0.7}
                        className={`px-4 py-2 rounded-full border ${
                          isSelected
                            ? 'bg-teal-50 border-teal-600'
                            : isDark
                            ? 'border-slate-700 bg-slate-800'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <Text
                          variant="medium"
                          className={`text-xs ${
                            isSelected
                              ? 'text-teal-700'
                              : isDark
                              ? 'text-slate-300'
                              : 'text-gray-600'
                          }`}
                        >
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
  }, [settingsModalVisible, fontSize, theme, isDark, insets.bottom]);





  return (
    <SafeAreaView
      edges={[]}
      className={`flex-1 ${containerBg}`}
      style={{ backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}
    >
      <SystemBars style={isDark ? 'light' : 'dark'} />

      {/* QURAN HEADER */}
      <Animated.View
        pointerEvents={isUiVisible ? 'auto' : 'none'}
        className={`absolute top-0 left-0 right-0 z-50 flex-row items-center justify-between border-b px-4 ${containerBg} ${borderBg}`}
        style={{
          paddingTop: insets.top,
          height: HEADER_HEIGHT + insets.top,
          opacity: uiOpacity,
        }}
      >
        {/* Back Action */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="p-2 z-10 items-center justify-center"
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={32}
            color={isDark ? '#FFFFFF' : '#64748B'}
          />
        </TouchableOpacity>

        {/* Title View */}
        <View style={{ width: 240, height: 50, justifyContent: 'center', alignItems: 'center' }}>
          {_currentSurahNumber ? (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: 'surah_names',
                fontSize: 40,
                color: isDark ? '#F8FAFC' : '#0F172A',
                textAlign: 'center',
                includeFontPadding: false,
                fontVariant: ['common-ligatures', 'discretionary-ligatures'],
              }}
            >
              {getSurahHeaderCharacter(_currentSurahNumber)}
            </Text>
          ) : (
            <Text
              className={`text-center text-xl font-bold ${textColor}`}
              style={{ fontFamily: ARABIC_FONT }}
            >
              {surahName || 'سُورَة'}
            </Text>
          )}
        </View>

        {/* Bookmark Switch */}
        <TouchableOpacity
          onPress={handleBookmarkPress}
          activeOpacity={0.7}
          className="p-2 items-center justify-center z-10"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <MaterialCommunityIcons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={28}
              color={isSaved ? '#0F766E' : iconColor}
            />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

      {/* RTL PAGER VIEW WITH MUSHAF PAGES */}
      <View style={{ flex: 1, width: '100%', height: '100%' }}>
        {loading ? (
          <View className="flex-1 items-center justify-center" style={{ backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}>
            <ActivityIndicator size="large" color="#0F766E" />
          </View>
        ) : (
          <PagerView
            ref={pagerRef}
            style={{ flex: 1, width: '100%', height: '100%' }}
            initialPage={initialPageIndex}
            offscreenPageLimit={1}
            layoutDirection="ltr"
            onPageScrollStateChanged={(e) => {
              if (e.nativeEvent.pageScrollState === 'idle') {
                isSwipingRef.current = false;
                if (pendingPageRef.current !== null) {
                  const pending = pendingPageRef.current;
                  pendingPageRef.current = null;
                  setCurrentPageNum(pending);
                  let newTargetIndex = 1;
                  if (pending === 1) newTargetIndex = 2;
                  if (pending === TOTAL_MUSHAF_PAGES) newTargetIndex = 0;
                  pagerRef.current?.setPageWithoutAnimation(newTargetIndex);
                }
              } else {
                isSwipingRef.current = true;
              }
            }}
            onPageSelected={(e) => handlePageSelected(e.nativeEvent.position)}
          >
            {displayPages.map((pNum) => {
              const isCenter = pNum === currentPageNum;
              const pageVerses = (isCenter || sidesReady) ? loadedPages?.[pNum] : undefined;

              return (
                <View key={`mushaf-page-${pNum}`} style={{ flex: 1, width: '100%', height: '100%', backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}>
                  {pageVerses ? (
                    <MushafPage
                      pageNum={pNum}
                      verses={pageVerses}
                      onToggleUi={toggleUi}
                      onAyahLongPress={(payload) => handleAyahLongPress(pNum, payload)}
                      fontSize={fontSize}
                      theme={theme}
                      isUiVisible={isUiVisible}
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <ActivityIndicator size="small" color="#0F766E" />
                    </View>
                  )}
                </View>
              );
            })}
          </PagerView>
        )}
      </View>

      {/* FOOTER */}
      <Footer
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

      {/* AUDIO PLAYER MODAL */}
      {selectedAyahAudio && (
        <AyahAudioPlayerModal
          visible={audioModalVisible}
          onClose={() => setAudioModalVisible(false)}
          surahNumber={selectedAyahAudio.surahNum}
          ayahNumber={selectedAyahAudio.ayahNum}
          surahNameAr={selectedAyahAudio.surahNameAr || surahName}
          ayahText={selectedAyahAudio.ayahText}
          onAyahChange={handleAyahChange}
          isDark={isDark}
        />
      )}
    </SafeAreaView>
  );
}
