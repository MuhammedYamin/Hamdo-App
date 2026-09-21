import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  StatusBar,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../../components/TextWrapper";
import dataset from "../../../../data/dataset.json";
import {
  getKitabBookmarks,
  removeKitabBookmarkById,
  KitabBookmark,
} from "../../../../utils/storage";
import { useFocusEffect } from "@react-navigation/native";
import { SystemBars } from 'react-native-edge-to-edge';   // ← add at top

interface Subcategory {
  categoryKey: string;
  title: string;
  subtitle?: string;
  arabicTitle?: string;
}

interface BookmarkNavInfo {
  itemId: string;
  lineIndex: number;
  _bookmarkTs: number;
}

interface KitabListContainerProps {
  categoryKey: string;
  categoryTitle: string;
  searchQuery: string;
  onSelectKitab: (kitab: any, bookmark?: BookmarkNavInfo) => void;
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
  const [bookmarkToRemove, setBookmarkToRemove] = useState<KitabBookmark | null>(
    null,
  );
  const [bookmarks, setBookmarks] = useState<KitabBookmark[]>(() =>
    categoryKey?.toLowerCase().trim() === 'favorites'
      ? getKitabBookmarks()
      : [],
  );


  const isFavorites = categoryKey?.toLowerCase().trim() === "favorites";

  // Reload bookmarks whenever we focus on the Favorites tab
  useFocusEffect(
    useCallback(() => {
      if (isFavorites) {
        setBookmarks(getKitabBookmarks());
      }
    }, [isFavorites]),
  );

  const rawDataset = useMemo(() => {
    if (Array.isArray(dataset)) return dataset;
    return (dataset as any)?.data || (dataset as any)?.kitabs || [];
  }, []);

  const kitabById = useMemo(() => {
    const map: Record<string, any> = {};
    for (const item of rawDataset) {
      const id = String(item?.id || item?._id || "");
      if (id) map[id] = item;
    }
    return map;
  }, [rawDataset]);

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

  // ---------- Data pipeline ----------
  const filteredKitabs = useMemo(() => {
    if (!categoryKey) return [];

    // Favorites mode → return KitabBookmark[]
    if (isFavorites) {
      let list = bookmarks.slice();

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        list = list.filter((b) => {
          const kitab = kitabById[b.kitabId];
          const enTitle = String(
            kitab?.titles?.en ||
              kitab?.title_en ||
              kitab?.title ||
              b.kitabTitle ||
              "",
          ).toLowerCase();
          const arTitle = String(
            kitab?.titles?.ar || kitab?.title_ar || "",
          ).toLowerCase();
          const preview = String(b.preview || "").toLowerCase();
          return (
            enTitle.includes(q) ||
            arTitle.includes(q) ||
            preview.includes(q)
          );
        });
      }
      return list;
    }

    // Normal mode → return kitab objects (unchanged)
    const targetKey = String(categoryKey).toLowerCase().trim();
    let result: any[] = rawDataset.filter((item: any) => {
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
        const val = String(item.category || item.category_id)
          .toLowerCase()
          .trim();
        matchesCategory = val === targetKey;
      }
      return matchesCategory;
    });

    if (subcategories.length > 0) {
      result = result.filter((item: any) => {
        const title = (
          item.titles?.en ||
          item.title_en ||
          item.title ||
          item.name ||
          ""
        ).toLowerCase();
        return !subcategories.some((sub) =>
          title.includes(sub.title.toLowerCase()),
        );
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((item: any) => {
        const enTitle = String(
          item.titles?.en ||
            item.title_en ||
            item.title ||
            item.name ||
            "",
        ).toLowerCase();
        const arTitle = String(
          item.titles?.ar || item.title_ar || item.arabic_title || "",
        ).toLowerCase();
        return enTitle.includes(q) || arTitle.includes(q);
      });
    }

    return result;
  }, [
    categoryKey,
    searchQuery,
    rawDataset,
    subcategories,
    isFavorites,
    bookmarks,
    kitabById,
  ]);

  // ---------- Remove handler ----------
  const handleConfirmRemove = useCallback(() => {
    if (!bookmarkToRemove) return;
    const next = removeKitabBookmarkById(bookmarkToRemove.id);
    setBookmarks(next);
    setBookmarkToRemove(null);
  }, [bookmarkToRemove]);

  // ---------- Row press ----------
  const handleBookmarkPress = useCallback(
    (b: KitabBookmark) => {
      const kitab = kitabById[b.kitabId];
      if (!kitab) return; // kitab no longer in dataset
      onSelectKitab(kitab, {
        itemId: b.itemId,
        lineIndex: b.lineIndex,
        _bookmarkTs: Date.now(),
      });
    },
    [kitabById, onSelectKitab],
  );

  // ---------- Subcategory row (unchanged) ----------
  const renderSubcategoryItem = ({ item }: { item: Subcategory }) => {
    const arabicTitle =
      item.arabicTitle || categoryArabicMap[item.categoryKey] || null;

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
            <Text
              className="text-[15px] text-[#0F172A] tracking-tight leading-snug"
              variant="semibold"
            >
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

  // ---------- Kitab row (normal mode) ----------
  const renderKitabItem = ({ item }: { item: any }) => {
    const englishTitle =
      item.titles?.en ||
      item.title_en ||
      item.title ||
      item.name ||
      "Untitled Kitab";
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
            <Text
              className="text-[15px] text-[#0F172A] tracking-tight leading-snug"
              variant="semibold"
            >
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
          <View className="flex-1 h-[1px] bg-slate-200" />
          <View className="w-1.5 h-1.5 bg-[#059669] rotate-45 mx-2 opacity-70" />
          <View className="flex-1 h-[1px] bg-slate-200" />
        </View>
      </TouchableOpacity>
    );
  };

