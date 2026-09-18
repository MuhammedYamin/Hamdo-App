import { Coordinates, CalculationMethod as AdhanMethods, PrayerTimes, Madhab, Prayer } from 'adhan';
import { JuristicMethod, CalculationMethod, ManualOffsets } from '../utils/storage';
import { REGIONAL_LOCATION_DATA } from '../utils/regionalData';

export interface CalculatedPrayer {
  name: string;
  Arabic: string;
  time: string;
  timestamp: number;
  isNext: boolean;
}

const getAdhanMethodParameters = (method: CalculationMethod) => {
  switch (method) {
    case CalculationMethod['University of Islamic Sciences, Karachi']: return AdhanMethods.Karachi();
    case CalculationMethod['Umm Al-Qura University, Makkah']: return AdhanMethods.UmmAlQura();
    case CalculationMethod['Muslim World League']: return AdhanMethods.MuslimWorldLeague();
    case CalculationMethod['Islamic Society of North America']: return AdhanMethods.NorthAmerica();
    case CalculationMethod['Egyptian General Authority of Survey']: return AdhanMethods.Egyptian();
    case CalculationMethod['Turkish Directorate of Religious Affairs']: return AdhanMethods.Turkey();
    case CalculationMethod['Majlis Ugama Islam Singapura']: return AdhanMethods.Singapore();
    case CalculationMethod['Dubai Islamic Affairs and Charitable Activities Department']: return AdhanMethods.Dubai();
    case CalculationMethod['Ministry of Endowments and Islamic Affairs, Qatar']: return AdhanMethods.Qatar();
    case CalculationMethod['Ministry of Awqaf and Islamic Affairs, Kuwait']: return AdhanMethods.Kuwait();
    default: return AdhanMethods.Karachi();
  }
};

export const calculatePrayerTimes = (
  latitude: number,
  longitude: number,
  madhab: JuristicMethod,
  method: CalculationMethod,
  offsets: ManualOffsets,
  timezoneId: string,
  regionalSettings: { enabled: boolean; country: string; state: string; district: string },
  targetDate: Date = new Date()
): CalculatedPrayer[] => {

  let finalLat = latitude;
  let finalLng = longitude;
  let finalMethod = method;
  let finalTimezone = timezoneId;
  let regionalOffsets = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

  // Cascade and intercept configurations dynamically if regional systems are active
  if (regionalSettings?.enabled && regionalSettings.country) {
    const countryConfig = REGIONAL_LOCATION_DATA[regionalSettings.country];

    if (countryConfig) {
      // Auto-assign country-wide fallbacks natively
      if (countryConfig.defaultMethod) finalMethod = countryConfig.defaultMethod;
      if (countryConfig.timezone) finalTimezone = countryConfig.timezone;

      if (countryConfig.hasSubRegions) {
        const targetDistrict = countryConfig.states?.[regionalSettings.state]?.[regionalSettings.district];
        if (targetDistrict) {
          finalLat = targetDistrict.latitude;
          finalLng = targetDistrict.longitude;
          regionalOffsets = targetDistrict.offsets || regionalOffsets;
          // Sub-regions can override defaults if specified structurally
          if (targetDistrict.timezone) finalTimezone = targetDistrict.timezone;
          if (targetDistrict.method) finalMethod = targetDistrict.method;
        }
      } else {
        // Flat structures (e.g., UAE, KSA) map direct coordinates
        if (countryConfig.latitude !== undefined) finalLat = countryConfig.latitude;
        if (countryConfig.longitude !== undefined) finalLng = countryConfig.longitude;
        if (countryConfig.offsets) regionalOffsets = countryConfig.offsets;
      }
    }
  }

  const coordinates = new Coordinates(finalLat, finalLng);
  const params = getAdhanMethodParameters(finalMethod);
  params.madhab = madhab === JuristicMethod.HANAFI ? Madhab.Hanafi : Madhab.Shafi;

  const rawTimes = new PrayerTimes(coordinates, targetDate, params);

  const prayerConfigurations = [
    { key: Prayer.Fajr, name: 'Fajr', Arabic: 'فجر', offset: offsets.fajr + regionalOffsets.fajr },
    { key: Prayer.Sunrise, name: 'Sunrise', Arabic: 'الشروق', offset: offsets.sunrise + regionalOffsets.sunrise },
    { key: Prayer.Dhuhr, name: 'Dhuhr', Arabic: 'ظهر', offset: offsets.dhuhr + regionalOffsets.dhuhr },
    { key: Prayer.Asr, name: 'Asr', Arabic: 'عصر', offset: offsets.asr + regionalOffsets.asr },
    { key: Prayer.Maghrib, name: 'Maghrib', Arabic: 'مغرب', offset: offsets.maghrib + regionalOffsets.maghrib },
    { key: Prayer.Isha, name: 'Isha', Arabic: 'عشاء', offset: offsets.isha + regionalOffsets.isha },
  ];

  const currentTimeMs = Date.now();
  let nextPrayerFlagFound = false;

  // Enforces matching calculation coordinates with target timezone transformations
  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: finalTimezone,
  });

  const results = prayerConfigurations.map((p) => {
    let resolvedDate = rawTimes.timeForPrayer(p.key);
    if (!resolvedDate) resolvedDate = new Date();

    const finalizedTimestamp = resolvedDate.getTime() + (p.offset * 60 * 1000);

    return {
      name: p.name,
      Arabic: p.Arabic,
      time: timeFormatter.format(new Date(finalizedTimestamp)),
      timestamp: finalizedTimestamp,
      isNext: false,
    };
  });

  for (let i = 0; i < results.length; i++) {
    if (results[i].timestamp > currentTimeMs) {
      results[i].isNext = true;
      nextPrayerFlagFound = true;
      break;
    }
  }

  if (!nextPrayerFlagFound) {
    // No prayer left today — compute tomorrow's Fajr for an accurate countdown.
    const tomorrow = new Date(targetDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowRawTimes = new PrayerTimes(coordinates, tomorrow, params);
    let tomorrowFajr = tomorrowRawTimes.timeForPrayer(Prayer.Fajr);
    if (!tomorrowFajr) tomorrowFajr = new Date(tomorrow);

    const fajrOffset = offsets.fajr + regionalOffsets.fajr;
    const tomorrowFajrTimestamp = tomorrowFajr.getTime() + (fajrOffset * 60 * 1000);

    results[0] = {
      ...results[0],
      time: timeFormatter.format(new Date(tomorrowFajrTimestamp)),
      timestamp: tomorrowFajrTimestamp,
      isNext: true,
    };
  }

  return results;
};
