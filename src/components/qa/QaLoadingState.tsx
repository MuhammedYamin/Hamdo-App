import React from "react";
import { View } from "react-native";

/**
 * Skeleton matching the QaFeedCard shape. Three placeholder rows so the
 * scroll area looks populated while the first page loads.
 */
export const QaLoadingState = () => (
  <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 12 }}>
    {[0, 1, 2].map((i) => (
      <View
        key={i}
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: "#EEF2EE",
        }}
      >
        <View
          style={{
            width: 120,
            height: 12,
            borderRadius: 6,
            backgroundColor: "#F3F4F6",
            marginBottom: 14,
          }}
        />
        <View
          style={{
            height: 12,
            borderRadius: 6,
            backgroundColor: "#F3F4F6",
            marginBottom: 8,
          }}
        />
        <View
          style={{
            height: 12,
            borderRadius: 6,
            backgroundColor: "#F3F4F6",
            width: "65%",
            marginBottom: 16,
          }}
        />
        <View
          style={{
            width: 90,
            height: 10,
            borderRadius: 5,
            backgroundColor: "#F3F4F6",
          }}
        />
      </View>
    ))}
  </View>
);
