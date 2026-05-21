export interface TimezoneItem {
  name: string;
  id: string;
  offset: string;
}

export const WORLD_TIMEZONES: TimezoneItem[] = [
  // --- WESTERN HEMISPHERE (NEGATIVE OFFSETS) ---
  { name: 'Baker Island / Howland Island', id: 'Etc/GMT+12', offset: 'UTC-12:00' },
  { name: 'Pago Pago / American Samoa', id: 'Pacific/Pago_Pago', offset: 'UTC-11:00' },
  { name: 'Honolulu / Hawaii Standard Time', id: 'Pacific/Honolulu', offset: 'UTC-10:00' },
  { name: 'Marquesas Islands', id: 'Pacific/Marquesas', offset: 'UTC-09:30' },
  { name: 'Anchorage / Alaska Time', id: 'America/Anchorage', offset: 'UTC-09:00' },
  { name: 'Los Angeles / Pacific Time (PST/PDT)', id: 'America/Los_Angeles', offset: 'UTC-08:00' },
  { name: 'Denver / Mountain Time (MST/MDT)', id: 'America/Denver', offset: 'UTC-07:00' },
  { name: 'Chicago / Central Time (CST/CDT)', id: 'America/Chicago', offset: 'UTC-06:00' },
  { name: 'New York / Eastern Time (EST/EDT)', id: 'America/New_York', offset: 'UTC-05:00' },
  { name: 'Caracas / Venezuela', id: 'America/Caracas', offset: 'UTC-04:00' },
  { name: 'St. John\'s / Newfoundland', id: 'America/St_Johns', offset: 'UTC-03:30' },
  { name: 'Buenos Aires / Argentina / Brazil', id: 'America/Argentina/Buenos_Aires', offset: 'UTC-03:00' },
  { name: 'Noronha / South Georgia', id: 'America/Noronha', offset: 'UTC-02:00' },
  { name: 'Ponta Delgada / Azores', id: 'Atlantic/Azores', offset: 'UTC-01:00' },

  // --- BASELINE ---
  { name: 'London / Greenwich Mean Time (GMT/BST)', id: 'Europe/London', offset: 'UTC+00:00' },

  // --- EASTERN HEMISPHERE (POSITIVE OFFSETS) ---
  { name: 'Paris / Berlin / Rome / Central Europe', id: 'Europe/Paris', offset: 'UTC+01:00' },
  { name: 'Cairo / Jerusalem / South Africa', id: 'Africa/Cairo', offset: 'UTC+02:00' },
  { name: 'Makkah / Riyadh / Moscow / Baghdad', id: 'Asia/Riyadh', offset: 'UTC+03:00' },
  { name: 'Tehran / Iran Standard Time', id: 'Asia/Tehran', offset: 'UTC+03:30' },
  { name: 'Dubai / Baku / Muscat / UAE', id: 'Asia/Dubai', offset: 'UTC+04:00' },
  { name: 'Kabul / Afghanistan', id: 'Asia/Kabul', offset: 'UTC+04:30' },
  { name: 'Karachi / Tashkent / Pakistan', id: 'Asia/Karachi', offset: 'UTC+05:00' },
  { name: 'India / New Delhi Standard Time (IST)', id: 'Asia/Kolkata', offset: 'UTC+05:30' },
  { name: 'Kathmandu / Nepal', id: 'Asia/Kathmandu', offset: 'UTC+05:45' },
  { name: 'Dhaka / Almaty / Bangladesh', id: 'Asia/Dhaka', offset: 'UTC+06:00' },
  { name: 'Yangon / Myanmar', id: 'Asia/Yangon', offset: 'UTC+06:30' },
  { name: 'Bangkok / Jakarta / Vietnam', id: 'Asia/Bangkok', offset: 'UTC+07:00' },
  { name: 'Singapore / Beijing / Kuala Lumpur', id: 'Asia/Singapore', offset: 'UTC+08:00' },
  { name: 'Eucla (Western Australia)', id: 'Australia/Eucla', offset: 'UTC+08:45' },
  { name: 'Tokyo / Seoul / Japan Standard Time', id: 'Asia/Tokyo', offset: 'UTC+09:00' },
  { name: 'Adelaide / Darwin / Australia Central', id: 'Australia/Adelaide', offset: 'UTC+09:30' },
  { name: 'Sydney / Melbourne / Vladivostok', id: 'Australia/Sydney', offset: 'UTC+10:00' },
  { name: 'Lord Howe Island', id: 'Australia/Lord_Howe', offset: 'UTC+10:30' },
  { name: 'Magadan / Solomon Islands', id: 'Asia/Magadan', offset: 'UTC+11:00' },
  { name: 'Norfolk Island', id: 'Pacific/Norfolk', offset: 'UTC+11:30' },
  { name: 'Auckland / Fiji / Marshall Islands', id: 'Pacific/Auckland', offset: 'UTC+12:00' },
  { name: 'Chatham Islands', id: 'Pacific/Chatham', offset: 'UTC+12:45' },
  { name: 'Apia / Tokelau / Samoa', id: 'Pacific/Apia', offset: 'UTC+13:00' },
  { name: 'Kiritimati / Line Islands', id: 'Pacific/Kiritimati', offset: 'UTC+14:00' }
];