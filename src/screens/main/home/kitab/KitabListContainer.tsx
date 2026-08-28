import React, { useMemo } from "react";
import { View, FlatList, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../../components/TextWrapper";
import dataset from "../../../../data/dataset.json";

interface Subcategory {
  categoryKey: string;
  title: string;
  subtitle?: string;
  arabicTitle?: string;   // optional override
}

interface KitabListContainerProps {
  categoryKey: string;
  categoryTitle: string;
  searchQuery: string;
  onSelectKitab: (kitab: any) => void;
  subcategories?: Subcategory[];
  onSelectSubcategory?: (sub: Subcategory) => void;
}

export const KitabListContainer: React.FC<KitabListContainerProps> = ({
  categoryKey,
  searchQuery,
  onSelectKitab,
  subcategories = [],
  onSelectSubcategory,
}) => {
  const rawDataset = useMemo(() => {
    if (Array.isArray(dataset)) return dataset;
    return (dataset as any)?.data || (dataset as any)?.kitabs || [];
  }, []);

  // Map category key -> Arabic title (from first item with that category)
  const categoryArabicMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of rawDataset) {
      if (!item || !Array.isArray(item.categories)) continue;
      for (const cat of item.categories) {
        if (typeof cat === "string" && !map[cat]) {
          const ar = item.titles?.ar || item.title_ar || item.arabic_title;
          if (ar) map[cat] = ar;
        }
      }
    }
    return map;
  }, [rawDataset]);

  const filteredKitabs = useMemo(() => {
    if (!categoryKey) return [];

    const targetKey = String(categoryKey).toLowerCase().trim();
    let result = rawDataset.filter((item: any) => {
      if (!item) return false;
      let matchesCategory = false;
      if (Array.isArray(item.categories)) {
        matchesCategory = item.categories.some((cat: any) => {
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
      } else if (item.category || item.category_id) {
        const val = String(item.category || item.category_id).toLowerCase().trim();
        matchesCategory = val === targetKey;
      }
      return matchesCategory;
    });

    // Exclude subcategory items from the flat list
    if (subcategories.length > 0) {
      result = result.filter((item: any) => {
        const title = (item.titles?.en || item.title_en || item.title || item.name || "").toLowerCase();
        return !subcategories.some((sub) => title.includes(sub.title.toLowerCase()));
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((item: any) => {
        const enTitle = String(item.titles?.en || item.title_en || item.title || item.name || "").toLowerCase();
        const arTitle = String(item.titles?.ar || item.title_ar || item.arabic_title || "").toLowerCase();
        return enTitle.includes(q) || arTitle.includes(q);
      });
    }

    return result;
  }, [categoryKey, searchQuery, rawDataset, subcategories]);

  const renderSubcategoryItem = ({ item }: { item: Subcategory }) => {
    const arabicTitle = item.arabicTitle || categoryArabicMap[item.categoryKey] || null;

    return (
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={() => onSelectSubcategory && onSelectSubcategory(item)}
        className="py-3 px-1"
      >
        <View className="flex-row items-center justify-between">
          <View className="items-center justify-center mr-3 py-1">
            <View className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <View className="w-[1.5px] h-6 bg-[#059669]/40 my-0.5" />
            <View className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
          </View>

          <View className="flex-1 mr-3 justify-center">
            <Text className="text-[15px] text-[#0F172A] tracking-tight leading-snug" variant="semibold">
              {item.title}
            </Text>
            {arabicTitle && (
              <Text
                style={{ fontFamily: "Scheherazade-Bold", fontSize: 15 }}
                className="text-[#0F172A] mt-1 tracking-wide"
              >
                {arabicTitle}
              </Text>
            )}
          </View>

          <Icon name="folder-open-outline" size={22} color="#047857" />
        </View>

        <View className="flex-row items-center justify-center mt-3.5">
          <View className="flex-1 h-[1px] bg-gradient-to-r bg-slate-200" />
          <View className="w-1.5 h-1.5 bg-[#059669] rotate-45 mx-2 opacity-70" />
          <View className="flex-1 h-[1px] bg-slate-200" />
        </View>
      </TouchableOpacity>
    );
  };

  const renderKitabItem = ({ item }: { item: any }) => {
    const englishTitle =
      item.titles?.en || item.title_en || item.title || item.name || "Untitled Kitab";
    const arabicTitle =
      item.titles?.ar || item.title_ar || item.arabic_title || null;

    return (
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={() => onSelectKitab(item)}
        className="py-3 px-1"
      >
        <View className="flex-row items-center justify-between">
          <View className="items-center justify-center mr-3 py-1">
            <View className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <View className="w-[1.5px] h-6 bg-[#059669]/40 my-0.5" />
            <View className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
          </View>

          <View className="flex-1 mr-3 justify-center">
            <Text className="text-[15px] text-[#0F172A] tracking-tight leading-snug" variant="semibold">
              {englishTitle}
            </Text>
            {arabicTitle && (
              <Text
                style={{ fontFamily: "Scheherazade-Bold", fontSize: 15 }}
                className="text-[#0F172A] mt-1 tracking-wide"
              >
                {arabicTitle}
              </Text>
            )}
          </View>

          <Icon name="chevron-right" size={20} color="#94A3B8" />
        </View>

        <View className="flex-row items-center justify-center mt-3.5">
          <View className="flex-1 h-[1px] bg-gradient-to-r bg-slate-200" />
          <View className="w-1.5 h-1.5 bg-[#059669] rotate-45 mx-2 opacity-70" />
          <View className="flex-1 h-[1px] bg-slate-200" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={filteredKitabs}
      keyExtractor={(item, idx) => String(item.id || item._id || idx)}
      renderItem={renderKitabItem}
      ListHeaderComponent={
        subcategories.length > 0 ? (
          <View>
            {subcategories.map((sub) => (
              <View key={sub.categoryKey}>{renderSubcategoryItem({ item: sub })}</View>
            ))}
          </View>
        ) : null
      }
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40, paddingTop: 4, flexGrow: 1 }}
      ListEmptyComponent={
        <View className="items-center justify-center pt-20 px-6">
          <Icon name="book-search-outline" size={36} color="#94A3B8" />
          <Text className="text-base font-semibold text-[#0F172A] text-center mt-3" variant="semibold">
            No Kitabs Found
          </Text>
          <Text className="text-xs text-slate-500 text-center mt-1.5 leading-relaxed px-4">
            {searchQuery
              ? `We couldn't find anything matching "${searchQuery}" in this category.`
              : "There are no kitabs available in this category at the moment."}
          </Text>
        </View>
      }
    />
  );
};
