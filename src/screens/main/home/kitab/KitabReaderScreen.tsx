import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Animated,
  Platform,
  Modal,
  Pressable,
  useColorScheme,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { WebView } from 'react-native-webview';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../../../../components/TextWrapper';
import Slider from '@react-native-community/slider';
import { SystemBars } from 'react-native-edge-to-edge';
import {
  getKitabFontSize,
  saveKitabFontSize,
  getFavoriteKitabs,
  toggleFavoriteKitab,
  isKitabFavorite,
} from '../../../../utils/storage';


import dataset from '../../../../data/dataset.json';

const fontCss = Platform.select({
  android: `
    @font-face {
      font-family: 'TestMalaFont';
      src: url('fonts/arabic-reg.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
    @font-face {
      font-family: 'MalaSpecificFont';
      src: url('fonts/Sakkal.ttf') format('truetype'); /* Replace arabic-mala.ttf with your actual mala font file name */
      font-weight: normal;
      font-style: normal;
    }
  `,
  ios: `
    @font-face {
      font-family: 'TestMalaFont';
      src: url('arabic-reg.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
    @font-face {
      font-family: 'MalaSpecificFont';
      src: url('arabic-mala.ttf') format('truetype'); /* Replace arabic-mala.ttf with your actual mala font file name */
      font-weight: normal;
      font-style: normal;
    }
  `,
});



