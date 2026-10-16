import React from "react";
import { View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import Text from "../TextWrapper";
import { QA_GREEN } from "./constants";

type Mode = "feed" | "search" | "mine";

interface Props {
  mode: Mode;
}

const COPY: Record<Mode, { icon: string; title: string; body: string }> = {
  feed: {
    icon: "book-open",
    title: "No answered questions yet",
    body: "When scholars publish answers, they'll appear here.",
  },
  search: {
    icon: "search",
    title: "No results",
    body: "Try a different search term or check your spelling.",
  },
  mine: {
    icon: "help-circle",
    title: "You haven't asked anything yet",
    body: "Tap the button below to ask your first question.",
  },
};

export const QaEmptyState = ({ mode }: Props) => {
  const { icon, title, body } = COPY[mode];
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 64,
        paddingHorizontal: 24,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: "#F0FDF4",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
        }}
      >
        <Icon name={icon} size={28} color={QA_GREEN} />
      </View>
      <Text
        variant="semibold"
        style={{
          fontSize: 16,
          color: "#0F172A",
          marginBottom: 4,
          includeFontPadding: false,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      <Text
        variant="regular"
        style={{
          fontSize: 13,
          color: "#6B7280",
          textAlign: "center",
          lineHeight: 20,
          includeFontPadding: false,
        }}
      >
        {body}
      </Text>
    </View>
  );
};
