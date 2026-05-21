import { calculatePrayerTimes } from '../services/prayerEngine';

export const generateMonthlyTimetable = (settings: any, locationInfo: any) => {
  const current = new Date();
  const year = current.getFullYear();
  const month = current.getMonth(); 
  const totalDays = new Date(year, month + 1, 0).getDate();
  
  const monthlyData = [];

  for (let day = 1; day <= totalDays; day++) {
    const targetDate = new Date(year, month, day);
    const dayPrayers = calculatePrayerTimes(
      locationInfo.latitude,
      locationInfo.longitude,
      settings.madhab,
      settings.method,
      settings.offsets,
      settings.timezone,
      {
        enabled: settings.regionalLocation.enabled,
        country: settings.regionalLocation.country ?? '',
        state: settings.regionalLocation.state ?? '',
        district: settings.regionalLocation.district ?? '',
      },
      targetDate
    );

    monthlyData.push({
      dayString: day, // e.g., "1", "2", "3"
      dateObject: targetDate,
      prayers: dayPrayers // Contains array of Fajr, Sunrise, Dhuhr, etc.
    });
  }

  return monthlyData;
};