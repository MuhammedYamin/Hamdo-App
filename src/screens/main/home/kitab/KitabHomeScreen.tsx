import React, { useState, useCallback, useEffect, useRef, useMemo } from "react";
import {
  View,
  Dimensions,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ImageBackground,
  BackHandler,
  Animated,
  Pressable
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../../../../components/TextWrapper";
import { KitabListContainer } from "./KitabListContainer";
import dataset from "../../../../data/dataset.json";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");
const NUM_COLUMNS = 3;
const HORIZONTAL_PADDING = 20;
const GAP = 6;
const AVAILABLE_WIDTH = SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - GAP * (NUM_COLUMNS - 1);
const CARD_WIDTH = AVAILABLE_WIDTH / NUM_COLUMNS;
const CARD_HEIGHT = CARD_WIDTH * 0.9;
const BG_IMAGE = require("../../../../../assets/images/ziker_bg.webp");
const KITAB_HEADER_ICON = require("../../../../../assets/images/icons/kitab-arabic-text.webp");

export interface CategoryItem {
  id: string;
  categoryKey: string;
  title: string;
  subtitle: string;
  iconName?: string;
  isPlaceholder?: boolean;
}

const CATEGORIES: CategoryItem[] = [
  { id: "0", categoryKey: "favorites", title: "Favorites", subtitle: "Your Saved Kitabs", iconName: "star" },
  { id: "1", categoryKey: "aurad", title: "Awrad", subtitle: "Daily Litanies" },
  { id: "2", categoryKey: "swalath", title: "Swalath", subtitle: "Salutations upon Habeeb ﷺ" },
  { id: "3", categoryKey: "baith", title: "Baith", subtitle: "Devotional Verses" },
  { id: "4", categoryKey: "dalailul_khairath", title: "Dalailul Khairat", subtitle: "Blessings Book" },
  { id: "5", categoryKey: "dhikr", title: "Dhikr", subtitle: "Remembrances" },
  { id: "6", categoryKey: "dua", title: "Dua", subtitle: "Supplications" },
  { id: "7", categoryKey: "jalsa", title: "Jalsa", subtitle: "Gatherings" },
  { id: "8", categoryKey: "mala", title: "Mala", subtitle: "Eulogies" },
  { id: "9", categoryKey: "mawlid", title: "Mawlid", subtitle: "Prophetic Seera" },
  { id: "10", categoryKey: "qaseeda", title: "Qaseeda", subtitle: "Odes & Poems" },
  { id: "11", categoryKey: "ratheeb", title: "Ratheeb", subtitle: "Litanies & Ratheebs" },
  { id: "12", categoryKey: "vaseelathul_ibad", title: "Vaseelathul Ibad", subtitle: "Means of Devotion" },
  { id: "13", categoryKey: "prayer", title: "Prayer", subtitle: "Salah & Guides" },
  { id: "14", categoryKey: "etiquettes", title: "Etiquettes", subtitle: "Manners & Life" },
];

const SUBCATEGORY_MAP: Record<string, { categoryKey: string; title: string; subtitle?: string }[]> = {
  aurad: [
    { categoryKey: "dalailul_khairath", title: "Dalailul Khairat", subtitle: "Daily Dalail" },
    { categoryKey: "vaseelathul_ibad", title: "Vaseelathul Ibad", subtitle: "Daily Wird" },
  ],
};

type NavState =
  | { type: "grid" }
  | { type: "kitabList"; category: CategoryItem };

export default function KitabHomeScreen() {
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState("");
  const [navStack, setNavStack] = useState<NavState[]>([{ type: "grid" }]);
  const inputRef = useRef<TextInput>(null);

  // Lock rapid clicks during animation transition
  const isAnimatingRef = useRef(false);

  // Track active index using Animated.Value
  const stackAnim = useRef(new Animated.Value(0)).current;

  const rawDataset = useMemo(() => {
    if (Array.isArray(dataset)) return dataset;
    return (dataset as any)?.data || (dataset as any)?.kitabs || [];
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return rawDataset.filter((item: any) => {
      const en = String(
        item.titles?.en || item.title_en || item.title || item.name || ""
      ).toLowerCase();
      const ar = String(
        item.titles?.ar || item.title_ar || item.arabic_title || ""
      ).toLowerCase();
      return en.includes(q) || ar.includes(q);
    });
  }, [searchQuery, rawDataset]);

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight", {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  const pushState = useCallback(
    (state: NavState) => {
      if (isAnimatingRef.current) return;
      isAnimatingRef.current = true;

      setSearchQuery("");
      const nextStack = [...navStack, state];
      const nextIndex = nextStack.length - 1;

      // Update state first so next view mounts, then slide to it
      setNavStack(nextStack);

      Animated.timing(stackAnim, {
        toValue: nextIndex,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          isAnimatingRef.current = false;
        }
      });
    },
    [navStack, stackAnim]
  );

  const popState = useCallback(() => {
    if (navStack.length <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    triggerHaptic();
    setSearchQuery("");

    const prevIndex = navStack.length - 2;

    Animated.timing(stackAnim, {
      toValue: prevIndex,
      duration: 250,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setNavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
        isAnimatingRef.current = false;
      }
    });
  }, [navStack.length, stackAnim, triggerHaptic]);

  const handleCategoryPress = useCallback(
    (item: CategoryItem) => {
      triggerHaptic();
      pushState({ type: "kitabList", category: item });
    },
    [triggerHaptic, pushState]
  );

  const handleSubcategoryPress = useCallback(
    (sub: { categoryKey: string; title: string; subtitle?: string }) => {
      triggerHaptic();
      const subCategoryItem: CategoryItem = {
        id: sub.categoryKey,
        categoryKey: sub.categoryKey,
        title: sub.title,
        subtitle: sub.subtitle || "",
      };
      pushState({ type: "kitabList", category: subCategoryItem });
    },
    [triggerHaptic, pushState]
  );

  useEffect(() => {
    const onBackPress = () => {
      if (navStack.length > 1) {
        popState();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => backHandler.remove();
  }, [navStack, popState]);

  const handleTopBackPress = useCallback(() => {
    if (navStack.length > 1) {
      popState();
    } else {
      triggerHaptic();
      navigation.goBack();
    }
  }, [navStack, popState, triggerHaptic, navigation]);

  const handleKitabSelect = useCallback(
    (
      kitab: any,
      bookmark?: { itemId: string; lineIndex: number; _bookmarkTs: number },
    ) => {
      triggerHaptic();
      const englishTitle =
        kitab.titles?.en ||
        kitab.title_en ||
        kitab.title ||
        kitab.name ||
        "Untitled Kitab";
      const arabicTitle =
        kitab.titles?.ar || kitab.title_ar || kitab.arabic_title || null;

      navigation.navigate("KitabReader", {
        kitabId: kitab.id || kitab._id,
        title: englishTitle,
        arabicTitle: arabicTitle,
        // Forward only when present — reader treats absent as "open at top"
        bookmarkItemId: bookmark?.itemId,
        bookmarkLineIndex: bookmark?.lineIndex,
        _bookmarkTs: bookmark?._bookmarkTs,
      });
    },
    [triggerHaptic, navigation],
  );

  const filteredCategories = CATEGORIES.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getFormattedData = (data: CategoryItem[]) => {
    const totalItems = data.length;
    const itemsInLastRow = totalItems % NUM_COLUMNS;
    if (itemsInLastRow === 0) return data;
    const dummyNeeded = NUM_COLUMNS - itemsInLastRow;
    const formattedData = [...data];
    for (let i = 0; i < dummyNeeded; i++) {
      formattedData.push({
        id: `empty-${i}`,
        categoryKey: "",
        title: "",
        subtitle: "",
        isPlaceholder: true,
      });
    }
    return formattedData;
  };

  const renderSearchResultItem = ({ item }: { item: any }) => {
    const englishTitle =
      item.titles?.en || item.title_en || item.title || item.name || "Untitled Kitab";
    const arabicTitle =
      item.titles?.ar || item.title_ar || item.arabic_title || null;
    return (
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={() => handleKitabSelect(item)}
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
              <Text style={{ fontFamily: "Scheherazade-Bold", fontSize: 15 }} className="text-[#0F172A] mt-1 tracking-wide">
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

  const renderCategoryCard = ({ item }: { item: CategoryItem }) => {
    if (item.isPlaceholder) {
      return <View style={{ width: CARD_WIDTH, height: CARD_HEIGHT, margin: GAP / 2 }} />;
    }
    const isFavorites = item.categoryKey === "favorites";
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => handleCategoryPress(item)}
        style={{ width: CARD_WIDTH, height: CARD_HEIGHT, margin: GAP / 2 }}
      >
        <ImageBackground
          source={require("../../../../../assets/images/awrad-frame1.webp")}
          resizeMode="stretch"
          className="flex-1 items-center justify-center p-2"
        >
          <View className="items-center px-1 justify-center">
            {isFavorites ? (
              <View className="items-center">
                <Icon name="star" size={24} color="#FFD700" style={{ marginBottom: 2 }} />
                <Text className="text-base text-[#1C2A1E] text-center tracking-tight leading-tight" variant="semibold" numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
            ) : (
              <Text className="text-lg text-[#1C2A1E] text-center tracking-tight leading-tight" variant="semibold" numberOfLines={2}>
                {item.title}
              </Text>
            )}
            <Text className="text-[10px] text-stone-800 text-center mt-0.5" variant="medium" numberOfLines={2}>
              {item.subtitle}
            </Text>
          </View>
        </ImageBackground>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-[#121212]">
      <LinearGradient
      colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
        locations={[0, 0.2, 0.42, 0.66]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.1, y: 1 }}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: SCREEN_HEIGHT * 0.4
        }}
      />

      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <View className="relative flex-row items-center justify-between px-6 mb-10 mt-5 h-16">
          <TouchableOpacity
            onPress={handleTopBackPress}
            style={{
              width: 40,
              height: 40,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.65)",
              shadowColor: "#000000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="arrow-left" size={22} color="black" />
          </TouchableOpacity>
          <View className="absolute left-0 right-0 items-center justify-center pointer-events-none">
            <Image
              source={KITAB_HEADER_ICON}
              style={{ width: 280, height: 110, tintColor: "#000000" }}
              resizeMode="contain"
            />
          </View>
          <View className="w-10" />
        </View>

        <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden shadow-2xl">
          <ImageBackground source={BG_IMAGE} resizeMode="cover" className="flex-1 w-full">
            <View style={{ paddingHorizontal: HORIZONTAL_PADDING, paddingTop: 20, flex: 1 }}>
              {/* Search Bar */}
              <Pressable
                  onPress={() => inputRef.current?.focus()}
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 40,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    marginBottom: 16,
                    shadowColor: "#047857",
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.07,
                    shadowRadius: 20,
                    elevation: 5,
                    borderWidth: 1,
                    borderColor: "#F3F4F6",
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={{
                        backgroundColor: "#ECFDF5",
                        padding: 8,
                        borderRadius: 40,
                      }}
                    >
                      <Icon name="magnify" size={20} color="#059669" />
                    </View>

                    <TextInput
                      ref={inputRef}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Search all kitabs..."
                      placeholderTextColor="#9CA3AF"
                      style={{
                        flex: 1,
                        marginLeft: 12,
                        paddingVertical: 4, // Ensures the input target fills vertical space
                        fontSize: 13,
                        fontWeight: "500",
                        color: "#1F2937",
                      }}
                    />

                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => {
                          triggerHaptic();
                          setSearchQuery("");
                        }}
                        style={{ padding: 4 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Icon name="close-circle" size={18} color="#9CA3AF" />
                      </TouchableOpacity>
                    )}
                  </View>
                </Pressable>

              {/* Content Area */}
              <View style={{ flex: 1 }}>
                {searchQuery.trim() !== "" ? (
                  <FlatList
                    data={searchResults}
                    keyExtractor={(item, idx) => String(item.id || item._id || idx)}
                    renderItem={renderSearchResultItem}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 40, paddingTop: 8, flexGrow: 1 }}
                    ListHeaderComponent={
                      <Text className="text-lg text-[#1F2937] mb-3" variant="bold">
                        Search Results ({searchResults.length})
                      </Text>
                    }
                    ListEmptyComponent={
                      <View className="items-center justify-center pt-20 px-6">
                        <Icon name="book-search-outline" size={36} color="#94A3B8" />
                        <Text className="text-base font-semibold text-[#0F172A] text-center mt-3" variant="semibold">
                          No Kitabs Found
                        </Text>
                        <Text className="text-xs text-slate-500 text-center mt-1.5 leading-relaxed px-4">
                          We couldn't find anything matching "{searchQuery}".
                        </Text>
                      </View>
                    }
                  />
                ) : (
                  <View style={{ flex: 1, position: "relative" }}>
                    {navStack.map((state, index) => {
                      const isCurrent = index === navStack.length - 1;

                      const translateX = stackAnim.interpolate({
                        inputRange: [index - 1, index, index + 1],
                        outputRange: [SCREEN_WIDTH, 0, -SCREEN_WIDTH],
                        extrapolate: "clamp",
                      });

                      return (
                        <Animated.View
                          key={state.type === "grid" ? "grid-layer" : `${state.category.categoryKey}-${index}`}
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: 0,
                            right: 0,
                            transform: [{ translateX }],
                          }}
                          pointerEvents={isCurrent ? "auto" : "none"}
                        >
                          {state.type === "grid" ? (
                            <FlatList
                              data={getFormattedData(filteredCategories)}
                              keyExtractor={(item) => item.id}
                              renderItem={renderCategoryCard}
                              numColumns={NUM_COLUMNS}
                              showsVerticalScrollIndicator={false}
                              contentContainerStyle={{ paddingBottom: 40, flexGrow: 1 }}
                            />
                          ) : (
                            <>
                              <View style={{ marginBottom: 12, paddingHorizontal: 4 }}>
                                <Text className="text-lg text-[#1F2937]" variant="bold">
                                  {state.category.title}
                                </Text>
                              </View>
                              <KitabListContainer
                                key={state.category.categoryKey}
                                categoryKey={state.category.categoryKey}
                                categoryTitle={state.category.title}
                                searchQuery=""
                                onSelectKitab={handleKitabSelect}
                                subcategories={SUBCATEGORY_MAP[state.category.categoryKey] || []}
                                onSelectSubcategory={handleSubcategoryPress}
                              />
                            </>
                          )}
                        </Animated.View>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          </ImageBackground>
        </View>
      </SafeAreaView>
    </View>
  );
}
