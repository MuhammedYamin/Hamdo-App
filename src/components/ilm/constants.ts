import { Dimensions } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export const BRAND_GREEN = "#2E7D32";
export const DEFAULT_CATEGORY_COLOR = BRAND_GREEN;

export const GRID_H_PADDING = 16;
export const GRID_GAP = 12;

// Masonry columns handle their own width — no CARD_WIDTH, no CARD_HEIGHT.
// Every card grows with its content.

export const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "ml", label: "മലയാളം" },
  { code: "kn", label: "ಕನ್ನಡ" },
] as const;

export type LanguageCode = (typeof LANGUAGE_OPTIONS)[number]["code"];

export const DROPDOWN_WIDTH = Math.min(320, SCREEN_WIDTH - 32);
