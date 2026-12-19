import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import Text from "../../../../components/TextWrapper";
import { QA_GREEN, QaAlert, type QaAlertConfig } from "../../../../components/qa";
import { useQaQuestion, useAnswerQuestion, useClaimQuestion } from "../../../../hooks/qa";
import { heartbeatQaClaim, releaseQaClaim } from "../../../../api/qa";
import { ApiError } from "../../../../types/api.types";
import { validateQuestionBody } from "../../../../utils/qaModeration";
import type { QaStackParamList } from "../../../../navigation/types";
import { getQaDraft, saveQaDraft, clearQaDraft } from "../../../../utils/storage";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaAnswerComposer">;
type Route = RouteProp<QaStackParamList, "QaAnswerComposer">;

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const MIN_BODY = 10;
const MAX_BODY = 15000;
const HEARTBEAT_INTERVAL = 150000; // 2.5 minutes (150s)

const QaAnswerComposerScreen = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { questionId } = route.params;

  const { question, isLoading, isError, refetch } = useQaQuestion(questionId);
  const answerMutation = useAnswerQuestion();
  const claimMutation = useClaimQuestion();

  const [body, setBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimNotice, setClaimNotice] = useState<string | null>(null);
  const [alert, setAlert] = useState<QaAlertConfig | null>(null);

  // Track if we hold the claim locally to manage heartbeat/release
  const hasClaimedRef = useRef(route.params.claimedByMe || false);

  // Load draft
  useEffect(() => {
    const savedDraft = getQaDraft(questionId);
    if (savedDraft) setBody(savedDraft);
  }, [questionId]);

  // Save draft (only if valid length)
  useEffect(() => {
    if (body.trim().length >= MIN_BODY) {
      saveQaDraft(questionId, body);
    } else {
      clearQaDraft(questionId);
    }
  }, [body, questionId]);

  // 1. Claim on first substantive keystroke (2s debounce)
  useEffect(() => {
    if (body.trim().length < MIN_BODY || hasClaimedRef.current || isClaiming) return;

    const timer = setTimeout(async () => {
      try {
        setIsClaiming(true);
        await claimMutation.mutateAsync(questionId);
        hasClaimedRef.current = true;
      } catch (err) {
        if (err instanceof ApiError && err.code === "QUESTION_NOT_OPEN") {
          setAlert({
            icon: "lock",
            title: "Another scholar is answering",
            body: "This question is already being answered by someone else. Please choose a different question from the queue.",
            confirmLabel: "Back to Queue",
            destructive: true,
            onConfirm: () => {
              setAlert(null);
              navigation.goBack();
            },
          });
        }
      } finally {
        setIsClaiming(false);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [body, questionId, claimMutation, navigation, isClaiming]);

  // 2. Heartbeat (only if we have the claim)
  useEffect(() => {
    if (!hasClaimedRef.current) return;

    const ping = async () => {
      try {
        await heartbeatQaClaim(questionId);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.code === "QUESTION_NOT_CLAIMED_BY_YOU") {
            setClaimNotice("Another scholar took over this claim. You can still submit, but they may beat you.");
          } else if (err.code === "ALREADY_ANSWERED") {
            setClaimNotice("Another scholar already answered this. You can no longer submit.");
          } else if (err.code === "QUESTION_NOT_OPEN") {
            setClaimNotice("This question was closed by the asker.");
          }
        }
      }
    };

    const interval = setInterval(ping, HEARTBEAT_INTERVAL);
    return () => clearInterval(interval);
  }, [questionId]); // Only depends on questionId, runs once mounted

  const trimmed = body.trim();
  const moderation = useMemo(() => validateQuestionBody(trimmed), [trimmed]);
  const meetsLength = trimmed.length >= MIN_BODY && trimmed.length <= MAX_BODY;
  const canSubmit = meetsLength && moderation.ok && !isSubmitting && !claimNotice?.includes("already answered") && !claimNotice?.includes("closed");

  const handleBack = useCallback(async () => {
    Keyboard.dismiss();

    // Release claim if we have it
    if (hasClaimedRef.current) {
      try { await releaseQaClaim(questionId); } catch (e) { /* ignore */ }
    }

    if (trimmed.length > 0) {
      setAlert({
        icon: "edit-3",
        title: "Discard answer?",
        body: "Your draft is saved locally. Your claim is released so other scholars can answer.",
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
  }, [navigation, trimmed.length, questionId]);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    Keyboard.dismiss();
    ReactNativeHapticFeedback.trigger("impactMedium");
    setIsSubmitting(true);
    try {
      await answerMutation.mutateAsync({ id: questionId, body: { body: trimmed } });
      clearQaDraft(questionId);

      setAlert({
        icon: "check-circle",
        title: "Answer published",
        body: "JazakAllah Khair. Your answer is now live.",
        confirmLabel: "OK",
        onConfirm: () => {
          setAlert(null);
          navigation.popToTop();
        },
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === "ALREADY_ANSWERED") {
        setAlert({ icon: "alert-circle", title: "Already answered", body: "Another scholar completed this. Your draft is preserved.", confirmLabel: "OK" });
      } else {
        setAlert({ icon: "alert-circle", title: "Could not submit", body: "Please try again.", confirmLabel: "OK" });
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, trimmed, questionId, answerMutation, navigation]);

  const charCountColor = trimmed.length > MAX_BODY * 0.9 ? "#DC2626" : "#9CA3AF";
  const moderationHint = !moderation.ok ? moderation.message : null;

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: "#F8FAFC", alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={QA_GREEN} /></View>;
  }

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]} locations={[0, 0.1, 0.4, 0.6]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.4 }} />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18 }}>
          <TouchableOpacity onPress={handleBack} activeOpacity={0.85} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 }}>
            <Icon name="x" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text variant="semibold" style={{ fontSize: 17, color: "#FFFFFF", letterSpacing: -0.2 }}>Answer Question</Text>
          <View style={{ width: 42 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: "hidden" }}>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 140 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ backgroundColor: "#F3F4F6", padding: 16, borderRadius: 16, marginBottom: 20 }}>
                <Text variant="semibold" style={{ fontSize: 11, color: "#6B7280", marginBottom: 6 }}>QUESTION FROM {question?.askerAlias?.toUpperCase() || "USER"}</Text>
                <Text variant="regular" numberOfLines={5} style={{ fontSize: 14, color: "#1F2937", lineHeight: 20 }}>{question?.body}</Text>
              </View>

              {claimNotice && (
                <View style={{ backgroundColor: "#FEF3C7", borderRadius: 14, padding: 12, marginBottom: 16, flexDirection: "row", gap: 8 }}>
                  <Icon name="info" size={16} color="#B45309" />
                  <Text variant="regular" style={{ flex: 1, fontSize: 12, color: "#78350F", lineHeight: 17 }}>{claimNotice}</Text>
                </View>
              )}

              <TextInput
                value={body}
                onChangeText={(t) => setBody(t.slice(0, MAX_BODY))}
                placeholder="Write your answer here. Be clear, accurate, and reference sources where possible."
                placeholderTextColor="#9CA3AF"
                multiline textAlignVertical="top" editable={!isSubmitting}
                style={{ backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: moderationHint ? "#FCA5A5" : "#EEF2EE", padding: 16, fontSize: 15, lineHeight: 22, color: "#0F172A", minHeight: 220 }}
              />

              {moderationHint && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, paddingHorizontal: 4 }}>
                  <Icon name="alert-circle" size={13} color="#DC2626" />
                  <Text variant="regular" style={{ flex: 1, fontSize: 12, color: "#DC2626" }}>{moderationHint}</Text>
                </View>
              )}

              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 }}>
                <Text variant="regular" style={{ fontSize: 11, color: "#9CA3AF" }}>Minimum {MIN_BODY} characters</Text>
                <Text variant="regular" style={{ fontSize: 11, color: charCountColor }}>{trimmed.length} / {MAX_BODY}</Text>
              </View>
            </ScrollView>

            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: Platform.OS === "ios" ? 24 : 20, backgroundColor: "#F8FAFC", borderTopWidth: 1, borderTopColor: "#EEF2EE" }}>
              <TouchableOpacity onPress={handleSubmit} disabled={!canSubmit} activeOpacity={0.9} style={{ backgroundColor: canSubmit ? QA_GREEN : "#CBD5E1", borderRadius: 999, height: 52, alignItems: "center", justifyContent: "center" }}>
                {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text variant="semibold" style={{ color: "#FFFFFF", fontSize: 15 }}>Publish Answer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <QaAlert config={alert} onClose={() => setAlert(null)} />
    </View>
  );
};

export default QaAnswerComposerScreen;
