import React, { useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import dataset from "../../../../data/dataset.json";

export default function KitabListScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { categoryKey, categoryTitle } = route.params || {};

  const rawDataset = useMemo(() => {
    if (Array.isArray(dataset)) return dataset;
    return (dataset as any)?.data || (dataset as any)?.kitabs || [];
  }, []);

  const filteredKitabs = useMemo(() => {
    if (!categoryKey) return [];

    const targetKey = String(categoryKey).toLowerCase().trim();

    return rawDataset.filter((item: any) => {
      if (!item) return false;

      if (Array.isArray(item.categories)) {
        return item.categories.some((cat: any) => {
          if (typeof cat === "string" || typeof cat === "number") {
            return String(cat).toLowerCase().trim() === targetKey;
          }
          if (typeof cat === "object" && cat !== null) {
            return (
              String(cat.id || "").toLowerCase().trim() === targetKey ||
              String(cat.key || "").toLowerCase().trim() === targetKey ||
              String(cat.slug || "").toLowerCase().trim() === targetKey
            );
          }
          return false;
        });
      }

      if (item.category || item.category_id) {
        const val = String(item.category || item.category_id).toLowerCase().trim();
        return val === targetKey;
      }

      return false;
    });
  }, [categoryKey, rawDataset]);

  const renderKitabItem = ({ item }: { item: any }) => {
s    const englishTitle =
      item.titles?.en ||
      item.title_en ||
      item.title ||
      item.name ||
      "Untitled Kitab";

    const arabicTitle =
      item.titles?.ar ||
      item.title_ar ||
      item.arabic_title ||
      null;

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => {
          navigation.navigate("KitabReader", {
            kitabId: item.id || item._id,
            title: englishTitle,
          });
        }}
        className="bg-white p-4 mb-3 rounded-2xl border border-[#E0E6E0] shadow-sm flex-row items-center justify-between"
      >
        <View className="flex-1 mr-3">
          <Text className="text-base font-bold text-[#1C2A1E]">
            {englishTitle}
          </Text>
          {arabicTitle ? (
            <Text className="text-sm font-medium text-[#1B5E20] mt-1 text-right">
              {arabicTitle}
            </Text>
          ) : null}
        </View>
        <Icon name="chevron-right" size={24} color="#7A8B7B" />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F9FAF9]" edges={["top", "left", "right"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 py-4 bg-[#1B5E20]">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-lg font-bold">{categoryTitle || "Kitabs"}</Text>
        <View className="w-6" />
      </View>

      {/* List */}
      <FlatList
        data={filteredKitabs}
        keyExtractor={(item, idx) => String(item.id || item._id || idx)}
        renderItem={renderKitabItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View className="items-center justify-center pt-20">
            <Icon name="book-off-outline" size={48} color="#9EA29F" />
            <Text className="text-center text-gray-500 mt-3 text-base">
              No Kitabs found for category: "{categoryKey}"
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
