import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { QaQuestionSummary } from "../../types/qa.types";
import { formatDateDMY } from "../../utils/formatRelativeTime"; // <-- Use exact date
import { QaAliasChip } from "./QaAliasChip";

interface Props {
  question: QaQuestionSummary;
  onPress: () => void;
}

export const QaFeedCard = ({ question, onPress }: Props) => {
  const scholar = question.answer?.scholar;
  const answeredTs = question.answeredAt ? new Date(question.answeredAt).getTime() : null;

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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <QaAliasChip alias={question.askerAlias} isOwn={question.isOwnQuestion} />
        </View>
        {answeredTs && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name="calendar" size={11} color="#94A3B8" />
            <Text variant="regular" style={{ fontSize: 11, color: "#94A3B8" }}>
              {formatDateDMY(answeredTs)}
            </Text>
          </View>
        )}
      </View>

      <Text
        variant="semibold"
        numberOfLines={3}
        style={{
          fontSize: 15,
          color: "#0F172A",
          lineHeight: 22,
          includeFontPadding: false,
        }}
      >
        {question.body}
      </Text>

      {scholar ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginTop: 16,
            paddingTop: 14,
            borderTopWidth: 1,
            borderTopColor: "#F8FAFC",
          }}
        >
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "#ECFDF5", alignItems: "center", justifyContent: "center" }}>
            <Icon name="award" size={12} color="#047857" />
          </View>
          <Text
            variant="medium"
            numberOfLines={1}
            style={{ fontSize: 12.5, color: "#334155", flex: 1 }}
          >
            Answered by {scholar.name}
          </Text>
          <Icon name="chevron-right" size={16} color="#CBD5E1" />
        </View>
      ) : null}
    </TouchableOpacity>
  );
};
