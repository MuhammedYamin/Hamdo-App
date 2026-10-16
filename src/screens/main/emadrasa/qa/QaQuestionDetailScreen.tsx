import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from "@react-navigation/native";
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
import {
  useCloseQuestion,
  useDeleteQuestion,
  useQaQuestion,
  useReportContent,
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
  const { id } = route.params;
  const { user } = useAuth();

  const { question, isLoading, isError, error, refetch } = useQaQuestion(id);
  const closeMutation = useCloseQuestion();
  const deleteMutation = useDeleteQuestion();
  const reportMutation = useReportContent();

  const [reportVisible, setReportVisible] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [alert, setAlert] = useState<QaAlertConfig | null>(null);

  const handleBack = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight");
    navigation.goBack();
  }, [navigation]);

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
        setAlert({
          icon: "lock",
          title: "Close this question?",
          body: "You won't receive new answers. This cannot be undone.",
          confirmLabel: "Close",
          cancelLabel: "Cancel",
          destructive: true,
          busy: true,
        });
        setIsBusy(true);
        try {
          await closeMutation.mutateAsync({ id: question.id });
          setAlert(null);
        } catch (err) {
          setAlert({
            icon: "alert-circle",
            title: "Could not close",
            body:
              err instanceof ApiError ? err.message : "Please try again.",
            confirmLabel: "OK",
          });
        } finally {
          setIsBusy(false);
        }
      },
    });
  }, [question, closeMutation]);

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
        setAlert({
          icon: "trash-2",
          title: "Delete this question?",
          body: "This will permanently remove it. You can only delete questions that haven't been answered.",
          confirmLabel: "Delete",
          cancelLabel: "Cancel",
          destructive: true,
          busy: true,
        });
        setIsBusy(true);
        try {
          await deleteMutation.mutateAsync({ id: question.id });
          setAlert(null);
          navigation.goBack();
        } catch (err) {
          setAlert({
            icon: "alert-circle",
            title: "Could not delete",
            body:
              err instanceof ApiError ? err.message : "Please try again.",
            confirmLabel: "OK",
          });
        } finally {
          setIsBusy(false);
        }
      },
    });
  }, [question, deleteMutation, navigation]);

  const handleReportSubmit = useCallback(
    async (reason: QaReportReason, notes: string | undefined) => {
      if (!question) return;
      try {
        await reportMutation.mutateAsync({
          targetType: "PUBLIC_QUESTION",
          targetId: question.id,
          reason,
          notes,
        });
        setReportVisible(false);
        setAlert({
          icon: "check-circle",
          title: "Thank you",
          body: "Your report has been submitted for review.",
          confirmLabel: "OK",
        });
      } catch (err) {
        setReportVisible(false);
        setAlert({
          icon: "alert-circle",
          title: "Could not report",
          body: err instanceof ApiError ? err.message : "Please try again.",
          confirmLabel: "OK",
        });
      }
    },
    [question, reportMutation],
  );

  // ── Loading ──
  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFC",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={QA_GREEN} />
      </View>
    );
  }

  // ── Error / not found ──
  if (isError || !question) {
    const notFound =
      error instanceof ApiError && error.code === "QUESTION_NOT_FOUND";
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: "#F8FAFC" }}
        edges={["top"]}
      >
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 20,
            paddingTop: 8,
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
              borderWidth: 1,
              borderColor: "#EEF2EE",
            }}
          >
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 40,
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "#F3F4F6",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <Icon name="alert-circle" size={28} color="#9CA3AF" />
          </View>
          <Text
            variant="semibold"
            style={{
              fontSize: 16,
              color: "#0F172A",
              marginBottom: 6,
              includeFontPadding: false,
              textAlign: "center",
            }}
          >
            {notFound ? "Question not found" : "Couldn't load"}
          </Text>
          <Text
            variant="regular"
            style={{
              fontSize: 13,
              color: "#6B7280",
              textAlign: "center",
              lineHeight: 19,
              includeFontPadding: false,
              marginBottom: 20,
            }}
          >
            {notFound
              ? "It may have been removed, or it's still unanswered and only visible to the asker."
              : "Check your connection and try again."}
          </Text>
          {!notFound ? (
            <TouchableOpacity
              onPress={() => refetch()}
              activeOpacity={0.85}
              style={{
                backgroundColor: QA_GREEN,
                paddingHorizontal: 22,
                paddingVertical: 10,
                borderRadius: 999,
              }}
            >
              <Text
                variant="semibold"
                style={{ color: "#FFFFFF", fontSize: 13 }}
              >
                Try again
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // ── Main ──
  const isOwn = question.isOwnQuestion;
  const answeredTs = question.answeredAt
    ? new Date(question.answeredAt).getTime()
    : null;
  const createdTs = new Date(question.createdAt).getTime();
  const canClose = isOwn && !question.answer;
  const canDelete = isOwn && !question.answer;
  const canReport = !isOwn;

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
          height: SCREEN_HEIGHT * 0.35,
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
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>

          <Text
            variant="semibold"
            style={{
              fontSize: 16,
              color: "#FFFFFF",
              letterSpacing: -0.2,
              includeFontPadding: false,
            }}
          >
            Question
          </Text>

          {canReport ? (
            <TouchableOpacity
              onPress={() => setReportVisible(true)}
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
              <Icon name="flag" size={18} color="#0F172A" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 42 }} />
          )}
        </View>

        <ScrollView
          style={{
            flex: 1,
            backgroundColor: "#F8FAFC",
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
          }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: 60,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 14,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <QaAliasChip alias={question.askerAlias} isOwn={isOwn} />
            </View>
            <QaStatusChip status={question.status} />
          </View>

          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              padding: 16,
              borderWidth: 1,
              borderColor: "#EEF2EE",
              marginBottom: 18,
            }}
          >
            <Text
              variant="regular"
              style={{
                fontSize: 15,
                color: "#0F172A",
                lineHeight: 23,
                includeFontPadding: false,
              }}
            >
              {question.body}
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 12,
              }}
            >
              <Icon name="clock" size={11} color="#9CA3AF" />
              <Text
                variant="regular"
                style={{
                  fontSize: 11,
                  color: "#9CA3AF",
                  includeFontPadding: false,
                }}
              >
                Asked on {formatDateDMY(createdTs)}
              </Text>
            </View>
          </View>

          {question.answer ? (
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: "#EEF2EE",
                marginBottom: 18,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingBottom: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: "#F5F7F6",
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "#ECFDF5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="award" size={16} color="#047857" />
                </View>
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Text
                      variant="semibold"
                      style={{
                        fontSize: 14,
                        color: "#0F172A",
                        includeFontPadding: false,
                      }}
                    >
                      {question.answer.scholar.name}
                    </Text>
                    {question.answer.scholar.isVerified ? (
                      <Icon name="check-circle" size={12} color="#047857" />
                    ) : null}
                  </View>
                  <Text
                    variant="regular"
                    style={{
                      fontSize: 11,
                      color: "#9CA3AF",
                      marginTop: 1,
                      includeFontPadding: false,
                    }}
                  >
                    Scholar
                  </Text>
                </View>
              </View>

              <Text
                variant="regular"
                style={{
                  fontSize: 14.5,
                  color: "#1F2937",
                  lineHeight: 22,
                  includeFontPadding: false,
                }}
              >
                {question.answer.body}
              </Text>

              {answeredTs ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 14,
                  }}
                >
                  <Icon name="clock" size={11} color="#9CA3AF" />
                  <Text
                    variant="regular"
                    style={{
                      fontSize: 11,
                      color: "#9CA3AF",
                      includeFontPadding: false,
                    }}
                  >
                    Answered on {formatDateDMY(answeredTs)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View
              style={{
                backgroundColor:
                  question.status === "CLOSED" ? "#F3F4F6" : "#FEF3C7",
                borderRadius: 18,
                padding: 16,
                flexDirection: "row",
                gap: 10,
                marginBottom: 18,
              }}
            >
              <Icon
                name={question.status === "CLOSED" ? "lock" : "clock"}
                size={16}
                color={
                  question.status === "CLOSED" ? "#6B7280" : "#B45309"
                }
              />
              <Text
                variant="regular"
                style={{
                  flex: 1,
                  fontSize: 12.5,
                  color:
                    question.status === "CLOSED" ? "#4B5563" : "#78350F",
                  lineHeight: 18,
                  includeFontPadding: false,
                }}
              >
                {question.status === "CLOSED"
                  ? "This question was closed. No further answers will be accepted."
                  : question.status === "CLAIMED"
                  ? "A scholar is drafting an answer. It will appear here once published."
                  : "A scholar will answer this soon, insha'Allah."}
              </Text>
            </View>
          )}

          {canClose || canDelete ? (
            <View style={{ gap: 10, marginTop: 8 }}>
              {canClose ? (
                <TouchableOpacity
                  onPress={handleClose}
                  disabled={isBusy}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 999,
                    height: 48,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: "#E5E7EB",
                  }}
                >
                  <Text
                    variant="semibold"
                    style={{
                      color: "#374151",
                      fontSize: 14,
                      includeFontPadding: false,
                    }}
                  >
                    Close question
                  </Text>
                </TouchableOpacity>
              ) : null}

              {canDelete ? (
                <TouchableOpacity
                  onPress={handleDelete}
                  disabled={isBusy}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: "#FEF2F2",
                    borderRadius: 999,
                    height: 48,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    variant="semibold"
                    style={{
                      color: "#DC2626",
                      fontSize: 14,
                      includeFontPadding: false,
                    }}
                  >
                    Delete question
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      <QaReportDialog
        visible={reportVisible}
        targetLabel="this question"
        isSubmitting={reportMutation.isPending}
        onClose={() => setReportVisible(false)}
        onSubmit={handleReportSubmit}
      />

      <QaAlert config={alert} onClose={() => setAlert(null)} />
    </View>
  );
};

export default QaQuestionDetailScreen;
