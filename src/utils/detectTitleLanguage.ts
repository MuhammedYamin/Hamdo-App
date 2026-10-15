/**
 * Detect the dominant script of a title string.
 *
 * Order of the ranges matters for tie-breaking: earlier entries win when
 * counts are equal. Non-English scripts are listed first so a mixed title
 * with equal parts Latin + Indic lands on the Indic script.
 */

export type DetectedLanguage = 'en' | 'ar' | 'ml' | 'kn';

const SCRIPT_RANGES: Record<DetectedLanguage, RegExp> = {
  // Malayalam
  ml: /[\u0D00-\u0D7F]/g,
  // Kannada
  kn: /[\u0C80-\u0CFF]/g,
  // Arabic (base + supplement + extended-A + presentation forms)
  ar: /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g,
  // Latin (basic + Latin-1 supplement)
  en: /[A-Za-z\u00C0-\u00FF]/g,
};

export const detectTitleLanguage = (title: string): DetectedLanguage => {
  if (!title) return 'en';

  let best: DetectedLanguage = 'en';
  let bestCount = 0;

  (Object.keys(SCRIPT_RANGES) as DetectedLanguage[]).forEach((lang) => {
    const matches = title.match(SCRIPT_RANGES[lang]);
    const count = matches ? matches.length : 0;
    if (count > bestCount) {
      bestCount = count;
      best = lang;
    }
  });

  // No letter characters at all (e.g. pure digits/punctuation) → default en
  return bestCount === 0 ? 'en' : best;
};
