import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../TextWrapper";
import type { IlmArticleListItem } from "../../types/ilm.types";
import { formatDateDMY } from "../../utils/formatRelativeTime";

interface Props {
  article: IlmArticleListItem;
  onPress: () => void;
}

export const IlmGridCard = ({ article, onPress }: Props) => {
  const publishedTs = article.publishedAt
    ? new Date(article.publishedAt).getTime()
    : null;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      style={{
        width: "100%",
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: "#F0F2F1",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      {/* Title — full length, no truncation */}
      <Text
        style={{
          fontSize: 14.5,
          fontWeight: "700",
          color: "#0F172A",
          lineHeight: 21,
          includeFontPadding: false,
          textAlign: "left",
          width: "100%",
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          paddingVertical: 2,
          paddingHorizontal: 2,
        }}
      >
        {article.title}
      </Text>

      {/* Author (left) + date (right) */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
          marginTop: 14,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            flex: 1,
            minWidth: 0,
          }}
        >
          <Icon name="account-circle" size={13} color="#9CA3AF" />
          <Text
            style={{
              fontSize: 11.5,
              color: "#4B5563",
              fontWeight: "500",
              includeFontPadding: false,
              lineHeight: 15,
              flex: 1,
            }}
            numberOfLines={1}
          >
            {article.author.name}
          </Text>
        </View>


      </View>

      {/* Likes (left) · Category name (right) */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: 9,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: "#F5F7F6",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Icon name="heart-outline" size={12} color="#9CA3AF" />
          <Text
            style={{
              fontSize: 11,
              color: "#6B7280",
              includeFontPadding: false,
              lineHeight: 13,
            }}
          >
            {article.likeCount}
          </Text>
        </View>

        {publishedTs ? (
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
          >
            <Icon name="clock-outline" size={11} color="#B0B7BE" />
            <Text
              style={{
                fontSize: 10.5,
                color: "#9CA3AF",
                includeFontPadding: false,
                lineHeight: 13,
              }}
            >
              {formatDateDMY(publishedTs)}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};
