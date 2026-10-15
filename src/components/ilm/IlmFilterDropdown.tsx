import React, { useCallback } from "react";
import { Modal, Pressable, TouchableOpacity, View } from "react-native";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { IlmCategory } from "../../types/ilm.types";
import {
  BRAND_GREEN,
  DEFAULT_CATEGORY_COLOR,
  LANGUAGE_OPTIONS,
  type LanguageCode,
} from "./constants";

// ─────────────────────────────────────────────
// Border-only chip. No fill, no icon.
// Active state = border + text in the tint color.
// ─────────────────────────────────────────────
interface ChipProps {
  label: string;
  active: boolean;
  tint: string;
  onPress: () => void;
}

const Chip = ({ label, active, tint, onPress }: ChipProps) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.85}
    style={{
      borderRadius: 999,
      paddingHorizontal: 13,
      paddingVertical: 7,
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: active ? tint : "#E5E7EB",
    }}
  >
    <Text
      style={{
        fontSize: 12.5,
        fontWeight: "600",
        color: active ? tint : "#6B7280",
        includeFontPadding: false,
        lineHeight: 16,
      }}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

interface Props {
  visible: boolean;
  onClose: () => void;
  anchor: { top: number; right: number };
  dropdownWidth: number;
  categories: IlmCategory[];
  selectedCategory: string | null;
  selectedLanguages: string[];
  onApply: (category: string | null, languages: string[]) => void;
}

export const IlmFilterDropdown = ({
  visible,
  onClose,
  anchor,
  dropdownWidth,
  categories,
  selectedCategory,
  selectedLanguages,
  onApply,
}: Props) => {
  const selectCategory = useCallback(
    (slug: string | null) => {
      ReactNativeHapticFeedback.trigger("impactLight");
      onApply(slug, selectedLanguages);
    },
    [onApply, selectedLanguages],
  );

  const toggleLanguage = useCallback(
    (code: LanguageCode) => {
      ReactNativeHapticFeedback.trigger("impactLight");
      const next = selectedLanguages.includes(code)
        ? selectedLanguages.filter((c) => c !== code)
        : [...selectedLanguages, code];
      onApply(selectedCategory, next);
    },
    [onApply, selectedCategory, selectedLanguages],
  );

  const handleReset = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactMedium");
    onApply(null, []);
  }, [onApply]);

  const hasAny =
    selectedCategory !== null || selectedLanguages.length > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={{ flex: 1 }} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: anchor.top,
            right: anchor.right,
            width: dropdownWidth,
          }}
        >
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              padding: 16,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.16,
              shadowRadius: 20,
              elevation: 12,
              borderWidth: 1,
              borderColor: "#EEF2EE",
            }}
          >
            {/* ── Header ── */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 14,
              }}
            >
              <Text
                variant="semibold"
                style={{
                  fontSize: 14,
                  color: "#0F172A",
                  includeFontPadding: false,
                  lineHeight: 18,
                }}
              >
                Filter
              </Text>

              {hasAny ? (
                <TouchableOpacity
                  onPress={handleReset}
                  activeOpacity={0.7}
                  style={{
                    borderRadius: 999,
                    height: 26,
                    paddingHorizontal: 10,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "600",
                      color: "#6B7280",
                      includeFontPadding: false,
                      lineHeight: 14,
                    }}
                  >
                    Clear
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* ── Category ── */}
            <Text
              variant="semibold"
              style={{
                fontSize: 10,
                color: "#9CA3AF",
                letterSpacing: 0.8,
                includeFontPadding: false,
                lineHeight: 13,
                marginBottom: 8,
              }}
            >
              CATEGORY
            </Text>

            <View
              style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
            >
              <Chip
                label="All"
                active={selectedCategory === null}
                tint={BRAND_GREEN}
                onPress={() => selectCategory(null)}
              />
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  active={selectedCategory === cat.slug}
                  tint={cat.color ?? DEFAULT_CATEGORY_COLOR}
                  onPress={() => selectCategory(cat.slug)}
                />
              ))}
            </View>

            {/* ── Language ── */}
            <Text
              variant="semibold"
              style={{
                fontSize: 10,
                color: "#9CA3AF",
                letterSpacing: 0.8,
                includeFontPadding: false,
                lineHeight: 13,
                marginTop: 16,
                marginBottom: 8,
              }}
            >
              LANGUAGE
            </Text>

            <View
              style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <Chip
                  key={lang.code}
                  label={lang.label}
                  active={selectedLanguages.includes(lang.code)}
                  tint={BRAND_GREEN}
                  onPress={() => toggleLanguage(lang.code)}
                />
              ))}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
