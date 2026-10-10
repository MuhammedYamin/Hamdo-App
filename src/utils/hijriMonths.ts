
export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-awwal",
  "Rabi' al-thani",
  'Jumada al-ula',
  'Jumada al-akhira',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
] as const;

export const GREGORIAN_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

const HIJRI_MONTH_ALIASES: string[][] = [
  ['muharram', 'muharramulharam', 'muharramharam', 'muhrram'],
  ['safar', 'safr', 'safer'],
  ['rabialawwal', 'rabiulawwal', 'rabiulawal', 'rabialawal', 'rabi1', 'rabeealawwal'],
  ['rabialthani', 'rabiulthani', 'rabi2', 'rabeealthani'],
  ['jumadaalula', 'jumadaalulaa', 'jumadaula', 'jumada1', 'jumadaulula', 'jumadaalawwal'],
  [
    'jumadaalakhira', 'jumadaalakhirah', 'jumadalakhira', 'jumadalakhirah',
    'jumadaakhira', 'jumadaakhirah', 'jumada2', 'jumadaalthaniyah',
    'jumadaalthania', 'jumadaalthani', 'jumadathaniyah', 'jumadathania',
  ],
  ['rajab'],
  ['shaban', 'shaaban', 'shabaan'],
  ['ramadan', 'ramadhan', 'ramzan'],
  ['shawwal', 'shawwaal', 'shawal'],
  [
    'dhualqidah', 'dhualqadah', 'dhulqidah', 'dhulqadah', 'dhualqidha',
    'dhulqidha', 'dhualqadah', 'dhulqaadah', 'zulqadah', 'zulqidah',
  ],
  ['dhualhijjah', 'dhulhijjah', 'dhulhijja', 'dhualhijja', 'zulhijjah'],
];

export const normalizeHijriMonth = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʿʾ'’‘ʼ`-]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase();

export const findHijriMonthIndex = (raw: string): number => {
  const norm = normalizeHijriMonth(raw);
  if (!norm) return -1;

  for (let i = 0; i < HIJRI_MONTH_ALIASES.length; i++) {
    if (HIJRI_MONTH_ALIASES[i].includes(norm)) return i;
  }

  for (let i = 0; i < HIJRI_MONTH_ALIASES.length; i++) {
    for (const alias of HIJRI_MONTH_ALIASES[i]) {
      if (
        alias.length >= 6 &&
        norm.length >= 6 &&
        alias.slice(0, 6) === norm.slice(0, 6)
      ) {
        return i;
      }
    }
  }

  return -1;
};

/**
 * Convert any backend spelling to the plain English month name.
 * Falls back to the raw input if we can't identify it — never returns
 * an empty string.
 */
export const getFriendlyMonthName = (raw: string): string => {
  const idx = findHijriMonthIndex(raw);
  return idx >= 0 ? HIJRI_MONTHS[idx] : raw;
};
