import React from "react";
import { View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import Text from "../TextWrapper";

interface Props {
  alias: string;
  isOwn?: boolean;
}

/**
 * Renders the asker's anonymous alias. When `isOwn` is true, adds a
 * small "Your question" tag before the alias — the backend never sends
 * the user's real name, so this is the only way the asker recognises
 * their own posts in the feed.
 */
export const QaAliasChip = ({ alias, isOwn = false }: Props) => {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        alignSelf: "flex-start",
      }}
    >
      {isOwn ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: "#ECFDF5",
            paddingHorizontal: 7,
            paddingVertical: 2,
            borderRadius: 999,
          }}
        >
          <Icon name="user" size={10} color="#047857" />
          <Text
            variant="semibold"
            style={{
              fontSize: 10,
              color: "#047857",
              includeFontPadding: false,
              lineHeight: 13,
            }}
          >
            Your question
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Icon name="user" size={11} color="#9CA3AF" />
        <Text
          variant="regular"
          style={{
            fontSize: 11.5,
            color: "#6B7280",
            includeFontPadding: false,
            lineHeight: 14,
          }}
        >
          {alias}
        </Text>
      </View>
    </View>
  );
};
