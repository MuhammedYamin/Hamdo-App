import React from "react";
import { View } from "react-native";
import Text from "../TextWrapper";
import type { QaStatus } from "../../types/qa.types";
import { QA_STATUS_COLORS } from "./constants";

interface Props {
  status: QaStatus;
}

export const QaStatusChip = ({ status }: Props) => {
  const c = QA_STATUS_COLORS[status];
  return (
    <View
      style={{
        backgroundColor: c.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        alignSelf: "flex-start",
      }}
    >
      <Text
        variant="semibold"
        style={{
          fontSize: 10,
          color: c.fg,
          letterSpacing: 0.3,
          includeFontPadding: false,
          lineHeight: 13,
        }}
      >
        {c.label.toUpperCase()}
      </Text>
    </View>
  );
};
