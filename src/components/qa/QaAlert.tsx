import React, { useEffect } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import Feather from "react-native-vector-icons/Feather";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Text from "../TextWrapper";

export type QaAlertConfig = {
  icon?: string;
  iconColor?: string;
  iconBg?: string;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** When true, shows a spinner on the confirm button and disables both. */
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
};

interface Props {
  config: QaAlertConfig | null;
  onClose: () => void;
}

/**
 * iOS-style alert modal. iOS-alert card with a fade backdrop and a
 * spring-animated card. Renders nothing when config is null.
 *
 * Usage:
 *   const [alert, setAlert] = useState<QaAlertConfig | null>(null);
 *   <QaAlert config={alert} onClose={() => setAlert(null)} />
 *
 * Replaces every Alert.alert() call — the config shape mirrors what
 * Alert.alert takes but with the option to fully theme it.
 */
export const QaAlert = ({ config, onClose }: Props) => {
  const visible = config !== null;

  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 160 });
      scale.value = withSpring(1, { damping: 14, stiffness: 180, mass: 0.9 });
    } else {
      opacity.value = 0;
      scale.value = 0.85;
    }
  }, [visible, opacity, scale]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!config) return null;

  const {
    icon = "info",
    iconColor = "#047857",
    iconBg = "#ECFDF5",
    title,
    body,
    confirmLabel = "OK",
    cancelLabel,
    destructive = false,
    busy = false,
    onConfirm,
    onCancel,
  } = config;

  const accent = destructive ? "#DC2626" : "#047857";
  const accentBg = destructive ? "#FEF2F2" : "#ECFDF5";

  const handleConfirm = () => {
    if (busy) return;
    if (onConfirm) onConfirm();
    else onClose();
  };


  const handleCancel = () => {
    if (busy) return;
    if (onCancel) onCancel();
    else onClose();
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      hardwareAccelerated
      onRequestClose={busy ? () => {} : onClose}
    >
      <Animated.View
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)" }}
      >
        <Pressable
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 40,
          }}
          onPress={busy ? undefined : onClose}
        >
          <Animated.View style={[cardStyle, { width: "100%", maxWidth: 320 }]}>
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 24,
                paddingTop: 24,
                paddingHorizontal: 20,
                overflow: "hidden",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.15,
                shadowRadius: 24,
                elevation: 10,
              }}
            >
              <View
                style={{
                  alignSelf: "center",
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: destructive ? accentBg : iconBg,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 14,
                }}
              >
                <Feather
                  name={icon as never}
                  size={22}
                  color={destructive ? accent : iconColor}
                />
              </View>

              <Text
                variant="semibold"
                style={{
                  fontSize: 17,
                  color: "#111827",
                  textAlign: "center",
                  letterSpacing: -0.2,
                  marginBottom: body ? 6 : 22,
                  includeFontPadding: false,
                }}
              >
                {title}
              </Text>

              {body ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 13,
                    color: "#6B7280",
                    lineHeight: 18,
                    textAlign: "center",
                    marginBottom: 22,
                    includeFontPadding: false,
                  }}
                >
                  {body}
                </Text>
              ) : null}

              <View
                style={{
                  flexDirection: "row",
                  height: 52,
                  marginHorizontal: -20,
                  borderTopWidth: 1,
                  borderTopColor: "#F3F4F6",
                }}
              >
                {cancelLabel ? (
                  <>
                    <TouchableOpacity
                      onPress={handleCancel}
                      disabled={busy}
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
                        {cancelLabel}
                      </Text>
                    </TouchableOpacity>
                    <View style={{ width: 1, backgroundColor: "#F3F4F6" }} />
                  </>
                ) : null}

                <TouchableOpacity
                  onPress={handleConfirm}
                  disabled={busy}
                  activeOpacity={0.6}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {busy ? (
                    <ActivityIndicator color={accent} />
                  ) : (
                    <Text
                      variant="semibold"
                      style={{
                        color: accent,
                        fontSize: 15,
                        includeFontPadding: false,
                      }}
                    >
                      {confirmLabel}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};
