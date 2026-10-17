import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { QaScholarQueueItem } from "../../types/qa.types";
import { formatDateDMY } from "../../utils/formatRelativeTime"; // <-- Use exact date
import { QaAliasChip } from "./QaAliasChip";

interface Props {
  question: QaScholarQueueItem;
  onPress: () => void;
}

export const QaQueueCard = ({ question, onPress }: Props) => {
  const createdTs = question.createdAt ? new Date(question.createdAt).getTime() : null;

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
        borderColor: question.claimedByMe ? "#A7F3D0" : "#F1F5F9",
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
          <QaAliasChip alias={question.askerAlias} />
        </View>
        {question.claimedByMe ? (
          <View
            style={{
              backgroundColor: "#ECFDF5",
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
            }}
          >
            <Text variant="semibold" style={{ fontSize: 10, color: "#047857" }}>
              DRAFTING
            </Text>
          </View>
        ) : null}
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

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 16,
          paddingTop: 14,
          borderTopWidth: 1,
          borderTopColor: "#F8FAFC",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="calendar" size={12} color="#94A3B8" />
          <Text variant="regular" style={{ fontSize: 11, color: "#94A3B8" }}>
            {createdTs ? formatDateDMY(createdTs) : ""}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text variant="semibold" style={{ fontSize: 12, color: "#047857" }}>
            {question.claimedByMe ? "Resume Draft" : "Read & Answer"}
          </Text>
          <Icon name="arrow-right" size={14} color="#047857" />
        </View>
      </View>
    </TouchableOpacity>
  );
};
