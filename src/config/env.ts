import Config from 'react-native-config';

const rawBaseUrl = Config.BASE_URL;
const rawTurnstileSiteKey = Config.TURNSTILE_SITE_KEY;

if (!rawBaseUrl) {
  throw new Error('[env] BASE_URL is missing from .env / react-native-config');
}

if (!__DEV__ && !rawBaseUrl.startsWith('https://')) {
  throw new Error(`[env] Production BASE_URL must use HTTPS. Got: ${rawBaseUrl}`);
}

if (!rawTurnstileSiteKey && __DEV__) {
  console.warn('[env] TURNSTILE_SITE_KEY is empty — auth requests will fail bot check.');
}

export const env = {
  baseUrl: rawBaseUrl.replace(/\/+$/, ''), // strip trailing slashes
  turnstileSiteKey: rawTurnstileSiteKey ?? '',
  isDev: __DEV__,
} as const;

export type Env = typeof env;
