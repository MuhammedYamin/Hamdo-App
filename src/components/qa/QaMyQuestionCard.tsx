import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../TextWrapper";
import type { QaMyQuestionItem } from "../../types/qa.types";
import { formatRelativeTimeShort } from "../../utils/formatRelativeTime";
import { QaAliasChip } from "./QaAliasChip";
import { QaStatusChip } from "./QaStatusChip";

interface Props {
  question: QaMyQuestionItem;
  onPress: () => void;
}

/**
 * My-questions card — the asker's own history, every status.
 * Always `isOwn: true` on the alias chip.
 */
export const QaMyQuestionCard = ({ question, onPress }: Props) => {
  const createdTs = question.createdAt
    ? new Date(question.createdAt).getTime()
    : null;

  const hasAnswer =
    question.status === "ANSWERED" && !!question.answerScholarName;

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
      {/* Top row: alias · status chip */}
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
          <QaAliasChip alias={question.askerAlias} isOwn />
        </View>
        <QaStatusChip status={question.status} />
      </View>

      {/* Body — 3 lines max */}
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

      {/* Footer */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: 12,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: "#F5F7F6",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            flex: 1,
            minWidth: 0,
          }}
        >
          {hasAnswer ? (
            <>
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
                {question.answerScholarName}
              </Text>
            </>
          ) : question.status === "CLOSED" ? (
            <>
              <Icon name="lock" size={12} color="#9CA3AF" />
                <Text
                  variant="regular"
                  numberOfLines={1}
                  style={{
                    fontSize: 12,
                    color: "#9CA3AF",
                    includeFontPadding: false,
                    lineHeight: 15,
                  }}
                >Question closed</Text>
            </>
          ) : question.status === "CLAIMED" ? (
            <>
              <Icon name="edit-3" size={12} color="#1E40AF" />
                  <Text
                    variant="regular"
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      color: "#9CA3AF",
                      includeFontPadding: false,
                      lineHeight: 15,
                    }}
                  >Scholar drafting</Text>
            </>
          ) : (
            <>
              <Icon name="clock" size={12} color="#9CA3AF" />
              <Text
                variant="regular"
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  color: "#9CA3AF",
                  includeFontPadding: false,
                  lineHeight: 15,
                }}
              >
                Awaiting scholar
              </Text>
            </>
          )}
        </View>

        {createdTs ? (
          <Text
            variant="regular"
            style={{
              fontSize: 11,
              color: "#9CA3AF",
              includeFontPadding: false,
              lineHeight: 14,
            }}
          >
            {formatRelativeTimeShort(createdTs)}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};
