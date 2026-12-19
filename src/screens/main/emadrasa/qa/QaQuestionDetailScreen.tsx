import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  ScrollView,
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
import {
  QA_GREEN,
  QaAlert,
  QaAliasChip,
  QaReportDialog,
  QaStatusChip,
  type QaAlertConfig,
} from "../../../../components/qa";
import { QaTypingIndicator } from "../../../../components/qa";
import {
  useCloseQuestion,
  useDeleteQuestion,
  useQaQuestion,
  useReportContent,
  useClaimQuestion,
} from "../../../../hooks/qa";
import { useAuth } from "../../../../hooks/useAuth";
import { ApiError } from "../../../../types/api.types";
import { formatDateDMY } from "../../../../utils/formatRelativeTime";
import type { QaStackParamList } from "../../../../navigation/types";
import type { QaReportReason } from "../../../../types/qa.types";


type Nav = NativeStackNavigationProp<QaStackParamList, "QaQuestionDetail">;
type Route = RouteProp<QaStackParamList, "QaQuestionDetail">;

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const QaQuestionDetailScreen = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { id, claimedByMe } = route.params; // <-- Read the flag here
  const { user } = useAuth();
  const isApprovedScholar = user?.role === "SCHOLAR" && user?.scholarStatus === "APPROVED";

  const { question, isLoading, isError, error, refetch } = useQaQuestion(id);
  const closeMutation = useCloseQuestion();
  const deleteMutation = useDeleteQuestion();
  const reportMutation = useReportContent();
  const claimMutation = useClaimQuestion();

  const [reportVisible, setReportVisible] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [alert, setAlert] = useState<QaAlertConfig | null>(null);

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    ReactNativeHapticFeedback.trigger("impactLight");
    navigation.goBack();
  }, [navigation]);

  const handleAnswerPress = useCallback(async () => {
    if (!question) return;
    // 1. Instant UI check (prevents opening composer if we already know it's claimed)
    if (question.status === "CLAIMED" && !claimedByMe) {
      setAlert({
        icon: "lock",
        title: "Another scholar is answering",
        body: "This question is currently being answered by someone else. Please choose a different question.",
        confirmLabel: "OK",
        destructive: true,
      });
      return;
    }
    // 2. Navigate to composer
    navigation.navigate("QaAnswerComposer", {
      questionId: question.id,
      claimedByMe: claimedByMe || false
    });
  }, [question, claimedByMe, navigation]);

  const handleClose = useCallback(() => {
    if (!question) return;
    setAlert({
      icon: "lock",
      title: "Close this question?",
      body: "You won't receive new answers. This cannot be undone.",
      confirmLabel: "Close",
      cancelLabel: "Cancel",
      destructive: true,
      onConfirm: async () => {
        setAlert((prev) => (prev ? { ...prev, busy: true } : null));
        setIsBusy(true);
        try {
          await closeMutation.mutateAsync({ id: question.id });
          setAlert(null);
        } catch (err) {
          setAlert({ icon: "alert-circle", title: "Could not close", body: "Please try again.", confirmLabel: "OK" });
        } finally {
          setIsBusy(false);
        }
      },
    });
  }, [question, closeMutation, alert]);

  const handleDelete = useCallback(() => {
    if (!question) return;
    setAlert({
      icon: "trash-2",
      title: "Delete this question?",
      body: "This will permanently remove it. You can only delete questions that haven't been answered.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      destructive: true,
      onConfirm: async () => {
        setAlert((prev) => (prev ? { ...prev, busy: true } : null));
        setIsBusy(true);
        try {
          await deleteMutation.mutateAsync({ id: question.id });
          setAlert(null);
          navigation.goBack();
        } catch (err) {
          setAlert({ icon: "alert-circle", title: "Could not delete", body: "Please try again.", confirmLabel: "OK" });
        } finally {
          setIsBusy(false);
        }
      },
    });
  }, [question, deleteMutation, navigation, alert]);

  const handleReportSubmit = useCallback(async (reason: QaReportReason, notes: string | undefined) => {
    if (!question) return;
    try {
      await reportMutation.mutateAsync({ targetType: "PUBLIC_QUESTION", targetId: question.id, reason, notes });
      setReportVisible(false);
      setAlert({ icon: "check-circle", title: "Thank you", body: "Your report has been submitted for review.", confirmLabel: "OK" });
    } catch (err) {
      setReportVisible(false);
      setAlert({ icon: "alert-circle", title: "Could not report", body: "Please try again.", confirmLabel: "OK" });
    }
  }, [question, reportMutation]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#F8FAFC", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={QA_GREEN} />
      </View>
    );
  }

  if (isError || !question) {
    const notFound = error instanceof ApiError && error.code === "QUESTION_NOT_FOUND";
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
        <View style={{ flexDirection: "row", paddingHorizontal: 20, paddingTop: 8 }}>
          <TouchableOpacity onPress={handleBack} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EEF2EE" }}>
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "#F3F4F6", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
            <Icon name="alert-circle" size={28} color="#9CA3AF" />
          </View>
          <Text variant="semibold" style={{ fontSize: 16, color: "#0F172A", marginBottom: 6, textAlign: "center" }}>
            {notFound ? "Question not found" : "Couldn't load"}
          </Text>
          <Text variant="regular" style={{ fontSize: 13, color: "#6B7280", textAlign: "center", lineHeight: 19, marginBottom: 20 }}>
            {notFound ? "It may have been removed, or it's still unanswered and only visible to the asker." : "Check your connection and try again."}
          </Text>
          {!notFound && (
            <TouchableOpacity onPress={() => refetch()} style={{ backgroundColor: QA_GREEN, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 999 }}>
              <Text variant="semibold" style={{ color: "#FFFFFF", fontSize: 13 }}>Try again</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const isOwn = question.isOwnQuestion;
  const answeredTs = question.answeredAt ? new Date(question.answeredAt).getTime() : null;
  const createdTs = new Date(question.createdAt).getTime();
  const canClose = isOwn && !question.answer;
  const canDelete = isOwn && !question.answer;
  const canReport = !isOwn;

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]} locations={[0, 0.1, 0.4, 0.6]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.35 }} />

      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18 }}>
          <TouchableOpacity onPress={handleBack} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 }}>
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text variant="semibold" style={{ fontSize: 16, color: "#FFFFFF", letterSpacing: -0.2 }}>Question</Text>
          {canReport ? (
            <TouchableOpacity onPress={() => setReportVisible(true)} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 }}>
              <Icon name="flag" size={18} color="#0F172A" />
            </TouchableOpacity>
          ) : <View style={{ width: 42 }} />}
        </View>

        <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: "hidden" }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

            {/* Question Card */}
            <View style={{ backgroundColor: "#FFFFFF", borderRadius: 24, padding: 20, borderWidth: 1, borderColor: "#F1F5F9", shadowColor: "#047857", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2, marginBottom: 20 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <QaAliasChip alias={question.askerAlias} isOwn={isOwn} />
                <QaStatusChip status={question.status} />
              </View>
              <Text variant="semibold" style={{ fontSize: 18, color: "#0F172A", lineHeight: 26, includeFontPadding: false }}>{question.body}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16 }}>
                <Icon name="calendar" size={12} color="#94A3B8" />
                <Text variant="regular" style={{ fontSize: 11.5, color: "#94A3B8" }}>Asked on {formatDateDMY(createdTs)}</Text>
              </View>
            </View>

            {/* Answer Section */}
            {question.answer ? (
              <View style={{ marginBottom: 20 }}>
                <Text variant="semibold" style={{ fontSize: 12, color: "#64748B", letterSpacing: 1, textTransform: "uppercase", marginBottom: 12, marginLeft: 4 }}>Scholar's Answer</Text>
                <View style={{ backgroundColor: "#FFFFFF", borderRadius: 24, padding: 20, borderWidth: 1, borderColor: "#ECFDF5", borderLeftWidth: 4, borderLeftColor: "#047857", shadowColor: "#047857", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#ECFDF5", alignItems: "center", justifyContent: "center" }}>
                      <Icon name="award" size={18} color="#047857" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="semibold" style={{ fontSize: 15, color: "#0F172A" }}>{question.answer.scholar.name}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                        {question.answer.scholar.isVerified && <Icon name="check-circle" size={12} color="#047857" />}
                        <Text variant="regular" style={{ fontSize: 12, color: "#64748B" }}>Verified Scholar</Text>
                      </View>
                    </View>
                  </View>
                  <Text variant="regular" style={{ fontSize: 15, color: "#1E293B", lineHeight: 24, includeFontPadding: false }}>{question.answer.body}</Text>
                  {answeredTs && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16 }}>
                      <Icon name="calendar" size={12} color="#94A3B8" />
                      <Text variant="regular" style={{ fontSize: 11.5, color: "#94A3B8" }}>Answered on {formatDateDMY(answeredTs)}</Text>
                    </View>
                  )}
                </View>
              </View>
              // Find the no-answer block in QaQuestionDetailScreen.tsx:
              ) : (
                <View style={{ backgroundColor: isApprovedScholar ? (claimedByMe ? "#ECFDF5" : "#EFF6FF") : question.status === "CLOSED" ? "#F3F4F6" : "#FEF3C7", borderRadius: 20, padding: 18, flexDirection: "row", gap: 10, marginBottom: 20 }}>
                  <Icon
                    name={isApprovedScholar ? (claimedByMe ? "edit" : "edit-3") : question.status === "CLOSED" ? "lock" : "clock"}
                    size={16}
                    color={isApprovedScholar ? (claimedByMe ? "#047857" : "#1D4ED8") : question.status === "CLOSED" ? "#6B7280" : "#B45309"}
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="regular" style={{ fontSize: 13, color: isApprovedScholar ? (claimedByMe ? "#047857" : "#1E3A8A") : question.status === "CLOSED" ? "#4B5563" : "#78350F", lineHeight: 19, includeFontPadding: false }}>
                      {isApprovedScholar
                        ? claimedByMe
                          ? "You are currently drafting an answer to this question. Your text is saved."
                          : question.status === "CLAIMED"
                          ? "Another scholar is currently drafting an answer."
                          : "This question is waiting for an answer. Tap below to claim it."
                        : question.status === "CLOSED"
                        ? "This question was closed. No further answers will be accepted."
                        : question.status === "CLAIMED"
                        ? "A scholar is answering this now..."
                        : "A scholar will answer this soon, insha'Allah."}
                    </Text>

                    {/* If asker sees CLAIMED, show how long ago it started */}
                    {!isApprovedScholar && question.status === "CLAIMED" && question.claimedAt && (
                      <Text variant="regular" style={{ fontSize: 11, color: "#B45309", marginTop: 4, opacity: 0.8 }}>
                        Started {Math.max(1, Math.floor((Date.now() - new Date(question.claimedAt).getTime()) / 60000))} mins ago
                      </Text>
                    )}
                  </View>
                </View>
              )}

            {/* User Actions (Close/Delete) */}
            {canClose || canDelete ? (
              <View style={{ gap: 10, marginTop: 8 }}>
                {canClose && (
                  <TouchableOpacity onPress={handleClose} disabled={isBusy} style={{ backgroundColor: "#FFFFFF", borderRadius: 999, height: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#E5E7EB" }}>
                    <Text variant="semibold" style={{ color: "#374151", fontSize: 14 }}>Close question</Text>
                  </TouchableOpacity>
                )}
                {canDelete && (
                  <TouchableOpacity onPress={handleDelete} disabled={isBusy} style={{ backgroundColor: "#FEF2F2", borderRadius: 999, height: 48, alignItems: "center", justifyContent: "center" }}>
                    <Text variant="semibold" style={{ color: "#DC2626", fontSize: 14 }}>Delete question</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* Sticky Footer for Answer Button */}
      {isApprovedScholar && !question.answer && (
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: "#F8FAFC" }}>
          <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderTopWidth: 1, borderTopColor: "#EEF2EE" }}>
            <TouchableOpacity onPress={handleAnswerPress} disabled={isBusy} activeOpacity={0.85} style={{ backgroundColor: QA_GREEN, borderRadius: 999, height: 52, alignItems: "center", justifyContent: "center", shadowColor: QA_GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 }}>
              {isBusy ? <ActivityIndicator color="#FFFFFF" /> : (
                <Text variant="semibold" style={{ color: "#FFFFFF", fontSize: 15 }}>
                  {claimedByMe ? "Resume Draft" : "Answer this question"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      )}

      <QaReportDialog visible={reportVisible} targetLabel="this question" isSubmitting={reportMutation.isPending} onClose={() => setReportVisible(false)} onSubmit={handleReportSubmit} />
      <QaAlert config={alert} onClose={() => setAlert(null)} />
    </View>
  );
};

export default QaQuestionDetailScreen;
