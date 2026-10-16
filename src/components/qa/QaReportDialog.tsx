import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Icon from "react-native-vector-icons/Feather";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Text from "../TextWrapper";
import type { QaReportReason } from "../../types/qa.types";

const REASON_OPTIONS: { value: QaReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam" },
  { value: "ABUSE", label: "Abuse" },
  { value: "OFF_TOPIC", label: "Off topic" },
  { value: "PII", label: "Personal info" },
  { value: "OTHER", label: "Other" },
];

const NOTES_MAX = 2000;

interface Props {
  visible: boolean;
  targetLabel?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: QaReportReason, notes: string | undefined) => void;
}

/**
 * Report-content dialog. iOS-alert style. Two inputs:
 *   - a required reason chip (SPAM / ABUSE / OFF_TOPIC / PII / OTHER)
 *   - an optional notes textarea (max 2000 chars, trimmed; blank is
 *     omitted from the request body entirely)
 *
 * Submission and error handling live in the parent screen — this
 * component is a pure form.
 */
export const QaReportDialog = ({
  visible,
  targetLabel = "this content",
  isSubmitting,
  onClose,
  onSubmit,
}: Props) => {
  const [reason, setReason] = useState<QaReportReason | null>(null);
  const [notes, setNotes] = useState("");

  // Reset on close so the next open starts fresh
  useEffect(() => {
    if (!visible) {
      setReason(null);
      setNotes("");
    }
  }, [visible]);

  const backdrop = useSharedValue(0);
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdrop.value = withTiming(1, { duration: 180 });
      opacity.value = withTiming(1, { duration: 160 });
      scale.value = withSpring(1, { damping: 14, stiffness: 180, mass: 0.9 });
    } else {
      backdrop.value = 0;
      opacity.value = 0;
      scale.value = 0.85;
    }
  }, [visible, backdrop, opacity, scale]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const canSubmit = reason !== null && !isSubmitting;

  const handleSubmit = useCallback(() => {
    if (!reason) return;
    const trimmed = notes.trim();
    onSubmit(reason, trimmed.length > 0 ? trimmed : undefined);
  }, [reason, notes, onSubmit]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      hardwareAccelerated
      onRequestClose={isSubmitting ? () => {} : onClose}
    >
      <View style={[{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)" }]}>
        <Pressable
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 28,
          }}
          onPress={isSubmitting ? undefined : onClose}
        >
          <Animated.View style={[cardStyle, { width: "100%", maxWidth: 340 }]}>
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 24,
                paddingTop: 22,
                paddingHorizontal: 20,
                overflow: "hidden",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.15,
                shadowRadius: 24,
                elevation: 10,
              }}
            >
              {/* Icon */}
              <View
                style={{
                  alignSelf: "center",
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: "#FEF2F2",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                <Icon name="flag" size={20} color="#DC2626" />
              </View>

              {/* Title */}
              <Text
                variant="semibold"
                style={{
                  fontSize: 17,
                  color: "#111827",
                  textAlign: "center",
                  letterSpacing: -0.2,
                  marginBottom: 6,
                  includeFontPadding: false,
                }}
              >
                Report {targetLabel}?
              </Text>

              <Text
                variant="regular"
                style={{
                  fontSize: 12.5,
                  color: "#6B7280",
                  textAlign: "center",
                  lineHeight: 17,
                  marginBottom: 18,
                  includeFontPadding: false,
                }}
              >
                Our team reviews every report. Abusive reports may affect your
                account.
              </Text>

              {/* Reason chips */}
              <Text
                variant="semibold"
                style={{
                  fontSize: 10.5,
                  color: "#6B7280",
                  letterSpacing: 0.6,
                  includeFontPadding: false,
                  lineHeight: 14,
                  marginBottom: 8,
                }}
              >
                WHY ARE YOU REPORTING?
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                {REASON_OPTIONS.map((opt) => {
                  const active = reason === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      activeOpacity={0.85}
                      onPress={() => setReason(opt.value)}
                      style={{
                        borderRadius: 999,
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderWidth: 1.5,
                        borderColor: active ? "#DC2626" : "#E5E7EB",
                        backgroundColor: "transparent",
                      }}
                    >
                      <Text
                        variant="semibold"
                        style={{
                          fontSize: 12,
                          color: active ? "#DC2626" : "#6B7280",
                          includeFontPadding: false,
                          lineHeight: 15,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Optional notes */}
              <TextInput
                value={notes}
                onChangeText={(t) => setNotes(t.slice(0, NOTES_MAX))}
                placeholder="Add more context (optional)"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                maxLength={NOTES_MAX}
                textAlignVertical="top"
                editable={!isSubmitting}
                style={{
                  backgroundColor: "#F9FAFB",
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: "#EEF2EE",
                  padding: 12,
                  fontSize: 13,
                  color: "#111827",
                  minHeight: 72,
                  marginBottom: 18,
                }}
              />

              {/* Actions — iOS-alert style two-button row */}
              <View
                style={{
                  flexDirection: "row",
                  height: 52,
                  marginHorizontal: -20,
                  borderTopWidth: 1,
                  borderTopColor: "#F3F4F6",
                }}
              >
                <TouchableOpacity
                  onPress={isSubmitting ? undefined : onClose}
                  disabled={isSubmitting}
                  activeOpacity={0.6}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    variant="regular"
                    style={{
                      color: "#6B7280",
                      fontSize: 15,
                      includeFontPadding: false,
                    }}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <View style={{ width: 1, backgroundColor: "#F3F4F6" }} />

                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={!canSubmit}
                  activeOpacity={0.6}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#DC2626" />
                  ) : (
                    <Text
                      variant="semibold"
                      style={{
                        color: canSubmit ? "#DC2626" : "#D1D5DB",
                        fontSize: 15,
                        includeFontPadding: false,
                      }}
                    >
                      Report
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </View>
    </Modal>
  );
};