export const KitabReaderScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const systemColorScheme = useColorScheme();
  const webViewRef = useRef<WebView>(null);

  const [fontSize, setFontSize] = useState<number>(() => getKitabFontSize());

  const routeParams = route.params || {};
  const kitabId = routeParams.kitabId || routeParams.itemId;
  const { title } = route.params;


  const fontScale = useMemo(() => (fontSize / 20).toFixed(2), [fontSize]);
  const [counterValue, setCounterValue] = useState<number>(0);
  const insets = useSafeAreaInsets();
  const { width, height } = useSafeAreaFrame();
  const isLandscape = width > height;
  const headerTopInset = isLandscape ? 20 : insets.top;

  // Animated values and visibility states
  const uiOpacity = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [isFavorite, setIsFavorite] = useState<boolean>(() => isKitabFavorite(kitabId));
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(0); // Default Off

  const resumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const HEADER_HEIGHT = 55;
  const [theme, setTheme] = useState('system');
  const THEME_OPTIONS = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'System Default', value: 'system' },
  ];
  const activeTheme = theme === 'system' ? (systemColorScheme || 'light') : theme;
  const isDark = activeTheme === 'dark';

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactLight', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);


    useEffect(() => {
      if (webViewRef.current) {
        const payload = JSON.stringify({ type: 'SET_SCROLL_SPEED', speed: scrollSpeed });

        webViewRef.current.injectJavaScript(`
          window.postMessage(${JSON.stringify(payload)}, '*');
          true;
        `);
      }
    }, [scrollSpeed]);


    useEffect(() => {
      return () => {
        if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
      };
    }, []);

  // Toggle Header/Footer visibility smooth animation
  const toggleUiVisibility = useCallback(() => {
    triggerHaptic();
    const nextState = !isUiVisible;
    setIsUiVisible(nextState);

    Animated.timing(uiOpacity, {
      toValue: nextState ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [isUiVisible, uiOpacity, triggerHaptic]);

  useEffect(() => {
    setIsFavorite(isKitabFavorite(kitabId));
  }, [kitabId]);


  const handleToggleFavorite = () => {
    triggerHaptic();
    const newFavoriteState = toggleFavoriteKitab({
      kitabId: kitabId,
      kitabTitle: title || kitabId,
    });
    setIsFavorite(newFavoriteState);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const rawList = useMemo(() => {
    if (!dataset) return [];
    if (Array.isArray(dataset)) return dataset;
    return (
      (dataset as any)?.data ||
      (dataset as any)?.kitabs ||
      (dataset as any)?.items ||
      (typeof dataset === 'object' ? Object.values(dataset).flat() : [])
    );
  }, [dataset]);

  const selectedKitab = useMemo(() => {
    if (!kitabId || !Array.isArray(rawList)) return null;

    const item = rawList.find(
      (i: any) =>
        String(i.id) === String(kitabId) ||
        String(i._id) === String(kitabId) ||
        String(i.key) === String(kitabId)
    );

    if (!item) return null;

    const arabicTitle =
      item.titles?.ar ||
      item.title_ar ||
      item.arabic_title ||
      routeParams?.arabicTitle ||
      routeParams?.arTitle ||
      null;

    const pageTitle =
      item.titles?.en ||
      item.title_en ||
      item.title ||
      routeParams?.title ||
      'Kitab Reader';

    return {
      ...item,
      arabicTitle,
      pageTitle,
    };
  }, [kitabId, rawList, routeParams]);

  const pageTitle = selectedKitab?.pageTitle || routeParams.title || 'Kitab Reader';
  const arabicTitle = selectedKitab?.arabicTitle || routeParams.arabicTitle || null;

  const contentItems: any[] = useMemo(() => {
    if (!selectedKitab) return [];
    return (
      selectedKitab.items ||
      selectedKitab.verses ||
      selectedKitab.content ||
      selectedKitab.rows ||
      selectedKitab.data ||
      []
    );
  }, [selectedKitab]);

  const htmlContent = useMemo(() => {
      if (!contentItems.length) return '';

      const activeKitabId = String(
        routeParams?.kitabId || kitabId || ''
      ).toLowerCase();

      return contentItems
        .map((item) => {
          if (!item) return '';

          const itemType = String(item.type || '').toLowerCase();
          const itemId = String(item.id || item.kitabId || item.data?.id || '').toLowerCase();
          const itemCategory = String(item.category || item.data?.category || '').toLowerCase();
          const ARABIC_MALAYALAM_EXCEPTIONS = [
            'kundoor_ustad_baith',
            // 'another_arabic_malayalam_item_id'
          ];

          const itemIsMala =
            Boolean(kitabId?.toLowerCase().includes('mala')) ||
            activeKitabId.includes('mala') ||
            item.isMala === true ||
            item.data?.isMala === true ||
            itemId.includes('mala') ||
            itemType.includes('mala') ||
            itemCategory.includes('mala') ||
              ARABIC_MALAYALAM_EXCEPTIONS.some(
                (id) => itemId.includes(id) || activeKitabId.includes(id)
              );

          if (
            item.type === 'widget' ||
            item.type === 'divider' ||
            item.data?.ar === 'divider'
          ) {
            return `
              <div class="divider">
                <div class="divider-line"></div>
                <div class="divider-dots">• ✦ •</div>
                <div class="divider-line"></div>
              </div>
            `;
          }

          const rawCount =
            item.data?.count ||
            item.data?.repeat ||
            item.data?.times ||
            item.count ||
            item.repeat ||
            null;
          const parsedCount = rawCount ? parseInt(String(rawCount), 10) : 0;
          const countBadgeHtml =
            parsedCount > 1 ? `<span class="badge">${parsedCount}×</span>` : '';
          const englishText = item.data?.en || item.en || null;
          const englishHtml = englishText ? `<div class="translation">${englishText}</div>` : '';

          if (
            item.type === 'h1' ||
            item.type === 'h2' ||
            item.type === 'h3' ||
            item.type === 'title'
          ) {
            // Extract primary text (Arabic/Main title)
            const headerText =
              typeof item.data?.ar === 'string'
                ? item.data.ar
                : item.value || '';

            // Extract secondary translation text (English/Malayalam/Kannada)
            const translationText =
              item.data?.en ||
              item.data?.ml ||
              item.data?.kn ||
              item.en ||
              null;

            const translationHtml = translationText
              ? `<div class="header-translation">${translationText}</div>`
              : '';

            // Determine tag level based on type
            let headerTag = 'h2';
            let sizeClass = 'header-h2';

            if (item.type === 'h1' || item.type === 'title') {
              headerTag = 'h1';
              sizeClass = 'header-h1';
            } else if (item.type === 'h3') {
              headerTag = 'h3';
              sizeClass = 'header-h3';
            }

            return `
              <div class="header-block">
                <${headerTag} class="header-text ${sizeClass}">
                  ${headerText}
                </${headerTag}>
                ${translationHtml}
              </div>
            `;
          }

          if (item.type === 'baith') {
            let lines: string[] = [];
            if (typeof item.data?.ar === 'string') {
              try {
                const parsed = JSON.parse(item.data.ar);
                if (Array.isArray(parsed)) lines = parsed;
              } catch (e) {
                lines = [item.data.ar];
              }
            } else if (Array.isArray(item.data?.ar)) {
              lines = item.data.ar;
            }

            // --- MALA 2-LINE COUPLET BRANCH ---
            if (itemIsMala) {
              let malaCardsHtml = '';
              for (let i = 0; i < lines.length; i += 2) {
                const line1 = lines[i] || '';
                const line2 = lines[i + 1] || '';
                const coupletIndex = Math.floor(i / 2);
                const bgClass = coupletIndex % 2 === 0 ? 'mala-even' : 'mala-odd';

                const isLastCouplet = i + 2 >= lines.length;
                const badgeHtml =
                  isLastCouplet && countBadgeHtml
                    ? `<div class="baith-badge-wrap">${countBadgeHtml}</div>`
                    : '';

                malaCardsHtml += `
                  <div class="mala-card ${bgClass}">
                    <div class="mala-text mala-line">${line1}</div>
                    ${line2 ? `<div class="mala-text mala-line">${line2}</div>` : ''}
                    ${badgeHtml}
                  </div>
                `;
              }
              return malaCardsHtml;
            }

            // --- STANDARD BAITH CARD LOGIC ---
            let baithCardsHtml = '';
            for (let i = 0; i < lines.length; i += 2) {
              const line1 = lines[i] || '';
              const line2 = lines[i + 1] || '';
              const coupletIndex = Math.floor(i / 2);
              const bgClass = coupletIndex % 2 === 0 ? 'baith-even' : 'baith-odd';

              const isLastCouplet = i + 2 >= lines.length;
              const badgeHtml =
                isLastCouplet && countBadgeHtml
                  ? `<div class="baith-badge-wrap">${countBadgeHtml}</div>`
                  : '';

              baithCardsHtml += `
                <div class="baith-card ${bgClass}">
                  <div class="baith-line">${line1}</div>
                  ${line2 ? `<div class="baith-line">${line2}</div>` : ''}
                  ${badgeHtml}
                </div>
              `;
            }

            return baithCardsHtml;
          }

          // STANDARD PROSE / HADITH / TEXT
          const arabicContent = item.data?.ar || item.value || '';
          const malaProseClass = itemIsMala ? 'mala-text' : '';

          return `
          <div class="prose-block">
            <div class="prose-wrapper">
              <p class="arabic-text ${malaProseClass}">
                ${arabicContent}
                ${countBadgeHtml}
              </p>
            </div>
            ${englishHtml}
          </div>
          `;
        })
        .join('');
    }, [contentItems, routeParams, kitabId]);


    const injectedHtml = useMemo(() => {
      return `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />

          <style id="dynamic-styles">
            :root {
              --font-scale: ${fontScale};
            }
          </style>

          <style>
          ${fontCss}

            * {
              box-sizing: border-box;
              -webkit-tap-highlight-color: transparent;
            }

            body, p, div, span {
              font-family: 'TestMalaFont', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              direction: rtl;

              text-rendering: optimizeLegibility;
              font-feature-settings: "liga" 1, "mset" 1, "calt" 1;
              -webkit-font-feature-settings: "liga" 1, "mset" 1, "calt" 1;

              letter-spacing: normal !important;
              word-spacing: normal !important;
            }

            body {
              background-color: #FAFBF9;
              color: #111827;
              margin: 0;
              padding-top: calc(${HEADER_HEIGHT}px + env(safe-area-inset-top, 0px) + 10px);
              padding-bottom: calc(120px + env(safe-area-inset-bottom, 0px));
              padding-left: 16px;
              padding-right: 16px;
              font-size: ${fontSize}px;
              line-height: 1.8;
              text-align: right;
            }

            .divider {
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 20px 0;
            }
            .divider-line {
              flex: 1;
              height: 1px;
              background-color: #C8D6C9;
            }
            .divider-dots {
              margin: 0 12px;
              color: #1B5E20;
              font-size: 14px;
              opacity: 0.7;
            }

            .header-block {
              text-align: center;
              padding: 12px 0;
              margin-bottom: 8px;
              border-bottom: 1px solid #E8EFE9;
            }

            .header-text {
              color: #1B5E20;
              font-weight: bold;
              line-height: 1.5;
              margin: 0;
            }

            /* Dynamic font sizing proportional to fontSize */
            .header-h1 {
              font-size: ${fontSize + 6}px;
            }

            .header-h2 {
              font-size: ${fontSize + 4}px;
            }

            .header-h3 {
              font-size: ${fontSize}px;
            }

            /* Secondary Translation Styling */
            .header-translation {
              color: #555555;
              font-size: ${Math.max(12, fontSize - 2)}px;
              margin-top: 4px;
              font-weight: normal;
              line-height: 1.4;
            }

            .baith-card {
              width: 100vw;
              margin-left: calc(-50vw + 50%);
              margin-right: calc(-50vw + 50%);
              margin-top: 0;
              margin-bottom: 0;
              padding: 6px 14px;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              gap: 4px;
              border: none;
              border-radius: 0;
            }

            .baith-odd, .baith-even {
              display: flex;
              flex-direction: column;
              align-items: flex-end;
            }

            .baith-odd {
              background-color: #F2F7F3;
              padding-right: max(2px, calc(22vw / var(--font-scale, 1)));
              padding-left: 14px;
              transition: padding-right 0.15s ease-out;
            }

            .baith-even {
              background-color: #E5EFE7;
              padding-right: 14px;
              padding-left: 14px;
            }

            .baith-line {
              color: #000000;
              font-size: ${fontSize}px;
              line-height: 1.6;
              text-align: right;
              direction: rtl;
              width: 100%;
              box-sizing: border-box;
              white-space: normal;
              word-break: keep-all !important;
              overflow-wrap: break-word;
              letter-spacing: normal !important;
              word-spacing: normal !important;
            }

            @media screen and (max-width: 380px) {
              .baith-odd {
                padding-right: 20px !important;
              }
            }

            .prose-block {
              width: 100%;
              max-width: 100%;
              margin: 9px 0;
              padding: 0 6px;
              box-sizing: border-box;
            }

            .prose-wrapper {
              position: relative;
              width: 100%;
              display: block;
            }

            .arabic-text {
              color: #1C2A1E;
              font-size: ${fontSize}px;
              line-height: 1.8;
              direction: rtl;
              margin: 0;
              padding: 0;
              text-align: justify;
              text-justify: inter-word;
              -webkit-text-justify: inter-word;
              text-align-last: right;
              letter-spacing: 0px !important;
              font-variant-ligatures: normal;
              white-space: normal;
              word-break: keep-all !important;
              overflow-wrap: normal !important;
              -webkit-hyphens: none;
              hyphens: none;
            }

            /* --- MALA STYLES MATCHING BAITH CARD LAYOUT --- */
            .mala-card {
              width: 100vw;
              margin-left: calc(-50vw + 50%);
              margin-right: calc(-50vw + 50%);
              margin-top: 0;
              margin-bottom: 0;
              padding: 6px 14px;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              gap: 2px;
              border: none;
              border-radius: 0;
            }

            .mala-odd, .mala-even {
              display: flex;
              flex-direction: column;
              align-items: flex-end;
            }

            .mala-odd {
              background-color: #F2F7F3;
              padding-right: max(8px, calc(22vw / var(--font-scale, 1)));
              padding-left: 14px;
              transition: padding-right 0.15s ease-out;
            }

            .mala-even {
              background-color: #E5EFE7;
              padding-right: 14px;
              padding-left: 14px;
            }

            .mala-line,
            .mala-card .mala-text,
            div.mala-text,
            p.mala-text {
              font-family: 'MalaSpecificFont';
              color: #1C2A1E !important;
              font-size: ${fontSize + 4}px;
              line-height: 1.7 !important;
              text-align: right !important;
              direction: rtl !important;
              width: 100% !important;
              box-sizing: border-box !important;
              white-space: normal !important;
              word-break: keep-all !important;
              overflow-wrap: break-word !important;
              letter-spacing: normal !important;
              word-spacing: normal !important;
            }

            @media screen and (max-width: 380px) {
              .mala-odd {
                padding-right: 20px !important;
              }
            }

            .badge {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              background-color: #E6EFE8;
              color: #1C2A1E;
              font-size: ${fontSize}px;
              font-weight: 700;
              padding: 2px 8px;
              border-radius: 12px;
              border: 1px solid #C8DCD0;
              margin-right: 8px;
              margin-bottom: 4px;
              vertical-align: middle;
              line-height: 1.2;
            }

            .translation {
              direction: ltr;
              text-align: left;
              font-size: ${Math.max(12, fontSize - 4)}px;
              color: #6B7280;
              line-height: 1.5;
              margin-top: 4px;
              font-family: sans-serif;
            }
          </style>
        </head>
        <body>
          ${htmlContent}

          <script>
            (function() {
              let animationFrameId = null;
              let isTouchPaused = false;
              let resumeTimeout = null;
              let isDragging = false;
              let currentY = window.scrollY;

              const SPEED_MAP = {
                0: 0,
                0.25: 0.15,
                0.5: 0.35,
                0.75: 0.65,
                1: 1.0,
              };

              function startAutoScroll(speed) {
                if (animationFrameId) cancelAnimationFrame(animationFrameId);

                const step = SPEED_MAP[speed] || 0;
                if (step === 0) return;
                currentY = window.scrollY;
                function scrollStep() {
                  if (!isTouchPaused) {
                    currentY += step;
                    window.scrollTo(0, currentY);

                    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
                    if (currentY >= maxScroll - 2) {
                      cancelAnimationFrame(animationFrameId);
                      return;
                    }
                  } else {
                    currentY = window.scrollY;
                  }
                  animationFrameId = requestAnimationFrame(scrollStep);
                }
                animationFrameId = requestAnimationFrame(scrollStep);
              }

              window.addEventListener('touchstart', function() {
                isDragging = false;
                isTouchPaused = true;
                if (resumeTimeout) clearTimeout(resumeTimeout);
              });

              window.addEventListener('touchmove', function() {
                isDragging = true;
              });

              window.addEventListener('touchend', function() {
                if (resumeTimeout) clearTimeout(resumeTimeout);
                resumeTimeout = setTimeout(function() {
                  currentY = window.scrollY;
                  isTouchPaused = false;
                }, 1000);
              });

              function handleIncomingMessage(event) {
                try {
                  const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
                  if (!data) return;

                  if (data.type === 'SET_SCROLL_SPEED') {
                    startAutoScroll(data.speed);
                  }

                  if (data.type === 'SET_FONT_SIZE') {
                    const fs = data.fontSize;
                    const scale = data.fontScale;

                    document.documentElement.style.setProperty('--font-scale', scale);
                    document.body.style.fontSize = fs + 'px';

                    // Text Element Updates
                    document.querySelectorAll('.arabic-text').forEach(el => el.style.fontSize = fs + 'px');
                    document.querySelectorAll('.baith-line').forEach(el => el.style.fontSize = fs + 'px');
                    document.querySelectorAll('.mala-text').forEach(el => el.style.fontSize = (fs + 4) + 'px');

                    // Header Updates
                    document.querySelectorAll('.header-h1').forEach(el => el.style.fontSize = (fs + 6) + 'px');
                    document.querySelectorAll('.header-h2').forEach(el => el.style.fontSize = (fs + 4) + 'px');
                    document.querySelectorAll('.header-h3').forEach(el => el.style.fontSize = fs + 'px');

                    // English & Translation Updates
                    document.querySelectorAll('.translation').forEach(el => el.style.fontSize = Math.max(12, fs - 4) + 'px');
                    document.querySelectorAll('.header-translation').forEach(el => el.style.fontSize = Math.max(12, fs - 2) + 'px');

                    // Badge Updates
                    document.querySelectorAll('.badge').forEach(el => el.style.fontSize = Math.max(12, fs - 6) + 'px');
                  }
                } catch (e) {}
              }

              window.addEventListener('message', handleIncomingMessage);
              document.addEventListener('message', handleIncomingMessage);

              document.addEventListener('click', function() {
                if (!isDragging && window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TOGGLE_UI' }));
                }
              });
            })();
          </script>
        </body>
        </html>
      `;
    }, [htmlContent]);


  const onWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'TOGGLE_UI') {
        toggleUiVisibility();
      }
    } catch (e) {
      // Fallback for simple string messages
      toggleUiVisibility();
    }
  };

  const renderHeader = () => (
    <Animated.View
      pointerEvents={isUiVisible ? 'auto' : 'none'}
      className="absolute top-0 left-0 right-0 z-50 flex-row items-center justify-between border-b border-gray-200 bg-white px-4"
      style={{
        paddingTop: headerTopInset,
        height: HEADER_HEIGHT + headerTopInset,
        opacity: uiOpacity,
      }}
    >
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        className="p-2 z-10 items-center justify-center"
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        <MaterialCommunityIcons
          name="chevron-left"
          size={32}
          color={isDark ? '#FFFFFF' : '#64748B'} // Or use your theme variable
        />
      </TouchableOpacity>


      <View className="flex-1 flex-col  items-center justify-center">
        <Text
          numberOfLines={1}
          className="text-xl text-black max-w-[100%]"
          style={{
            fontFamily: 'Tajawal-Bold',
              marginBottom: -2
          }}
        >
          {arabicTitle || 'كِتَاب'}
        </Text>
        <Text
          numberOfLines={1}
          className="text-lg text-black mr-2 max-w-[100%]"
          variant='semibold'
        >
          {pageTitle || 'Kitab'}
        </Text>

      </View>

      <TouchableOpacity
        onPress={handleToggleFavorite}
        activeOpacity={0.7}
        className="p-2 items-center justify-center z-10"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <MaterialCommunityIcons
            name={isFavorite ? 'star' : 'star-outline'}
            size={28}
            color={isFavorite ? '#EAB308' : isDark ? '#94A3B8' : '#64748B'} // Dynamic color support for dark mode
          />
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderFooter = () => {
    // Check if the bottom inset indicates classic 2/3-button navigation (> 35px)
    const isButtonNav = insets.bottom > 35;

    // Set 8px cap for button navigation, 20px cap for gesture navigation
    const bottomPadding = isButtonNav
      ? (insets.bottom ? Math.min(insets.bottom, 8) : 6)
      : (insets.bottom ? Math.min(insets.bottom, 20) : 6);

    return (
      <Animated.View
        pointerEvents={isUiVisible ? 'auto' : 'none'}
        className="absolute bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg px-4"
        style={{
          paddingBottom: bottomPadding,
          paddingTop: 8,
          opacity: uiOpacity,
        }}
      >
        <View className="flex-row items-center justify-center relative min-h-[52px]">
          {/* Left: Settings Button */}
          <TouchableOpacity
            onPress={() => setSettingsModalVisible(true)}
            className="absolute left-0 w-12 h-12 items-center justify-center"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons name="cog-outline" size={28} color="#64748B" />
          </TouchableOpacity>

          {/* Center: Enlarged Counter Component with Haptics */}
          <View className="flex-row items-center bg-gray-100 rounded-full border border-gray-200 px-2 py-1.5 min-w-[200px] justify-between">
            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setCounterValue((prev) => Math.max(0, prev - 1));
              }}
              className="w-12 h-12 rounded-full bg-white items-center justify-center shadow-xs active:bg-gray-50"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="minus" size={24} color="#0F766E" />
            </TouchableOpacity>

            <Text className="px-6 font-bold text-xl text-teal-900 min-w-[56px] text-center">
              {counterValue}
            </Text>

            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setCounterValue((prev) => prev + 1);
              }}
              className="w-12 h-12 rounded-full bg-white items-center justify-center shadow-xs active:bg-gray-50"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="plus" size={24} color="#0F766E" />
            </TouchableOpacity>
          </View>

          {/* Right: Reset Button */}
          {counterValue > 0 && (
            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setCounterValue(0);
              }}
              className="absolute right-0 px-3.5 py-2 rounded-full bg-gray-100 border border-gray-200"
              activeOpacity={0.7}
            >
              <Text className="text-xs font-semibold text-gray-600">Reset</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    );
  };

  const SettingsModal = useMemo(() => {
      const SPEED_OPTIONS = [
        { label: 'Off', value: 0 },
        { label: '0.25x', value: 0.25 },
        { label: '0.5x', value: 0.5 },
        { label: '0.75x', value: 0.75 },
        { label: '1x', value: 1 },
      ];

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
                maxHeight: 480,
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
                  Settings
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
              <View className="px-6 pt-5 pb-2 space-y-6">
                {/* 1. Font Size */}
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
                        const newSize = Number(value.toFixed(1));
                        setFontSize(newSize);
                        saveKitabFontSize(newSize);
                      }}
                    minimumTrackTintColor="#0F766E"
                    maximumTrackTintColor={isDark ? '#334155' : '#CBD5E1'}
                    thumbTintColor="#0F766E"
                  />
                </View>

                {/* 2. Auto Scroll Speed Selection */}
                <View className="mb-5">
                  <Text
                    variant="semibold"
                    className={`text-sm mb-2.5 ${
                      isDark ? 'text-slate-200' : 'text-gray-700'
                    }`}
                  >
                    Auto Scroll Speed
                  </Text>

                  <View className="flex-row items-center justify-between gap-1.5">
                    {SPEED_OPTIONS.map((option) => {
                      const isSelected = scrollSpeed === option.value;
                      return (
                        <TouchableOpacity
                          key={option.value}
                          onPress={() => setScrollSpeed(option.value)}
                          activeOpacity={0.7}
                          className={`flex-1 py-2 rounded-xl items-center justify-center border ${
                            isSelected
                              ? 'bg-teal-700 border-teal-700'
                              : isDark
                              ? 'border-slate-700 bg-slate-800'
                              : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              isSelected
                                ? 'text-white'
                                : isDark
                                ? 'text-slate-300'
                                : 'text-gray-700'
                            }`}
                          >
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 3. Theme Selection */}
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
    }, [settingsModalVisible, fontSize, scrollSpeed, theme, isDark, insets.bottom]);

  useEffect(() => {
    if (webViewRef.current) {
      const payload = JSON.stringify({
        type: 'SET_FONT_SIZE',
        fontSize: fontSize,
        fontScale: fontScale,
      });

      webViewRef.current.injectJavaScript(`
        window.postMessage(${JSON.stringify(payload)}, '*');
        true;
      `);
    }
  }, [fontSize, fontScale]);

  useFocusEffect(
      useCallback(() => {
        const onBackPress = () => {
          navigation.goBack();
          return true;
        };

        const subscription = BackHandler.addEventListener(
          'hardwareBackPress',
          onBackPress
        );

        return () => subscription.remove();
      }, [navigation])
    );

  return (
    <View className="flex-1 bg-[#FAFBF9]">
      <StatusBar
            hidden={!isUiVisible}
            showHideTransition="slide" // 'slide' or 'fade'
            barStyle="dark-content"
            backgroundColor="transparent"
            translucent={true}
          />
      {/* Header Bar */}
      {renderHeader()}

      {/* Main WebView Content Area */}
      {!selectedKitab || contentItems.length === 0 ? (
        <View className="flex-1 justify-center items-center p-6">
          <Icon name="book-open-blank-variant" size={48} color="#9EA29F" />
          <Text className="mt-2 text-base font-medium text-[#556B59]">
            No content found for this Kitab.
          </Text>
        </View>
      ) : (
          <WebView
            ref={webViewRef}
          originWhitelist={['*']}
          allowFileAccess={true}
          allowUniversalAccessFromFileURLs={true}
          allowingReadAccessToURL={Platform.OS === 'ios' ? 'file://' : undefined}
          onMessage={onWebViewMessage}
          source={{
            html: injectedHtml,
            baseUrl: Platform.OS === 'android' ? 'file:///android_asset/' : 'file://',
          }}
          className="flex-1"
        />
      )}

      {/* Footer */}
      {renderFooter()}

      {/* Settings Modal */}
      {SettingsModal}
    </View>
  );
};
