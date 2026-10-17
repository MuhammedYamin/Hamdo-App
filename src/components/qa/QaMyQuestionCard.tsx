import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { QaMyQuestionItem } from "../../types/qa.types";
import { formatDateDMY } from "../../utils/formatRelativeTime"; // <-- Changed
import { QaAliasChip } from "./QaAliasChip";
import { QaStatusChip } from "./QaStatusChip";

interface Props {
  question: QaMyQuestionItem;
  onPress: () => void;
}

export const QaMyQuestionCard = ({ question, onPress }: Props) => {
  const createdTs = question.createdAt ? new Date(question.createdAt).getTime() : null;
  const hasAnswer = question.status === "ANSWERED" && !!question.answerScholarName;

  return (
    <TouchableOpacity
      onPress={() => {
        ReactNativeHapticFeedback.trigger("impactLight");
        onPress();
      }}
      activeOpacity={0.85}
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 18,
        borderWidth: 1,
        borderColor: "#F1F5F9",
        shadowColor: "#047857",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
        elevation: 3,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <QaAliasChip alias={question.askerAlias} isOwn />
        </View>
        <QaStatusChip status={question.status} />
      </View>

      <Text variant="semibold" numberOfLines={3} style={{ fontSize: 15, color: "#0F172A", lineHeight: 22, includeFontPadding: false }}>
        {question.body}
      </Text>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#F8FAFC" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, flex: 1, minWidth: 0 }}>
          {hasAnswer ? (
            <>
              <Icon name="award" size={12} color="#047857" />
              <Text variant="medium" numberOfLines={1} style={{ fontSize: 12, color: "#374151", flex: 1 }}>{question.answerScholarName}</Text>
            </>
          ) : question.status === "CLOSED" ? (
            <><Icon name="lock" size={12} color="#9CA3AF" /><Text variant="regular" style={{ fontSize: 12, color: "#9CA3AF" }}>Question closed</Text></>
          ) : question.status === "CLAIMED" ? (
            <><Icon name="edit-3" size={12} color="#1E40AF" /><Text variant="regular" style={{ fontSize: 12, color: "#1E40AF" }}>Scholar drafting</Text></>
          ) : (
            <><Icon name="clock" size={12} color="#9CA3AF" /><Text variant="regular" style={{ fontSize: 12, color: "#9CA3AF" }}>Awaiting scholar</Text></>
          )}
        </View>

        {createdTs ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name="calendar" size={11} color="#94A3B8" />
            <Text variant="regular" style={{ fontSize: 11, color: "#94A3B8" }}>{formatDateDMY(createdTs)}</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};
