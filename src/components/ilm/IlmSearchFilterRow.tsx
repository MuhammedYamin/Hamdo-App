import React, { useRef } from "react";
import { Pressable, TextInput, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../TextWrapper";
import { BRAND_GREEN } from "./constants";

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  onClear: () => void;
  onOpenFilter: () => void;
  activeFilterCount: number;
  filterButtonRef: React.RefObject<View | null>;
}

export const IlmSearchFilterRow = ({
  value,
  onChangeText,
  onClear,
  onOpenFilter,
  activeFilterCount,
  filterButtonRef,
}: Props) => {
  const inputRef = useRef<TextInput>(null);

  const surface = {
    backgroundColor: "#FFFFFF",
    shadowColor: BRAND_GREEN,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 16,
        gap: 10,
      }}
    >
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={{ flex: 1, borderRadius: 40, paddingHorizontal: 12, paddingVertical: 10, ...surface }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View
            style={{
              backgroundColor: "#E8F5E9",
              padding: 8,
              borderRadius: 40,
            }}
          >
            <Icon name="magnify" size={20} color={BRAND_GREEN} />
          </View>
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            placeholder="Search Ilm..."
            placeholderTextColor="#9CA3AF"
            style={{
              flex: 1,
              marginLeft: 12,
              paddingVertical: 4,
              fontSize: 13,
              fontWeight: "500",
              color: "#1F2937",
            }}
            returnKeyType="search"
            autoCorrect={false}
          />
          {value.length > 0 ? (
            <TouchableOpacity
              onPress={onClear}
              style={{ padding: 4 }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </Pressable>

      <View ref={filterButtonRef} collapsable={false}>
        <TouchableOpacity
          onPress={onOpenFilter}
          activeOpacity={0.85}
          style={{
            width: 56,
            height: 56,
            borderRadius: 40,
            alignItems: "center",
            justifyContent: "center",
            ...surface,
          }}
        >
          <Icon name="tune-variant" size={22} color={BRAND_GREEN} />
          {activeFilterCount > 0 ? (
            <View
              style={{
                position: "absolute",
                top: -2,
                right: -2,
                backgroundColor: "#E53935",
                minWidth: 20,
                height: 20,
                paddingHorizontal: 5,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2,
                borderColor: "#FFFFFF",
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 10.5,
                  fontWeight: "700",
                  includeFontPadding: false,
                  lineHeight: 13,
                }}
              >
                {activeFilterCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
};
