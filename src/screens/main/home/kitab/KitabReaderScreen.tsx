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
  FlatList,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { WebView, type WebViewProps } from 'react-native-webview';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../../../../components/TextWrapper';
import Slider from '@react-native-community/slider';
import { SystemBars } from 'react-native-edge-to-edge';
import {
  getKitabFontSize,
  saveKitabFontSize,
  getKitabBookmarksForKitab,
  toggleKitabLineBookmark,
  removeKitabBookmarkById,
  KitabBookmark,
} from '../../../../utils/storage';

import dataset from '../../../../data/dataset.json';
import { saveLastReadKitab } from '../../../../services/profile/recentReads';
import { useReadingSession } from '../../../../hooks/useReadingSession';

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
      src: url('fonts/Sakkal.ttf') format('truetype');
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
      src: url('arabic-mala.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
  `,
});

const THEME_OPTIONS = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System Default', value: 'system' },
] as const;

export const KitabReaderScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  useReadingSession('kitab');
  const systemColorScheme = useColorScheme();
  const webViewRef = useRef<WebView<WebViewProps> | null>(null);

  const [fontSize, setFontSize] = useState<number>(() => getKitabFontSize());
  const routeParams = useMemo(() => route.params || {}, [route.params]);
  const kitabId = routeParams.kitabId || routeParams.itemId;
  const { title } = route.params;

  const fontScale = useMemo(() => (fontSize / 20).toFixed(2), [fontSize]);
  const initialFontSize = useRef(fontSize).current;
  const initialFontScale = useMemo(
    () => (initialFontSize / 20).toFixed(2),
    [initialFontSize],
  );
  const [counterValue, setCounterValue] = useState<number>(0);
  const insets = useSafeAreaInsets();
  const { width, height } = useSafeAreaFrame();
  const isLandscape = width > height;
  const headerTopInset = isLandscape ? 20 : insets.top;

  const uiOpacity = useRef(new Animated.Value(1)).current;
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(0);

  // --- Bookmark state ---
  const [bookmarks, setBookmarks] = useState<KitabBookmark[]>(() =>
    getKitabBookmarksForKitab(kitabId),
  );
  const bookmarksRef = useRef<KitabBookmark[]>(bookmarks);
  const [bookmarkModalVisible, setBookmarkModalVisible] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<KitabBookmark | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingScrollRef = useRef<{ itemId: string; lineIndex: number } | null>(null);

  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const HEADER_HEIGHT = 55;
  const [theme, setTheme] = useState('system');

  const activeTheme = theme === 'system' ? systemColorScheme || 'light' : theme;
  const isDark = activeTheme === 'dark';

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactLight', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  const styleAyahMarkers = useCallback((text: string) => {
    if (!text) return text;
    return text.replace(/\u06DD/g, '<span class="ayah-mark">\u06DD</span>');
  }, []);

  // Keep bookmarksRef in sync for use in stable callbacks
  useEffect(() => {
    bookmarksRef.current = bookmarks;
  }, [bookmarks]);

  // Reload bookmarks whenever kitab changes
  useEffect(() => {
    setBookmarks(getKitabBookmarksForKitab(kitabId));
  }, [kitabId]);


  // Show a transient toast
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 1500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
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
    const timerRef = resumeTimeoutRef;
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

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

  const rawList = useMemo(() => {
    if (!dataset) return [];
    if (Array.isArray(dataset)) return dataset;
    return (
      (dataset as any)?.data ||
      (dataset as any)?.kitabs ||
      (dataset as any)?.items ||
      (typeof dataset === 'object' ? Object.values(dataset).flat() : [])
    );
  }, []);

  const selectedKitab = useMemo(() => {
    if (!kitabId || !Array.isArray(rawList)) return null;
    const item = rawList.find(
      (i: any) =>
        String(i.id) === String(kitabId) ||
        String(i._id) === String(kitabId) ||
        String(i.key) === String(kitabId),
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

    return { ...item, arabicTitle, pageTitle };
  }, [kitabId, rawList, routeParams]);

  const pageTitle = selectedKitab?.pageTitle || routeParams.title || 'Kitab Reader';
  const arabicTitle = selectedKitab?.arabicTitle || routeParams.arabicTitle || null;

  // Persist this kitab as the "last read". Fires when kitabId + title
  // resolve, and again on unmount so the time chip on Profile reflects
  // when the user actually stopped reading, not when they began.
  useEffect(() => {
    if (!kitabId || !pageTitle) return;
    saveLastReadKitab(String(kitabId), pageTitle);
    return () => {
      saveLastReadKitab(String(kitabId), pageTitle);
    };
  }, [kitabId, pageTitle]);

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

  // ---------- HTML CONTENT with anchors ----------
  const htmlContent = useMemo(() => {
    if (!contentItems.length) return '';

    const activeKitabId = String(routeParams?.kitabId || kitabId || '').toLowerCase();

    return contentItems
      .map((item: any, itemIndex: number) => {
        if (!item) return '';

        const itemType = String(item.type || '').toLowerCase();
        const itemIdRaw = String(item.id || item.kitabId || item.data?.id || `idx-${itemIndex}`);
        const itemId = itemIdRaw.replace(/"/g, '');
        const itemCategory = String(item.category || item.data?.category || '').toLowerCase();

        const ARABIC_MALAYALAM_EXCEPTIONS = ['kundoor_ustad_baith'];
        const itemIsMala =
          Boolean(kitabId?.toLowerCase().includes('mala')) ||
          activeKitabId.includes('mala') ||
          item.isMala === true ||
          item.data?.isMala === true ||
          itemId.includes('mala') ||
          itemType.includes('mala') ||
          itemCategory.includes('mala') ||
          ARABIC_MALAYALAM_EXCEPTIONS.some(
            (id) => itemId.includes(id) || activeKitabId.includes(id),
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
        const englishHtml = englishText
          ? `<div class="translation">${englishText}</div>`
          : '';

        if (
          item.type === 'h1' ||
          item.type === 'h2' ||
          item.type === 'h3' ||
          item.type === 'title'
        ) {
          const headerText =
            typeof item.data?.ar === 'string' ? item.data.ar : item.value || '';
          const translationText =
            item.data?.en || item.data?.ml || item.data?.kn || item.en || null;
          const translationHtml = translationText
            ? `<div class="header-translation">${translationText}</div>`
            : '';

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
            } catch{
              lines = [item.data.ar];
            }
          } else if (Array.isArray(item.data?.ar)) {
            lines = item.data.ar;
          }

          // --- MALA BRANCH ---
          if (itemIsMala) {
            let malaCardsHtml = '';
            for (let i = 0; i < lines.length; i += 2) {
              const line1 = styleAyahMarkers(lines[i] || '');
              const line2 = styleAyahMarkers(lines[i + 1] || '');
              const coupletIndex = Math.floor(i / 2);
              const bgClass = coupletIndex % 2 === 0 ? 'mala-even' : 'mala-odd';
              const isLastCouplet = i + 2 >= lines.length;
              const badgeHtml =
                isLastCouplet && countBadgeHtml
                  ? `<div class="baith-badge-wrap">${countBadgeHtml}</div>`
                  : '';

              malaCardsHtml += `
                <div class="mala-card ${bgClass}" data-item-id="${itemId}" data-line-index="${coupletIndex}">
                  <div class="mala-text mala-line">${line1}</div>
                  ${line2 ? `<div class="mala-text mala-line">${line2}</div>` : ''}
                  ${badgeHtml}
                </div>
              `;
            }
            return malaCardsHtml;
          }

          // --- STANDARD BAITH BRANCH ---
          let baithCardsHtml = '';
          for (let i = 0; i < lines.length; i += 2) {
            const line1 = styleAyahMarkers(lines[i] || '');
            const line2 = styleAyahMarkers(lines[i + 1] || '');
            const coupletIndex = Math.floor(i / 2);
            const bgClass = coupletIndex % 2 === 0 ? 'baith-even' : 'baith-odd';
            const isLastCouplet = i + 2 >= lines.length;
            const badgeHtml =
              isLastCouplet && countBadgeHtml
                ? `<div class="baith-badge-wrap">${countBadgeHtml}</div>`
                : '';

            baithCardsHtml += `
              <div class="baith-card ${bgClass}" data-item-id="${itemId}" data-line-index="${coupletIndex}">
                <div class="baith-line">${line1}</div>
                ${line2 ? `<div class="baith-line">${line2}</div>` : ''}
                ${badgeHtml}
              </div>
            `;
          }
          return baithCardsHtml;
        }

        // --- PROSE / TEXT ---
        const arabicContent = styleAyahMarkers(item.data?.ar || item.value || '');
        const malaProseClass = itemIsMala ? 'mala-text' : '';

        return `
          <div class="prose-block" data-item-id="${itemId}" data-line-index="0">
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
  }, [contentItems, routeParams, kitabId, styleAyahMarkers]);

  // ---------- INJECTED HTML ----------
  const injectedHtml = useMemo(() => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />

        <style id="dynamic-styles">
          :root {
            --font-scale: ${initialFontScale};
          }
        </style>

        <style>
        ${fontCss}

          * {
            box-sizing: border-box;
            -webkit-tap-highlight-color: transparent;
          }
          /* Disable OS-level text selection & callout so long-press reaches our JS */
          html, body, * {
            -webkit-user-select: none !important;
            -moz-user-select: none !important;
            -ms-user-select: none !important;
            user-select: none !important;
            -webkit-touch-callout: none !important;
          }
          input, textarea {
            -webkit-user-select: text !important;
            user-select: text !important;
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
            font-size: ${initialFontSize}px;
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

          .header-h1 { font-size: ${initialFontSize + 6}px; }
          .header-h2 { font-size: ${initialFontSize + 4}px; }
          .header-h3 { font-size: ${initialFontSize}px; }

          .header-translation {
            color: #555555;
            font-size: ${Math.max(12, initialFontSize - 2)}px;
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
            font-size: ${initialFontSize}px;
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
            .baith-odd { padding-right: 20px !important; }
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
            font-size: ${initialFontSize}px;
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
            font-size: ${initialFontSize + 4}px;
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
            .mala-odd { padding-right: 20px !important; }
          }

          .badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background-color: #E6EFE8;
            color: #1C2A1E;
            font-size: ${Math.max(10, fontSize - 6)}px;
            font-weight: 700;
            padding: 1px 7px;
            border-radius: 12px;
            border: 1px solid #C8DCD0;
            margin-right: 8px;
            margin-bottom: 4px;
            vertical-align: middle;
            line-height: 1.2;
          }

          .ayah-mark {
            font-size: 0.55em;
            line-height: 1;
            vertical-align: middle;
            display: inline-block;
            margin: 0 3px;
            color: #1B5E20;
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

          /* ---------- BOOKMARK VISUALS ---------- */
          [data-item-id] { position: relative; }

          .bk-flash {
            background-color: #FEF3C7 !important;
            transition: background-color 0.6s ease-out;
          }

          [data-item-id].bk-active::before {
            content: '';
            position: absolute;
            left: 0;
            top: 6px;
            bottom: 6px;
            width: 3px;
            background: #F59E0B;
            border-radius: 0 2px 2px 0;
            pointer-events: none;
          }
        </style>
      </head>
      <body>
        ${htmlContent}

        <script>
          /* ============================================================
             LOG FORWARDER — pipes WebView console.log → RN logcat
             ============================================================ */
          (function() {
            var origLog = console.log;
            var origWarn = console.warn;
            var origErr = console.error;
            function forward(level, args) {
              try {
                var msg = Array.prototype.slice.call(args).map(function(a) {
                  try { return typeof a === 'string' ? a : JSON.stringify(a); }
                  catch (e) { return String(a); }
                }).join(' ');
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: '__LOG__', level: level, msg: msg
                  }));
                }
              } catch (e) {}
            }
            console.log   = function() { forward('log', arguments);   origLog.apply(console, arguments); };
            console.warn  = function() { forward('warn', arguments);  origWarn.apply(console, arguments); };
            console.error = function() { forward('error', arguments); origErr.apply(console, arguments); };
          })();

          /* ============================================================
             MAIN APP
             ============================================================ */
          (function() {
            console.log('[INIT] script booting');
            console.log('[INIT] ReactNativeWebView?', !!window.ReactNativeWebView);

            /* ---------- Block native selection/contextmenu ---------- */
            document.addEventListener('contextmenu', function(e) {
              console.log('[EVT] contextmenu blocked');
              e.preventDefault();
              return false;
            });
            document.addEventListener('selectstart', function(e) {
              console.log('[EVT] selectstart blocked');
              e.preventDefault();
              return false;
            });
            document.addEventListener('longpress', function(e) {
              console.log('[EVT] longpress event');
              e.preventDefault();
              return false;
            });

            /* ---------- State ---------- */
            var animationFrameId = null;
            var isTouchPaused = false;
            var resumeTimeout = null;
            var isDragging = false;
            var currentY = window.scrollY;

            var SPEED_MAP = { 0: 0, 1: 0.05, 2: 0.10, 3: 0.15, 4: 0.22 };

            /* ---------- Auto-scroll ---------- */
            function startAutoScroll(speed) {
              console.log('[AUTOSCROLL] speed=' + speed);
              if (animationFrameId) cancelAnimationFrame(animationFrameId);
              var step = SPEED_MAP[speed] || 0;
              if (step === 0) return;
              currentY = window.scrollY;
              function scrollStep() {
                if (!isTouchPaused) {
                  currentY += step;
                  window.scrollTo(0, currentY);
                  var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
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
            window.addEventListener('touchmove', function() { isDragging = true; });
            window.addEventListener('touchend', function() {
              if (resumeTimeout) clearTimeout(resumeTimeout);
              resumeTimeout = setTimeout(function() {
                currentY = window.scrollY;
                isTouchPaused = false;
              }, 1000);
            });

            /* ============================================================
               LONG-PRESS BOOKMARK — with jitter tolerance for real devices
               ============================================================ */
            var _lpTimer = null;
            var _lpFired = false;
            var _lpEl = null;
            var _lpStartX = 0;
            var _lpStartY = 0;
            var MOVE_THRESHOLD = 12; // px of finger drift allowed during hold

            function _anchorFrom(target) {
              return target && target.closest
                ? target.closest('[data-item-id]')
                : null;
            }

            function _fireBookmark(el, source) {
              var itemId    = el.dataset.itemId;
              var lineIndex = parseInt(el.dataset.lineIndex || '0', 10);

              // Grab only the FIRST inner line — not the whole couplet card
              var lineEl = el.querySelector('.baith-line, .mala-line, .arabic-text');
              var rawText = (lineEl ? lineEl.textContent : el.textContent) || '';

              var cleaned = rawText.trim().replace(/\s+/g, ' ');

              // Stop at a separator like " , " or " - " or " – " or " — " if it appears
              var sepIdx = cleaned.search(/\s[,\-–—]\s/);
              if (sepIdx > 0) cleaned = cleaned.slice(0, sepIdx).trim();

              // Also strip a trailing comma/period with no space before it
              cleaned = cleaned.replace(/[،,.;]+$/, '').trim();

              var preview = cleaned.slice(0, 80);

              console.log('[LP] FIRE src=' + source + ' itemId=' + itemId + ' line=' + lineIndex);

              el.classList.add('bk-flash');
              setTimeout(function() { el.classList.remove('bk-flash'); }, 900);
              if (navigator.vibrate) navigator.vibrate(30);

              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'TOGGLE_BOOKMARK_LINE',
                  itemId: itemId,
                  lineIndex: lineIndex,
                  preview: preview,
                }));
                console.log('[LP] → TOGGLE_BOOKMARK_LINE sent');
              } else {
                console.log('[LP] ERROR: no ReactNativeWebView');
              }
            }

            function _startPress(x, y, target, source) {
              var el = _anchorFrom(target);
              console.log('[LP] START src=' + source + ' anchor=' + !!el +
                          ' tag=' + (target && target.tagName));
              if (!el) {
                console.log('[LP] no [data-item-id] ancestor — ignoring');
                return;
              }
              _lpEl = el;
              _lpFired = false;
              _lpStartX = x || 0;
              _lpStartY = y || 0;
              if (_lpTimer) clearTimeout(_lpTimer);
              _lpTimer = setTimeout(function() {
                console.log('[LP] TIMER 550ms fired');
                _lpFired = true;
                _fireBookmark(el, source);
              }, 550);
            }

            function _cancelPress(source) {
              if (_lpTimer) {
                console.log('[LP] CANCEL src=' + source);
                clearTimeout(_lpTimer);
                _lpTimer = null;
              }
              _lpEl = null;
            }

            /* --- TOUCH path --- */
            document.addEventListener('touchstart', function(e) {
              console.log('[EVT] touchstart');
              var t = e.touches && e.touches[0];
              _startPress(t ? t.clientX : 0, t ? t.clientY : 0, e.target, 'touch');
            }, { passive: true });

            document.addEventListener('touchend', function(e) {
              console.log('[EVT] touchend');
              _cancelPress('touchend');
            }, { passive: true });

            document.addEventListener('touchcancel', function(e) {
              console.log('[EVT] touchcancel');
              _cancelPress('touchcancel');
            }, { passive: true });

            document.addEventListener('touchmove', function(e) {
              if (!_lpTimer) return;
              var t = e.touches && e.touches[0];
              if (!t) return;
              var dx = Math.abs(t.clientX - _lpStartX);
              var dy = Math.abs(t.clientY - _lpStartY);
              if (dx > MOVE_THRESHOLD || dy > MOVE_THRESHOLD) {
                _cancelPress('touchmove:' + Math.round(dx) + ',' + Math.round(dy));
              }
            }, { passive: true });

            /* --- POINTER path (emulators / mice) --- */
            document.addEventListener('pointerdown', function(e) {
              console.log('[EVT] pointerdown type=' + e.pointerType);
              _startPress(e.clientX, e.clientY, e.target, 'pointer:' + e.pointerType);
            });
            document.addEventListener('pointerup', function(e) {
              console.log('[EVT] pointerup');
              _cancelPress('pointerup');
            });
            document.addEventListener('pointercancel', function(e) {
              console.log('[EVT] pointercancel');
              _cancelPress('pointercancel');
            });
            document.addEventListener('pointermove', function(e) {
              // also apply threshold to pointer to keep parity with touch
              if (!_lpTimer) return;
              var dx = Math.abs(e.clientX - _lpStartX);
              var dy = Math.abs(e.clientY - _lpStartY);
              if (dx > MOVE_THRESHOLD || dy > MOVE_THRESHOLD) {
                _cancelPress('pointermove:' + Math.round(dx) + ',' + Math.round(dy));
              }
            });

            /* --- MOUSE fallback --- */
            document.addEventListener('mousedown', function(e) {
              console.log('[EVT] mousedown');
              _startPress(e.clientX, e.clientY, e.target, 'mouse');
            });
            document.addEventListener('mouseup', function(e) {
              console.log('[EVT] mouseup');
              _cancelPress('mouseup');
            });

            /* ============================================================
               INCOMING MESSAGES from RN
               ============================================================ */
            function handleIncomingMessage(event) {
              try {
                var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
                if (!data) return;
                console.log('[MSG-IN] type=' + data.type);

                if (data.type === 'SET_SCROLL_SPEED') {
                  startAutoScroll(data.speed);
                }

                if (data.type === 'SET_FONT_SIZE') {
                  var fs = data.fontSize;
                  var scale = data.fontScale;
                  document.documentElement.style.setProperty('--font-scale', scale);
                  document.body.style.fontSize = fs + 'px';
                  document.querySelectorAll('.arabic-text').forEach(function(el) { el.style.fontSize = fs + 'px'; });
                  document.querySelectorAll('.baith-line').forEach(function(el) { el.style.fontSize = fs + 'px'; });
                  document.querySelectorAll('.mala-text').forEach(function(el) { el.style.fontSize = (fs + 4) + 'px'; });
                  document.querySelectorAll('.header-h1').forEach(function(el) { el.style.fontSize = (fs + 6) + 'px'; });
                  document.querySelectorAll('.header-h2').forEach(function(el) { el.style.fontSize = (fs + 4) + 'px'; });
                  document.querySelectorAll('.header-h3').forEach(function(el) { el.style.fontSize = fs + 'px'; });
                  document.querySelectorAll('.translation').forEach(function(el) { el.style.fontSize = Math.max(12, fs - 4) + 'px'; });
                  document.querySelectorAll('.header-translation').forEach(function(el) { el.style.fontSize = Math.max(12, fs - 2) + 'px'; });
                  document.querySelectorAll('.badge').forEach(function(el) { el.style.fontSize = Math.max(10, fs - 6) + 'px'; });
                }

                if (data.type === 'SET_BOOKMARKS') {
                  var cleared = document.querySelectorAll('.bk-active').length;
                  document.querySelectorAll('.bk-active').forEach(function(el) { el.classList.remove('bk-active'); });
                  var applied = 0;
                  (data.bookmarks || []).forEach(function(b) {
                    var el = document.querySelector(
                      '[data-item-id="' + b.itemId + '"][data-line-index="' + b.lineIndex + '"]'
                    );
                    if (el) { el.classList.add('bk-active'); applied++; }
                  });
                  console.log('[BOOKMARKS] cleared=' + cleared + ' applied=' + applied + '/' + (data.bookmarks || []).length);
                }

                if (data.type === 'SCROLL_TO_BOOKMARK') {
                  var el2 = document.querySelector(
                    '[data-item-id="' + data.itemId + '"][data-line-index="' + data.lineIndex + '"]'
                  );
                  if (el2) {
                    console.log('[SCROLL] found anchor — scrolling');
                    isTouchPaused = true;
                    el2.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el2.classList.add('bk-flash');
                    setTimeout(function() { el2.classList.remove('bk-flash'); }, 1400);
                    setTimeout(function() {
                      currentY = window.scrollY;
                      isTouchPaused = false;
                    }, 1500);
                  } else {
                    console.log('[SCROLL] anchor NOT found for', data.itemId, data.lineIndex);
                  }
                }
              } catch (e) {
                console.log('[MSG-IN] ERROR ' + String(e));
              }
            }

            window.addEventListener('message', handleIncomingMessage);
            document.addEventListener('message', handleIncomingMessage);

            /* ============================================================
               CLICK → toggle UI (guarded against long-press)
               ============================================================ */
            document.addEventListener('click', function() {
              if (_lpFired) {
                console.log('[EVT] click ignored (long-press fired)');
                _lpFired = false;
                return;
              }
              if (!isDragging && window.ReactNativeWebView) {
                console.log('[EVT] click → TOGGLE_UI');
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TOGGLE_UI' }));
              }
            });

            console.log('[INIT] all listeners attached');
          })();
        </script>
      </body>
      </html>
    `;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [htmlContent, initialFontScale]);

  // ---------- RN → WebView: SET_BOOKMARKS on change ----------
  useEffect(() => {
    if (!webViewRef.current) return;
    const payload = JSON.stringify({
      type: 'SET_BOOKMARKS',
      bookmarks: bookmarks.map((b) => ({ itemId: b.itemId, lineIndex: b.lineIndex })),
    });
    webViewRef.current.injectJavaScript(`
      window.postMessage(${JSON.stringify(payload)}, '*');
      true;
    `);
  }, [bookmarks]);

  // ---------- Route params → pending scroll ----------
  const { bookmarkItemId, bookmarkLineIndex, _bookmarkTs } = route.params || {};
  useEffect(() => {
    if (bookmarkItemId && typeof bookmarkLineIndex === 'number' && bookmarkLineIndex >= 0) {
      pendingScrollRef.current = { itemId: bookmarkItemId, lineIndex: bookmarkLineIndex };
    }
  }, [bookmarkItemId, bookmarkLineIndex, _bookmarkTs]);

  // ---------- WebView load end ----------
  const handleWebViewLoadEnd = useCallback(() => {
    if (!webViewRef.current) return;

    // 1. Inject current bookmarks so markers paint immediately
    const bmPayload = JSON.stringify({
      type: 'SET_BOOKMARKS',
      bookmarks: bookmarksRef.current.map((b) => ({ itemId: b.itemId, lineIndex: b.lineIndex })),
    });
    webViewRef.current.injectJavaScript(`
      window.postMessage(${JSON.stringify(bmPayload)}, '*');
      true;
    `);

    // 2. If a scroll-to-bookmark was requested via route params, do it now
    if (pendingScrollRef.current) {
      const target = pendingScrollRef.current;
      pendingScrollRef.current = null;
      const scPayload = JSON.stringify({
        type: 'SCROLL_TO_BOOKMARK',
        itemId: target.itemId,
        lineIndex: target.lineIndex,
      });
      webViewRef.current.injectJavaScript(`
        setTimeout(function() {
          window.postMessage(${JSON.stringify(scPayload)}, '*');
        }, 350);
        true;
      `);
    }
  }, []);

  // ---------- Bookmark actions ----------
  const handleToggleBookmark = useCallback(
    (itemId: string, lineIndex: number, preview: string) => {
      if (!kitabId) return;
      triggerHaptic();
      const kitabTitle = pageTitle || title || kitabId;
      const { added, list } = toggleKitabLineBookmark({
        kitabId,
        kitabTitle,
        itemId,
        lineIndex,
        preview: preview || 'Line ' + (lineIndex + 1),
      });
      setBookmarks(getKitabBookmarksForKitab(kitabId));
      showToast(added ? 'Bookmark saved' : 'Bookmark removed');
      void list;
    },
    [kitabId, pageTitle, title, triggerHaptic, showToast],
  );

  const handleJumpToBookmark = useCallback((bm: KitabBookmark) => {
    setBookmarkModalVisible(false);
    setTimeout(() => {
      if (webViewRef.current) {
        const payload = JSON.stringify({
          type: 'SCROLL_TO_BOOKMARK',
          itemId: bm.itemId,
          lineIndex: bm.lineIndex,
        });
        webViewRef.current.injectJavaScript(`
          window.postMessage(${JSON.stringify(payload)}, '*');
          true;
        `);
      }
    }, 300);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!confirmDelete || !kitabId) return;
    triggerHaptic();
    removeKitabBookmarkById(confirmDelete.id);
    setBookmarks(getKitabBookmarksForKitab(kitabId));
    setConfirmDelete(null);
    showToast('Bookmark removed');
  }, [confirmDelete, kitabId, triggerHaptic, showToast]);

  // ---------- WebView → RN ----------
  const onWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === '__LOG__') {
        console.log('🌐 WEBVIEW[' + data.level + ']:', data.msg);
        return;
      }
      if (data.type === 'TOGGLE_UI') {
        toggleUiVisibility();
      } else if (data.type === 'TOGGLE_BOOKMARK_LINE') {
        console.log('🔖 RN got bookmark toggle:', data.itemId, data.lineIndex);
        handleToggleBookmark(data.itemId, data.lineIndex, data.preview);
      }
    } catch  {
      toggleUiVisibility();
    }
  };

  // ---------- Header ----------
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
        <MaterialCommunityIcons name="chevron-left" size={32} color={isDark ? '#FFFFFF' : '#64748B'} />
      </TouchableOpacity>

      <View className="flex-1 flex-col items-center justify-center">
        <Text
          numberOfLines={1}
          className="text-xl text-black max-w-[100%]"
          style={{ fontFamily: 'Tajawal-Bold', marginBottom: -2 }}
        >
          {arabicTitle || 'كِتَاب'}
        </Text>
        <Text numberOfLines={1} className="text-lg text-black mr-2 max-w-[100%]" variant="semibold">
          {pageTitle || 'Kitab'}
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => {
          triggerHaptic();
          setBookmarkModalVisible(true);
        }}
        activeOpacity={0.7}
        className="p-2 items-center justify-center z-10"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <View>
          <MaterialCommunityIcons
            name={bookmarks.length > 0 ? 'bookmark' : 'bookmark-outline'}
            size={26}
            color={bookmarks.length > 0 ? '#F59E0B' : isDark ? '#94A3B8' : '#64748B'}
          />
          {bookmarks.length > 0 && (
            <View
              style={{
                position: 'absolute',
                top: -4,
                right: -6,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: '#F59E0B',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 4,
              }}
            >
              <Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>
                {bookmarks.length > 99 ? '99+' : bookmarks.length}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderFooter = () => {
    const isButtonNav = insets.bottom > 35;
    const bottomPadding = isButtonNav
      ? insets.bottom
        ? Math.min(insets.bottom, 8)
        : 6
      : insets.bottom
        ? Math.min(insets.bottom, 20)
        : 6;

    return (
      <Animated.View
        pointerEvents={isUiVisible ? 'auto' : 'none'}
        className="absolute bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg px-4"
        style={{ paddingBottom: bottomPadding, paddingTop: 8, opacity: uiOpacity }}
      >
        <View className="flex-row items-center justify-center relative min-h-[52px]">
          <TouchableOpacity
            onPress={() => setSettingsModalVisible(true)}
            className="absolute left-0 w-12 h-12 items-center justify-center"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons name="cog-outline" size={28} color="#64748B" />
          </TouchableOpacity>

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

  // ---------- Settings modal ----------
  const SettingsModal = useMemo(() => {
    const SPEED_OPTIONS = [
      { label: 'Off', value: 0 },
      { label: '1x', value: 1 },
      { label: '2x', value: 2 },
      { label: '3x', value: 3 },
      { label: '4x', value: 4 },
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
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setSettingsModalVisible(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className={`rounded-t-3xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}
            style={{ maxHeight: 480, paddingBottom: (insets.bottom || 16) + 12 }}
          >
            <View
              className={`flex-row items-center justify-between px-6 pt-5 pb-4 border-b ${
                isDark ? 'border-slate-800' : 'border-gray-100'
              }`}
            >
              <Text variant="bold" className={`text-lg ${isDark ? 'text-slate-100' : 'text-gray-800'}`}>
                Settings
              </Text>
              <TouchableOpacity
                onPress={() => setSettingsModalVisible(false)}
                className="p-1.5 -mr-1"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons name="close" size={22} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <View className="px-6 pt-5 pb-2 space-y-6">
              <View className="mb-2">
                <Text
                  variant="semibold"
                  className={`text-sm mb-1 ${isDark ? 'text-slate-200' : 'text-gray-700'}`}
                >
                  Text Size
                </Text>
                <Slider
                  style={{ width: '100%', height: 36 }}
                  minimumValue={24}
                  maximumValue={30}
                  step={0.1}
                  value={fontSize}
                  onValueChange={(value) => setFontSize(Number(value.toFixed(1)))}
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

              <View className="mb-5">
                <Text
                  variant="semibold"
                  className={`text-sm mb-2.5 ${isDark ? 'text-slate-200' : 'text-gray-700'}`}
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
                        className={`flex-1 py-2.5 rounded-xl items-center justify-center border ${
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

              <View className="mb-2">
                <Text
                  variant="semibold"
                  className={`text-sm mb-2.5 ${isDark ? 'text-slate-200' : 'text-gray-700'}`}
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
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [navigation]),
  );

  // ---------- Render ----------
  return (
    <View className="flex-1 bg-[#FAFBF9]">
      <StatusBar
        hidden={!isUiVisible}
        showHideTransition="slide"
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />

      {renderHeader()}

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
            onLoadEnd={handleWebViewLoadEnd}
          source={{
            html: injectedHtml,
            baseUrl: Platform.OS === 'android' ? 'file:///android_asset/' : 'file://',
          }}
          className="flex-1"
        />
      )}

      {renderFooter()}
      {SettingsModal}

      {/* ---------- Bookmark List Modal ---------- */}
      <Modal
        visible={bookmarkModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setBookmarkModalVisible(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setBookmarkModalVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className={`rounded-t-3xl ${isDark ? 'bg-slate-900' : 'bg-white'}`}
            style={{ maxHeight: '70%', paddingBottom: (insets.bottom || 16) + 8 }}
          >
            <View
              className={`flex-row items-center justify-between px-6 pt-5 pb-4 border-b ${
                isDark ? 'border-slate-800' : 'border-gray-100'
              }`}
            >
              <Text variant="bold" className={`text-lg ${isDark ? 'text-slate-100' : 'text-gray-800'}`}>
                Bookmarks ({bookmarks.length})
              </Text>
              <TouchableOpacity
                onPress={() => setBookmarkModalVisible(false)}
                className="p-1.5 -mr-1"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons name="close" size={22} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            {bookmarks.length === 0 ? (
              <View className="px-6 py-10 items-center">
                <MaterialCommunityIcons name="bookmark-outline" size={42} color="#9CA3AF" />
                <Text className={`mt-3 text-sm ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                  Long-press any line to bookmark it
                </Text>
              </View>
            ) : (
              <FlatList
                data={bookmarks}
                keyExtractor={(b) => b.id}
                renderItem={({ item: b }) => (
                  <View
                    className={`px-5 py-3.5 border-b ${
                      isDark ? 'border-slate-800' : 'border-gray-100'
                    }`}
                  >
                    {/* Top row: delete icon on left, Arabic preview on right (RTL) */}
                    <View className="flex-row items-start">
                      <TouchableOpacity
                        onPress={() => {
                          triggerHaptic();
                          setConfirmDelete(b);
                        }}
                        className="p-2 -ml-2 mr-1 mt-0.5"
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <MaterialCommunityIcons
                          name="trash-can-outline"
                          size={20}
                          color="#EF4444"
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        className="flex-1"
                        activeOpacity={0.6}
                        onPress={() => handleJumpToBookmark(b)}
                      >
                        <Text
                          numberOfLines={2}
                          style={{
                            fontFamily: 'Cinzel-SemiBold',
                            fontSize: 20,
                            lineHeight: 24,
                            textAlign: 'right',
                            writingDirection: 'rtl',
                            color: isDark ? '#FFFFFF' : '#000000',
                          }}
                        >
                          {b.preview || '—'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Date row, right-aligned under the preview */}
                    <Text
                      style={{
                        marginTop: 4,
                        textAlign: 'right',
                        fontSize: 10,
                        letterSpacing: 0.4,
                        color: isDark ? '#64748B' : '#94A3B8',
                      }}
                    >
                      {new Date(b.createdAt).toLocaleString()}
                    </Text>
                  </View>
                )}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ---------- Delete Confirmation ---------- */}
      <Modal
        visible={!!confirmDelete}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setConfirmDelete(null)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 items-center">
            <Text className="text-xl text-red-600 text-center pt-2" variant="bold">
              Remove Bookmark?
            </Text>
            <Text className="text-sm text-slate-600 text-center mt-3 leading-relaxed px-2">
              This line will no longer be bookmarked.
            </Text>
            <View className="flex-row items-center justify-between w-full mt-7 gap-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setConfirmDelete(null)}
                className="flex-1 py-3.5 bg-slate-100 rounded-2xl items-center border border-slate-200"
              >
                <Text className="text-base text-slate-700" variant="semibold">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleConfirmDelete}
                className="flex-1 py-3.5 bg-red-500 rounded-2xl items-center shadow-md shadow-red-200"
              >
                <Text className="text-base text-white" variant="bold">
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ---------- Toast ---------- */}
      {toast && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: (insets.bottom || 0) + 100,
            alignSelf: 'center',
            backgroundColor: 'rgba(17,24,39,0.92)',
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 20,
          }}
        >
          <Text style={{ color: 'white', fontSize: 13, fontWeight: '600' }}>{toast}</Text>
        </View>
      )}
    </View>
  );
};
