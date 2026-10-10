import axios from 'axios';
import Config from 'react-native-config';

const api = axios.create({
  baseURL: Config.BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

/**
 * Fetch one Gregorian month's worth of Hijri data from the backend.
 *
 * Caching layers (outermost to innermost):
 *   1. react-query (in-memory + MMKV persistence via mmkvPersister)
 *   2. Backend Redis cache (server-side)
 *   3. Aladhan API (external, only hit on backend Redis miss)
 *
 * We send explicit no-cache headers so that the RN native HTTP layer
 * (OkHttp on Android, NSURLSession on iOS) never sends conditional
 * requests on its own — which would trigger a 304 with no body from
 * a backend that hasn't been fixed to check for If-None-Match.
 */
export const getHijriCalendar = async (
  month: number,
  year: number,
  lat: number,
  lng: number,
): Promise<any[]> => {
  try {
    const response = await api.get('/api/calendar/hijri', {
      params: { month, year, lat, lng },
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
      // Treat 304 as an error so we notice if the backend regresses.
      // After the backend is fixed this never fires, but it protects us.
      validateStatus: (status) => status >= 200 && status < 300,
    });

    const body = response.data;

    // Support both plain-array and { data: [...] } envelopes.
    const payload: any[] =
      body && typeof body === 'object' && 'data' in body && Array.isArray(body.data)
        ? body.data
        : Array.isArray(body)
        ? body
        : [];

    if (console.tron) {
      console.tron.log('Calendar Data Fetched', {
        month,
        year,
        count: payload.length,
        first: payload[0],
      });
    }

    return payload;
  } catch (err: any) {
    console.log(
      '❌ CALENDAR API ERROR:',
      err?.response?.status,
      err?.message,
    );

    if (console.tron) {
      console.tron.error('CALENDAR_API_FAILED', {
        status: err?.response?.status,
        message: err?.message,
      });
    }
    throw err;
  }
};
