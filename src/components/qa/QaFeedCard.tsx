import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { QaQuestionSummary } from "../../types/qa.types";
import { formatRelativeTimeShort } from "../../utils/formatRelativeTime";
import { QaAliasChip } from "./QaAliasChip";

interface Props {
  question: QaQuestionSummary;
  onPress: () => void;
}

/**
 * Feed card — used in the public answered-questions feed and in search
 * results. Only answered questions appear here, so `answer` is always
 * present.
 */
export const QaFeedCard = ({ question, onPress }: Props) => {
  const scholar = question.answer?.scholar;
  const answeredTs = question.answeredAt
    ? new Date(question.answeredAt).getTime()
    : null;

  const handlePress = () => {
    ReactNativeHapticFeedback.trigger("impactLight");
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.85}
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 16,
        borderWidth: 1,
        borderColor: "#EEF2EE",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      {/* Top row: alias · answered time */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <QaAliasChip
            alias={question.askerAlias}
            isOwn={question.isOwnQuestion}
          />
        </View>
        {answeredTs ? (
          <Text
            variant="regular"
            style={{
              fontSize: 11,
              color: "#9CA3AF",
              includeFontPadding: false,
              lineHeight: 14,
            }}
          >
            {formatRelativeTimeShort(answeredTs)}
          </Text>
        ) : null}
      </View>

      {/* Body — 3 lines max with ellipsis */}
      <Text
        variant="semibold"
        numberOfLines={3}
        style={{
          fontSize: 14.5,
          color: "#0F172A",
          lineHeight: 20,
          includeFontPadding: false,
        }}
      >
        {question.body}
      </Text>

      {/* Scholar attribution */}
      {scholar ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginTop: 12,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: "#F5F7F6",
          }}
        >
          <Icon name="award" size={12} color="#047857" />
          <Text
            variant="medium"
            numberOfLines={1}
            style={{
              fontSize: 12,
              color: "#374151",
              includeFontPadding: false,
              lineHeight: 15,
              flex: 1,
            }}
          >
            {scholar.name}
          </Text>
          <Icon name="chevron-right" size={14} color="#CBD5E1" />
        </View>
      ) : null}
    </TouchableOpacity>
  );
};
