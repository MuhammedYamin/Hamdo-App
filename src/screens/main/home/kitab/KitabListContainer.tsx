import React, { useMemo, useState, useCallback  } from "react";
import { View, FlatList, TouchableOpacity, Modal, StatusBar } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../../components/TextWrapper";
import dataset from "../../../../data/dataset.json";
import { getFavoriteKitabs, toggleFavoriteKitab } from "../../../../utils/storage";
import { useFocusEffect } from "@react-navigation/native";

interface Subcategory {
  categoryKey: string;
  title: string;
  subtitle?: string;
  arabicTitle?: string;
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
  const [selectedKitabToRemove, setSelectedKitabToRemove] = useState<any | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    if (categoryKey?.toLowerCase().trim() === "favorites") {
      return getFavoriteKitabs().map((f) => String(f.kitabId));
    }
    return [];
  });

  const isFavorites = categoryKey?.toLowerCase().trim() === "favorites";

  useFocusEffect(
    useCallback(() => {
      if (isFavorites) {
        const favs = getFavoriteKitabs();
        setFavoriteIds(favs.map((f) => String(f.kitabId)));
      }
    }, [isFavorites])
  );


  const rawDataset = useMemo(() => {
    if (Array.isArray(dataset)) return dataset;
    return (dataset as any)?.data || (dataset as any)?.kitabs || [];
  }, []);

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
    let result: any[] = [];

    if (targetKey === "favorites") {
      const favSet = new Set(favoriteIds);
      result = rawDataset.filter((item: any) => {
        const id = String(item.id || item._id);
        return favSet.has(id);
      });
    } else {
      result = rawDataset.filter((item: any) => {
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
    }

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
  }, [categoryKey, searchQuery, rawDataset, subcategories, favoriteIds]);

  const handleConfirmRemove = useCallback(() => {
    if (!selectedKitabToRemove) return;

    const itemId = String(selectedKitabToRemove.id || selectedKitabToRemove._id);
    const title =
      selectedKitabToRemove.titles?.en ||
      selectedKitabToRemove.title_en ||
      selectedKitabToRemove.title ||
      "Untitled";

    // FIX 1: Pass object to toggleFavoriteKitab matching storage interface
    toggleFavoriteKitab({
      kitabId: itemId,
      kitabTitle: title,
    });

    // FIX 2: Immediately remove from UI state
    setFavoriteIds((prev) => prev.filter((id) => id !== itemId));

    // Dismiss modal
    setSelectedKitabToRemove(null);
  }, [selectedKitabToRemove]);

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
          <View className="flex-1 h-[1px] bg-slate-200" />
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

          {/* Right Action Section with gap spacing */}
          <View className="flex-row items-center gap-2">
            {isFavorites && (
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={(e) => {
                  e.stopPropagation();
                  setSelectedKitabToRemove(item);
                }}
                className="p-2.5 bg-red-50 rounded-full"
              >
                <Icon name="star-remove-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            )}
            <Icon name="chevron-right" size={20} color="#94A3B8" />
          </View>
        </View>

        <View className="flex-row items-center justify-center mt-3.5">
          <View className="flex-1 h-[1px] bg-slate-200" />
          <View className="w-1.5 h-1.5 bg-[#059669] rotate-45 mx-2 opacity-70" />
          <View className="flex-1 h-[1px] bg-slate-200" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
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
            <Icon name={isFavorites ? "star-outline" : "book-search-outline"} size={36} color="#94A3B8" />
            <Text className="text-base font-semibold text-[#0F172A] text-center mt-3" variant="semibold">
              {isFavorites ? "No Favorite Kitabs Saved" : "No Kitabs Found"}
            </Text>
            <Text className="text-xs text-slate-500 text-center mt-1.5 leading-relaxed px-4">
              {isFavorites
                ? "Tap the star icon in the Kitab reader screen to save your favorites here."
                : searchQuery
                ? `We couldn't find anything matching "${searchQuery}" in this category.`
                : "There are no kitabs available in this category at the moment."}
            </Text>
          </View>
        }
      />

      {/* Light-themed Confirmation Modal */}
      <Modal
        visible={!!selectedKitabToRemove}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedKitabToRemove(null)}
      >
        {/* Hide status bar when modal is active */}
        <StatusBar hidden={!!selectedKitabToRemove} />

        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 items-center">
            <Text className="text-xl text-red-600 text-center pt-2" variant="bold">
              Remove Favorite?
            </Text>

            <Text className="text-sm text-slate-600 text-center mt-3 leading-relaxed px-2">
              Are you sure you want to remove{" "}
              <Text className="text-[#0F172A]" variant="semibold">
                "{selectedKitabToRemove?.titles?.en || selectedKitabToRemove?.title_en || selectedKitabToRemove?.title || "this kitab"}"
              </Text>{" "}
              from your saved favorites list?
            </Text>

            <View className="flex-row items-center justify-between w-full mt-7 gap-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSelectedKitabToRemove(null)}
                className="flex-1 py-3.5 bg-slate-100 rounded-2xl items-center border border-slate-200"
              >
                <Text className="text-base text-slate-700" variant="semibold">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleConfirmRemove}
                className="flex-1 py-3.5 bg-red-500 rounded-2xl items-center shadow-md shadow-red-200"
              >
                <Text className="text-base text-white" variant="bold">
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};
