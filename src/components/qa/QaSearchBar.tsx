import React, { useRef } from "react";
import { Pressable, TextInput, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Feather";
import { QA_GREEN } from "./constants";

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  onClear: () => void;
  placeholder?: string;
}

/**
 * Presentational only. Debouncing is the caller's job — feed the value
 * through useDebouncedValue (300ms) before passing to a query hook.
 */
export const QaSearchBar = ({
  value,
  onChangeText,
  onClear,
  placeholder = "Search questions…",
}: Props) => {
  const inputRef = useRef<TextInput>(null);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 40,
        paddingHorizontal: 12,
        paddingVertical: 10,
        shadowColor: QA_GREEN,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 4,
        borderWidth: 1,
        borderColor: "#F3F4F6",
      }}
    >
      <View
        style={{
          backgroundColor: "#E8F5E9",
          padding: 8,
          borderRadius: 40,
        }}
      >
        <Icon name="search" size={18} color={QA_GREEN} />
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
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
        autoCapitalize="none"
      />

      {value.length > 0 ? (
        <TouchableOpacity
          onPress={onClear}
          style={{ padding: 4 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="x-circle" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      ) : null}
    </Pressable>
  );
};
