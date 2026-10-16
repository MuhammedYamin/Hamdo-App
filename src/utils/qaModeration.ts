/**
 * Client-side heuristic filter for Ask Moulana question bodies.
 *
 * IMPORTANT: this is a UX filter, not a security layer. It catches
 * obvious garbage (all digits, extreme repetition, very long runs of
 * consonants, emoji-only). It cannot detect:
 *   - spaced/leeted abuse ("f u c k", "f4ck")
 *   - non-Latin abuse (Malayalam, Kannada, Arabic)
 *   - coded abuse
 *
 * The backend must run the authoritative filter (banned-words list or
 * an LLM moderation call) before persisting. See the API doc.
 */

export type QaModerationIssue =
  | "ALL_DIGITS"
  | "LOW_VARIETY"
  | "DIGIT_HEAVY"
  | "CONSONANT_RUN"
  | "PUNCTUATION_HEAVY"
  | "REPEATED_TOKEN";

export type QaModerationResult =
  | { ok: true }
  | { ok: false; issue: QaModerationIssue; message: string };

const VOWELS = /[aeiouAEIOU]/;

/**
 * Matches any letter in any script we support. `\u00C0-\uFFFF` covers
 * Arabic (0600–06FF), Kannada (0C80–0CFF), Malayalam (0D00–0D7F), the
 * Arabic-Indic digits, Devanagari digits, etc. — all BMP scripts we care
 * about. Basic Latin goes through `\w`.
 */
const ANY_ALNUM = /[\w\u00C0-\uFFFF]/;
const ANY_LETTER = /[a-zA-Z\u00C0-\uFFFF]/;

/** Longest run of consecutive consonants (Latin only) before we flag it. */
const MAX_CONSONANT_RUN = 6;
/** Minimum distinct characters for bodies over MIN_VARIETY_THRESHOLD. */
const MIN_VARIETY_THRESHOLD = 20;
const MIN_DISTINCT_CHARS = 5;

export const validateQuestionBody = (raw: string): QaModerationResult => {
  const text = raw.trim();

  // Under 10 chars is a separate length error — skip heuristics.
  if (text.length < 10) return { ok: true };

  // 1. All digits (with optional spaces/punctuation between them)
  const strippedNonDigits = text.replace(/[\s\W_]/g, "");
  if (strippedNonDigits.length > 0 && /^\d+$/.test(strippedNonDigits)) {
    return {
      ok: false,
      issue: "ALL_DIGITS",
      message: "Please write your question in words, not numbers.",
    };
  }

  // 2. Too many digits mixed in (> 40% of non-space chars)
  const nonSpace = text.replace(/\s/g, "");
  if (nonSpace.length > 0) {
    const digitCount = (nonSpace.match(/\d/g) ?? []).length;
    if (digitCount / nonSpace.length > 0.4) {
      return {
        ok: false,
        issue: "DIGIT_HEAVY",
        message: "Your question contains too many numbers.",
      };
    }
  }

  // 3. Long consonant runs without vowels — Latin script only.
  //    Arabic/Malayalam/Kannada are excluded by the character class.
  const latinRuns = text.match(/[a-zA-Z]{4,}/g) ?? [];
  for (const run of latinRuns) {
    if (run.length >= MAX_CONSONANT_RUN && !VOWELS.test(run)) {
      return {
        ok: false,
        issue: "CONSONANT_RUN",
        message:
          "This doesn't look like real text. Please check your question.",
      };
    }
  }

  // 4. Punctuation-heavy: > 60% of the string is non-letter, non-digit,
  //    non-space. Uses ANY_ALNUM so Arabic/Malayalam/Kannada letters
  //    count as letters, not punctuation.
  const punctuationCount = (text.match(
    new RegExp(`[^\\w\\s\\u00C0-\\uFFFF]`, "g"),
  ) ?? []).length;
  if (punctuationCount / text.length > 0.6) {
    return {
      ok: false,
      issue: "PUNCTUATION_HEAVY",
      message: "Your question is mostly punctuation. Please write clearly.",
    };
  }

  // 5. Same token repeated > 5 times
  const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length >= 6) {
    const counts = new Map<string, number>();
    for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
    const maxRepeat = Math.max(...counts.values());
    if (maxRepeat / tokens.length > 0.6) {
      return {
        ok: false,
        issue: "REPEATED_TOKEN",
        message: "Please ask a real question instead of repeating a word.",
      };
    }
  }

  // 6. Low character variety — LAST heuristic, catch-all for gibberish.
  //    Only counts letters/digits so punctuation-only strings don't
  //    trigger this instead of PUNCTUATION_HEAVY above.
  if (text.length >= MIN_VARIETY_THRESHOLD) {
    const alnum = text.replace(/[^\w\u00C0-\uFFFF]/g, "").toLowerCase();
    if (alnum.length > 0) {
      const distinct = new Set(alnum).size;
      if (distinct < MIN_DISTINCT_CHARS) {
        return {
          ok: false,
          issue: "LOW_VARIETY",
          message:
            "This looks like random characters. Please write a real question.",
        };
      }
    }
  }

  // 7. Sanity: at least one letter somewhere (any script)
  if (!ANY_LETTER.test(text)) {
    return {
      ok: false,
      issue: "ALL_DIGITS",
      message: "Please write your question in words.",
    };
  }

  return { ok: true };
};
