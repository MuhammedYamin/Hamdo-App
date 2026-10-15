import React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../TextWrapper";
import type { IlmArticleListItem } from "../../types/ilm.types";
import { DEFAULT_CATEGORY_COLOR } from "./constants";

interface Props {
  article: IlmArticleListItem;
  onPress: () => void;
}

export const IlmFeaturedCard = ({ article, onPress }: Props) => {
  const color = article.category.color ?? DEFAULT_CATEGORY_COLOR;
  const authorIconColor = "rgba(255,255,255,0.9)";

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      style={{
        marginHorizontal: 6,
        marginBottom: 20,
        height: 230,
        borderRadius: 24,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 22,
        elevation: 10,
      }}
    >
      {article.coverImageUrl ? (
        <Image
          source={{ uri: article.coverImageUrl }}
          style={{ width: "100%", height: "100%", position: "absolute" }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            backgroundColor: color,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name={article.category.icon ?? "book-open-variant"}
            size={110}
            color="rgba(255,255,255,0.13)"
          />
        </View>
      )}

      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.1)", "rgba(0,0,0,0.85)"]}
        locations={[0.25, 0.55, 1]}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
        }}
      />

      <View
        style={{
          flex: 1,
          padding: 20,
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          <View
            style={{
              backgroundColor: "rgba(255,255,255,0.22)",
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 4,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Icon name="star-four-points" size={11} color="#FFFFFF" />
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 10,
                fontWeight: "700",
                marginLeft: 6,
                letterSpacing: 1,
                includeFontPadding: false,
                lineHeight: 13,
              }}
            >
              FEATURED
            </Text>
          </View>
        </View>

        <View>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <View
              style={{
                backgroundColor: color,
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 3,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 10,
                  fontWeight: "700",
                  letterSpacing: 0.5,
                  includeFontPadding: false,
                  lineHeight: 13,
                }}
              >
                {article.category.name.toUpperCase()}
              </Text>
            </View>
          </View>

          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 20,
              fontWeight: "700",
              lineHeight: 26,
              includeFontPadding: false,
            }}
            numberOfLines={2}
          >
            {article.title}
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              marginTop: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name="account-circle" size={14} color={authorIconColor} />
              <Text
                style={{
                  color: "rgba(255,255,255,0.9)",
                  fontSize: 12,
                  fontWeight: "500",
                  includeFontPadding: false,
                  lineHeight: 15,
                }}
              >
                {article.author.name}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name="heart" size={13} color="rgba(255,255,255,0.85)" />
              <Text
                style={{
                  color: "rgba(255,255,255,0.9)",
                  fontSize: 12,
                  fontWeight: "500",
                  includeFontPadding: false,
                  lineHeight: 15,
                }}
              >
                {article.likeCount}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name="eye-outline" size={14} color="rgba(255,255,255,0.85)" />
              <Text
                style={{
                  color: "rgba(255,255,255,0.9)",
                  fontSize: 12,
                  fontWeight: "500",
                  includeFontPadding: false,
                  lineHeight: 15,
                }}
              >
                {article.viewCount}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};
