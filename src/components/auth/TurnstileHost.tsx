import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  WebView as RNWebView,
  type WebViewMessageEvent,
} from 'react-native-webview';
import { env } from '../../config/env';
import {
  registerTurnstileHost,
  unregisterTurnstileHost,
} from '../../services/auth/turnstile';

type WebViewHandle = { injectJavaScript: (script: string) => void };

type WidgetMessage =
  | { type: 'token'; value: string }
  | { type: 'error'; value: string }
  | { type: 'expired' }
  | { type: 'timeout' };

  const WebView = RNWebView as unknown as React.ComponentType<{
    ref?: React.Ref<WebViewHandle>;
    originWhitelist?: string[];
    source: { html: string };
    onMessage?: (event: WebViewMessageEvent) => void;
    onLoad?: () => void;
    onError?: (event: { nativeEvent: { description: string; code: number } }) => void;
    javaScriptEnabled?: boolean;
    javaScriptCanOpenWindowsAutomatically?: boolean;
    style?: unknown;
    androidLayerType?: 'none' | 'software' | 'hardware';
  }>;

/**
 * Static HTML page. The site key is injected via JSON.stringify to prevent
 * breaking out of the surrounding JS string — the key is app-config, but
 * we treat it defensively anyway.
 */
const buildHtml = (siteKey: string): string => {
  const safeSiteKey = JSON.stringify(siteKey);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  html, body { margin: 0; padding: 0; background: transparent; }
  body { display: flex; align-items: center; justify-content: center; }
</style>
<script>
  function post(payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  }
  window.__hamdooWidgetId = null;
  window.__hamdooReset = function () {
    if (window.__hamdooWidgetId != null && window.turnstile) {
      turnstile.reset(window.__hamdooWidgetId);
    }
  };
  function onloadTurnstileCallback() {
    window.__hamdooWidgetId = turnstile.render('#widget', {
      sitekey: ${safeSiteKey},
      callback: function (token) { post({ type: 'token', value: token }); },
      'error-callback': function (e) { post({ type: 'error', value: String(e) }); },
      'expired-callback': function () { post({ type: 'expired' }); },
      'timeout-callback': function () { post({ type: 'timeout' }); },
      theme: 'light',
    });
  }
</script>
<script
  src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit"
  async defer></script>
</head>
<body>
  <div id="widget"></div>
</body>
</html>`;
};

type Pending = {
  resolve: (token: string) => void;
  reject: (err: Error) => void;
};

export const TurnstileHost: React.FC = () => {
  const webViewRef = useRef<WebViewHandle>(null);
  const pendingRef = useRef<Pending | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const settle = useCallback(
    (outcome: { ok: true; token: string } | { ok: false; error: Error }) => {
      const p = pendingRef.current;
      if (!p) return;
      pendingRef.current = null;
      clearTimer();
      if (outcome.ok) p.resolve(outcome.token);
      else p.reject(outcome.error);
    },
    [clearTimer],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      console.log('[Turnstile] onMessage raw:', event.nativeEvent.data);
      let msg: WidgetMessage;
      try {
        msg = JSON.parse(event.nativeEvent.data) as WidgetMessage;
      } catch {
        return; // ignore non-JSON messages
      }
      if (msg.type === 'token' && typeof msg.value === 'string' && msg.value) {
        settle({ ok: true, token: msg.value });
      } else if (msg.type === 'error') {
        settle({ ok: false, error: new Error(msg.value || 'Turnstile error') });
      } else if (msg.type === 'timeout') {
        settle({ ok: false, error: new Error('Turnstile widget timeout') });
      }
      // 'expired' is informational — the widget auto-retries. We keep waiting.
    },
    [settle],
  );

  useEffect(() => {
    registerTurnstileHost(
      ({ siteKey: _siteKey, timeoutMs }) =>
        new Promise<string>((resolve, reject) => {
          // If a prior pending mint exists, fail it — a new challenge
          // supersedes whatever was in flight.
          if (pendingRef.current) {
            pendingRef.current.reject(new Error('Superseded by a newer mint'));
            pendingRef.current = null;
          }
          clearTimer();

          pendingRef.current = { resolve, reject };

          timerRef.current = setTimeout(() => {
            settle({ ok: false, error: new Error('Turnstile timeout') });
          }, timeoutMs);

          // Ask the widget to reset so it mints a fresh single-use token.
          webViewRef.current?.injectJavaScript(
            'window.__hamdooReset && window.__hamdooReset(); true;',
          );
        }),

    );

    return () => {
      unregisterTurnstileHost();
      clearTimer();
      if (pendingRef.current) {
        pendingRef.current.reject(new Error('Turnstile host unmounted'));
        pendingRef.current = null;
      }
    };
  }, [clearTimer, settle]);

  return (
    <View style={styles.hidden} pointerEvents="none">
      <WebView
        ref={webViewRef}
        onLoad={() => console.log('[Turnstile] WebView loaded')}
        onError={(e) =>
          console.log('[Turnstile] WebView error:', e.nativeEvent)
        }
        originWhitelist={['*']}
        source={{ html: buildHtml(env.turnstileSiteKey) }}
        onMessage={handleMessage}
        javaScriptEnabled
        javaScriptCanOpenWindowsAutomatically={false}
        // Kept off-screen but still executing. Height/width 1 renders
        // invisible widgets on some Android WebViews.
        style={styles.webview}
        androidLayerType="software"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: -1000,
    top: -1000,
  },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
