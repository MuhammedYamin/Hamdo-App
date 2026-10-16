import React, { useCallback, useMemo, useState, useEffect } from "react";
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Keyboard,
  View,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import Text from "../../../../components/TextWrapper";
import { QA_GREEN, QaAlert, type QaAlertConfig } from "../../../../components/qa";
import { useAskQuestion } from "../../../../hooks/qa";
import { useAuth } from "../../../../hooks/useAuth";
import { ApiError } from "../../../../types/api.types";
import { validateQuestionBody } from "../../../../utils/qaModeration";
import type { QaStackParamList } from "../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaAsk">;

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const MIN_BODY = 10;
const MAX_BODY = 15000;

const QaAskScreen = () => {
  const navigation = useNavigation<Nav>();
  const { isEmailVerified } = useAuth();

  const [body, setBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState<QaAlertConfig | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardHeight(0),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const askMutation = useAskQuestion();

  const trimmed = body.trim();
  const moderation = useMemo(() => validateQuestionBody(trimmed), [trimmed]);
  const meetsLength = trimmed.length >= MIN_BODY && trimmed.length <= MAX_BODY;
  const canSubmit =
    meetsLength && moderation.ok && !isSubmitting;

  const handleBack = useCallback(() => {
    if (trimmed.length > 0) {
      setAlert({
        icon: "edit-3",
        title: "Discard draft?",
        body: "Your question will not be saved.",
        confirmLabel: "Discard",
        cancelLabel: "Keep writing",
        destructive: true,
        onConfirm: () => {
          setAlert(null);
          navigation.goBack();
        },
      });
      return;
    }
    ReactNativeHapticFeedback.trigger("impactLight");
    navigation.goBack();
  }, [navigation, trimmed.length]);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    ReactNativeHapticFeedback.trigger("impactMedium");
    setIsSubmitting(true);
    try {
      const created = await askMutation.mutateAsync({ body: trimmed });
      navigation.replace("QaQuestionDetail", { id: created.id });
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case "EMAIL_NOT_VERIFIED":
            setAlert({
              icon: "mail",
              title: "Verify your email",
              body: "You need to verify your email before asking a question.",
              confirmLabel: "Verify now",
              cancelLabel: "Later",
              onConfirm: () => {
                setAlert(null);
                navigation.getParent()?.navigate("Profile" as never);
              },
            });
            break;
          case "RATE_LIMITED":
            setAlert({
              icon: "clock",
              title: "Slow down",
              body: "You can ask up to 5 questions per day. Please try again tomorrow.",
              confirmLabel: "Got it",
            });
            break;
          case "VALIDATION_ERROR":
          case "INVALID_INPUT":
            setAlert({
              icon: "alert-circle",
              title: "Could not post",
              body: "Your question doesn't meet the requirements. Please try again.",
              confirmLabel: "OK",
            });
            break;
          default:
            setAlert({
              icon: "alert-circle",
              title: "Could not post",
              body: err.message || "Please try again in a moment.",
              confirmLabel: "OK",
            });
        }
      } else {
        setAlert({
          icon: "alert-circle",
          title: "Could not post",
          body: "Please try again in a moment.",
          confirmLabel: "OK",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, trimmed, askMutation, navigation]);

  const charCountColor =
    trimmed.length > MAX_BODY * 0.9 ? "#DC2626" : "#9CA3AF";

  // Hint under the field — only shown when the input fails moderation.
  const moderationHint = !moderation.ok ? moderation.message : null;

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]}
        locations={[0, 0.1, 0.4, 0.6]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: SCREEN_HEIGHT * 0.4,
        }}
      />

      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 18,
          }}
        >
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.85}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 6,
            }}
          >
            <Icon name="x" size={20} color="#0F172A" />
          </TouchableOpacity>

          <Text
            variant="semibold"
            style={{
              fontSize: 17,
              color: "#FFFFFF",
              letterSpacing: -0.2,
              includeFontPadding: false,
            }}
          >
            Ask a Question
          </Text>

          <View style={{ width: 42 }} />
        </View>

        <View
          style={{ flex: 1 }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#F8FAFC",
              borderTopLeftRadius: 40,
              borderTopRightRadius: 40,
              overflow: "hidden",
              paddingBottom: keyboardHeight,
            }}
          >
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 24,
                paddingBottom: 140,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View
                style={{
                  backgroundColor: "#FEF2F2",
                  borderRadius: 14,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  marginBottom: 20,
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <Icon
                  name="alert-triangle"
                  size={14}
                  color="#B91C1C"
                  style={{ marginTop: 1 }}
                />
                <Text
                  variant="regular"
                  style={{
                    flex: 1,
                    fontSize: 11.5,
                    color: "#7F1D1D",
                    lineHeight: 16,
                    includeFontPadding: false,
                  }}
                >
                  Posted anonymously as a random alias. Abusive, hateful, or harmful
                  language is not allowed and may result in a ban.
                </Text>
              </View>

              {!isEmailVerified ? (
                <View
                  style={{
                    backgroundColor: "#FEF3C7",
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 20,
                    flexDirection: "row",
                    gap: 10,
                  }}
                >
                  <Icon name="alert-circle" size={16} color="#B45309" />
                  <Text
                    variant="regular"
                    style={{
                      flex: 1,
                      fontSize: 12,
                      color: "#78350F",
                      lineHeight: 17,
                      includeFontPadding: false,
                    }}
                  >
                    Verify your email to post. You can draft your question
                    now and submit after verification.
                  </Text>
                </View>
              ) : null}

              <TextInput
                value={body}
                onChangeText={(t) => setBody(t.slice(0, MAX_BODY))}
                placeholder="Write your question here in any language you prefer. Include context so scholars can give you a useful answer."
                placeholderTextColor="#9CA3AF"
                multiline
                textAlignVertical="top"
                editable={!isSubmitting}
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: moderationHint ? "#FCA5A5" : "#EEF2EE",
                  padding: 16,
                  fontSize: 15,
                  lineHeight: 22,
                  color: "#0F172A",
                  minHeight: 220,
                }}
              />

              {moderationHint ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 8,
                    paddingHorizontal: 4,
                  }}
                >
                  <Icon name="alert-circle" size={13} color="#DC2626" />
                  <Text
                    variant="regular"
                    style={{
                      flex: 1,
                      fontSize: 12,
                      color: "#DC2626",
                      includeFontPadding: false,
                    }}
                  >
                    {moderationHint}
                  </Text>
                </View>
              ) : null}

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: 10,
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: "#9CA3AF",
                    includeFontPadding: false,
                  }}
                >
                  Minimum {MIN_BODY} characters
                </Text>
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: charCountColor,
                    includeFontPadding: false,
                  }}
                >
                  {trimmed.length} / {MAX_BODY}
                </Text>
              </View>
            </ScrollView>

            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: Platform.OS === "ios" ? 24 : 20,
                backgroundColor: "#F8FAFC",
                borderTopWidth: 1,
                borderTopColor: "#EEF2EE",
              }}
            >
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!canSubmit}
                activeOpacity={0.9}
                style={{
                  backgroundColor: canSubmit ? QA_GREEN : "#CBD5E1",
                  borderRadius: 999,
                  height: 52,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text
                    variant="semibold"
                    style={{
                      color: "#FFFFFF",
                      fontSize: 15,
                      includeFontPadding: false,
                      lineHeight: 19,
                    }}
                  >
                    Post question
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <QaAlert config={alert} onClose={() => setAlert(null)} />
    </View>
  );
};

export default QaAskScreen;
