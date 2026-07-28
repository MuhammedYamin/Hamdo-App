import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import PagerView from 'react-native-pager-view';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

import Text from '../../../../components/TextWrapper';
import { ReaderAyah } from '../../../../types/quranDb.types';
import { fetchReaderContent } from '../../../../repositories/quran/readerRepository';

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

const VISUAL_BISMILLAH = "﷽";
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const TOTAL_MUSHAF_PAGES = 604;
const ARABIC_FONT = 'KfgqpcHafsUthmanicScriptRegular-nARZ1';

const pageMemoryCache = new Map<number, ReaderAyah[]>();

const toArabicNumber = (num: number) => {
  return num
    .toString()
    .split('')
    .map(d => ARABIC_DIGITS[parseInt(d, 10)] || d)
    .join('');
};

const HEADER_HEIGHT = 50;
const FOOTER_HEIGHT = 44;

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

const MushafPage = React.memo(({
  pageNum,
  verses,
  onToggleUi
}: {
  pageNum: number;
  verses: ReaderAyah[];
  onToggleUi: () => void;
}) => {
  const insets = useSafeAreaInsets();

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
        return `${cleanedText} <span class="ayah-badge">${ayahNumberAr}</span>`;
      }).join(' ');

      return {
        surahNumber: sNum,
        surahNameAr: rawName.startsWith('سُورَة') ? rawName : `سُورَةُ ${rawName}`,
        hasFirstAyah,
        versesHtml,
      };
    });
  }, [verses]);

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
            padding: ${HEADER_HEIGHT + insets.top + 8}px 14px ${FOOTER_HEIGHT + insets.bottom + 36}px 14px;
            background-color: #ffffff;
            font-family: 'UthmanicFont', sans-serif;
            direction: rtl;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-height: 100vh;

          }

          .surah-container {
            margin-bottom: -35px;
            width: 100%;
          }

          .surah-header-frame {
            text-align: center;
            margin: 0px auto -40px auto; /* Controls top and bottom spacing outside frame */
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
          }

          .surah-title-icon {
            font-family: 'surah_names' !important;
            font-size: 38px;
            color: #1e293b;
            line-height: 1;
            display: inline-block;
            font-feature-settings: "liga" 1, "dlig" 1;
            -webkit-font-feature-settings: "liga" 1, "dlig" 1;
            text-rendering: optimizeLegibility;
          }

          .bismillah {
            font-family: 'surah_names', sans-serif; /* Or 'surah_names' if your font has a custom Bismillah glyph */
            text-align: center;

            /* CALLIGRAPHY STYLING */
            font-size: 36px;       /* Increase or decrease size of the calligraphic ornament */
            color: #1e293b;

            /* POSITIONING & SPACING */
            margin-top: 3px;       /* Adjust spacing between the Surah frame and Bismillah */
            margin-bottom: 12px;   /* Adjust spacing between Bismillah and the first Ayah */
            line-height: 1.2;

            display: block;
          }

          .mushaf-text {
            font-family: 'UthmanicFont', sans-serif;
            font-size: 20px;
            line-height: 2.1;
            color: #0f172a;
            text-align: justify;
            text-align-last: right;
            -webkit-text-align-last: right;
            word-spacing: -0.5px;
          }

          .ayah-badge {
            font-family: 'UthmanicFont', sans-serif;
            color: rgba(146, 64, 14, 0.85);
            font-size: 17px;
            white-space: nowrap;
          }
        </style>
      </head>
      <body onclick="window.ReactNativeWebView.postMessage('toggle_ui')">
        ${bodyMarkup}
      </body>
      </html>
    `;
  }, [surahGroups, verses, insets]);

  if (!verses || verses.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="small" color="#8e8e93" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <WebView
        key={`webview-page-${pageNum}`}
        originWhitelist={['*']}
        source={{
          html: htmlContent,
          baseUrl: getBaseUrl(),
        }}
        androidLayerType="hardware"
        cacheEnabled={true}
        domStorageEnabled={true}
        javaScriptEnabled={true}
        allowingReadAccessToURL="*"
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        style={{ flex: 1, backgroundColor: '#ffffff' }}
        onMessage={(event) => {
          if (event.nativeEvent.data === 'toggle_ui') {
            onToggleUi();
          }
        }}
      />
    </View>
  );
});

export default function QuranReaderScreen({ route, navigation }: ReaderRouteParams) {
  const insets = useSafeAreaInsets();
  const uiOpacity = useRef(new Animated.Value(1)).current;
  const isUiVisible = useRef(true);

  const [loadedPages, setLoadedPages] = useState<{ [pageNumber: number]: ReaderAyah[] }>({});
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [surahName, setSurahName] = useState<string>('');

  const pagerRef = useRef<PagerView>(null);

  const mode = route.params?.mode;
  const targetId = route.params?.targetId;

  const [_currentSurahNumber, setCurrentSurahNumber] = useState<number | null>(null);

  const fetchSinglePageData = async (pNum: number): Promise<ReaderAyah[]> => {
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
  };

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
  }, []);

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

  const toggleUi = useCallback(() => {
    const nextState = !isUiVisible.current;
    isUiVisible.current = nextState;
    Animated.timing(uiOpacity, {
      toValue: nextState ? 1 : 0,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [uiOpacity]);

  const activeWindowSlots = useMemo(() => {
    const prev = currentPageNum > 1 ? currentPageNum - 1 : null;
    const next = currentPageNum < TOTAL_MUSHAF_PAGES ? currentPageNum + 1 : null;
    return [prev, currentPageNum, next];
  }, [currentPageNum]);

  const isSwipingRef = useRef(false);
  const pendingPageRef = useRef<number | null>(null);

  const handlePageScrollStateChanged = (e: any) => {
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
  };

  const handlePageSelected = (e: any) => {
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
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#1c1c1e" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={[]} className="flex-1 bg-white">

      {/* HEADER */}
      <Animated.View
        className="absolute top-0 left-0 right-0 z-50 flex-row items-center justify-between border-b border-slate-100 bg-white/95 px-4"
        style={{
          paddingTop: insets.top,
          height: HEADER_HEIGHT + insets.top,
          opacity: uiOpacity,
        }}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-2">
          <Text className="text-xl text-slate-900">←</Text>
        </TouchableOpacity>

        <View style={{ width: 240, height: 50, justifyContent: 'center', alignItems: 'center' }}>
          {_currentSurahNumber ? (
            <WebView
              key={`header-surah-${_currentSurahNumber}`}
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
                      }
                      body {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100vh;
                        background: transparent;
                        overflow: hidden;
                      }
                      .header-icon {
                        font-family: 'surah_names' !important;

                        /* INCREASE FONT SIZE HERE */
                        font-size: 42px; /* Raised from 32px to 42px */

                        color: #0f172a;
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
              className="text-center text-xl text-slate-900 font-bold"
              style={{ fontFamily: ARABIC_FONT }}
            >
              {surahName || "سُورَة"}
            </Text>
          )}
        </View>

        <View className="w-8" />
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
                />
              ) : (
                <View className="flex-1 bg-white" />
              )}
            </View>
          ))}
        </PagerView>
      </View>

      {/* FOOTER */}
      <Animated.View
        className="absolute  bottom-0 left-0 right-0 z-50 items-center justify-center border-t border-slate-100 bg-white/95"
        style={{
          height: FOOTER_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          opacity: uiOpacity,
        }}
      >
        <Text className="text-xs font-medium text-slate-500">
          صفحة {toArabicNumber(currentPageNum)} من {toArabicNumber(TOTAL_MUSHAF_PAGES)}
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}