  // ---------- Bookmark row (favorites mode) ----------
  const renderBookmarkItem = ({ item: b }: { item: KitabBookmark }) => {
    const kitab = kitabById[b.kitabId];
    const kitabTitle =
      kitab?.titles?.en ||
      kitab?.title_en ||
      kitab?.title ||
      b.kitabTitle ||
      "Kitab";

    return (
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={() => handleBookmarkPress(b)}
        className="py-3.5 px-1"
      >
        <View className="flex-row items-start">
          {/* Left: delete */}
          <TouchableOpacity
            activeOpacity={0.6}
            onPress={(e) => {
              e.stopPropagation();
              setBookmarkToRemove(b);
            }}
            className="p-2.5 bg-red-50 rounded-full mr-3 mt-0.5"
          >
            <Icon name="bookmark-remove-outline" size={20} color="#EF4444" />
          </TouchableOpacity>

          {/* Middle: kitab title + preview + date */}
          <View className="flex-1 justify-center">
            <Text
              className="text-[13px] text-slate-500 tracking-tight leading-snug"
              variant="semibold"
              numberOfLines={1}
            >
              {kitabTitle}
            </Text>

            <Text
              numberOfLines={2}
              style={{
                fontFamily: "Sakkal",
                fontSize: 24,
                lineHeight: 28,
                textAlign: "right",
                writingDirection: "rtl",
                color: "#0F172A",
                marginTop: 4,
              }}
            >
              {b.preview || "—"}
            </Text>

            <Text
              style={{
                textAlign: "right",
                fontSize: 10,
                letterSpacing: 0.4,
                color: "#94A3B8",
                marginTop: 6,
              }}
            >
              {new Date(b.createdAt).toLocaleString()}
            </Text>
          </View>

          {/* Right: chevron */}
          <Icon
            name="chevron-right"
            size={20}
            color="#94A3B8"
            style={{ marginTop: 6, marginLeft: 6 }}
          />
        </View>

        {/* Divider */}
        <View className="flex-row items-center justify-center mt-3.5">
          <View className="flex-1 h-[1px] bg-slate-200" />
          <View className="w-1.5 h-1.5 bg-[#059669] rotate-45 mx-2 opacity-70" />
          <View className="flex-1 h-[1px] bg-slate-200" />
        </View>
      </TouchableOpacity>
    );
  };

  // ---------- Choose renderer per mode ----------
  const renderItem = ({ item }: { item: any }) =>
    isFavorites
      ? renderBookmarkItem({ item: item as KitabBookmark })
      : renderKitabItem({ item });

  return (
    <>
      <FlatList
        data={filteredKitabs as any[]}
        keyExtractor={(item: any, idx) =>
          isFavorites
            ? String(item.id || idx)
            : String(item.id || item._id || idx)
        }
        renderItem={renderItem}
        ListHeaderComponent={
          subcategories.length > 0 ? (
            <View>
              {subcategories.map((sub) => (
                <View key={sub.categoryKey}>
                  {renderSubcategoryItem({ item: sub })}
                </View>
              ))}
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 4, flexGrow: 1 }}
        ListEmptyComponent={
          <View className="items-center justify-center pt-20 px-6">
            <Icon
              name={isFavorites ? "bookmark-outline" : "book-search-outline"}
              size={36}
              color="#94A3B8"
            />
            <Text
              className="text-base font-semibold text-[#0F172A] text-center mt-3"
              variant="semibold"
            >
              {isFavorites ? "No Bookmarks Saved" : "No Kitabs Found"}
            </Text>
            <Text className="text-xs text-slate-500 text-center mt-1.5 leading-relaxed px-4">
              {isFavorites
                ? "Long-press any line inside a Kitab to bookmark it and pick up where you left off."
                : searchQuery
                  ? `We couldn't find anything matching "${searchQuery}" in this category.`
                  : "There are no kitabs available in this category at the moment."}
            </Text>
          </View>
        }
      />

      {/* ---------- Remove Confirmation Modal ---------- */}
      <Modal
        visible={!!bookmarkToRemove}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setBookmarkToRemove(null)}
      >

        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <SystemBars style="light" />
          <View className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 items-center">
            <Text
              className="text-xl text-red-600 text-center pt-2"
              variant="bold"
            >
              Remove Bookmark?
            </Text>

            <Text className="text-sm text-slate-600 text-center mt-3 leading-relaxed px-2">
              This line will no longer be bookmarked.
            </Text>

            {bookmarkToRemove?.preview ? (
              <View className="w-full mt-4 px-4 py-3  rounded-2xl border ">
                <Text
                  numberOfLines={3}
                  style={{
                    fontFamily: "Sakkal",
                    fontSize: 22,
                    lineHeight: 26,
                    textAlign: "right",
                    writingDirection: "rtl",
                    color: "#334155",
                  }}
                >
                  {bookmarkToRemove.preview}
                </Text>
              </View>
            ) : null}

            <View className="flex-row items-center justify-between w-full mt-7 gap-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setBookmarkToRemove(null)}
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
