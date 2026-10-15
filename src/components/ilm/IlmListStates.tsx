import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../TextWrapper";
import { BRAND_GREEN, GRID_GAP, GRID_H_PADDING } from "./constants";

const SKELETON_HEIGHTS_LEFT = [110, 150, 100];
const SKELETON_HEIGHTS_RIGHT = [140, 100, 160];

export const IlmLoadingState = () => (
  <View
    style={{
      flexDirection: "row",
      paddingHorizontal: GRID_H_PADDING,
      gap: GRID_GAP,
    }}
  >
    <View style={{ flex: 1, gap: GRID_GAP }}>
      {SKELETON_HEIGHTS_LEFT.map((h, i) => (
        <View
          key={i}
          style={{ height: h, borderRadius: 18, backgroundColor: "#F3F4F6" }}
        />
      ))}
    </View>
    <View style={{ flex: 1, gap: GRID_GAP }}>
      {SKELETON_HEIGHTS_RIGHT.map((h, i) => (
        <View
          key={i}
          style={{ height: h, borderRadius: 18, backgroundColor: "#F3F4F6" }}
        />
      ))}
    </View>
  </View>
);

export const IlmErrorState = ({ onRetry }: { onRetry: () => void }) => (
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
        backgroundColor: "#FEF2F2",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
      }}
    >
      <Icon name="alert-circle-outline" size={32} color="#EF4444" />
    </View>
    <Text
      style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#0F172A",
        marginBottom: 4,
        includeFontPadding: false,
      }}
    >
      Couldn't load articles
    </Text>
    <Text
      style={{
        fontSize: 13,
        color: "#6B7280",
        textAlign: "center",
        marginBottom: 20,
        lineHeight: 20,
        includeFontPadding: false,
      }}
    >
      Please check your connection and try again
    </Text>
    <TouchableOpacity
      onPress={onRetry}
      activeOpacity={0.85}
      style={{
        backgroundColor: BRAND_GREEN,
        borderRadius: 999,
        paddingHorizontal: 24,
        paddingVertical: 10,
      }}
    >
      <Text style={{ color: "#FFFFFF", fontWeight: "600", fontSize: 13 }}>
        Try Again
      </Text>
    </TouchableOpacity>
  </View>
);

export const IlmEmptyState = ({ isSearching }: { isSearching: boolean }) => (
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
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
      }}
    >
      <Icon
        name={isSearching ? "magnify-close" : "book-open-page-variant-outline"}
        size={32}
        color="#9CA3AF"
      />
    </View>
    <Text
      style={{
        fontSize: 16,
        fontWeight: "700",
        color: "#0F172A",
        marginBottom: 4,
        includeFontPadding: false,
      }}
    >
      {isSearching ? "No results" : "No articles yet"}
    </Text>
    <Text
      style={{
        fontSize: 13,
        color: "#6B7280",
        textAlign: "center",
        lineHeight: 20,
        includeFontPadding: false,
      }}
    >
      {isSearching
        ? "Try a different search term or clear the filters."
        : "New content is on the way. Check back soon."}
    </Text>
  </View>
);
