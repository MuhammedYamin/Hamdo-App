import React from "react";
import { View, Image, Text } from "react-native";

interface AyahFrameProps {
  number: number | string;
  size?: number;
}

export default function AyahFrame({
  number,
  size = 48,
}: AyahFrameProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Image
        source={require("../../assets/images/ayah_frame.png")}
        style={{
          position: "absolute",
          width: size,
          height: size,
          resizeMode: "contain",
        }}
      />

      <Text
        style={{
          fontSize: size * 0.34,
          color: "#065f46",
          fontWeight: "500",
        }}
      >
        {number}
      </Text>
    </View>
  );
}
