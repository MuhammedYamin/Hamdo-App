import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  RefreshControl,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { FlashList } from "@shopify/flash-list";

import {
  BRAND_GREEN,
  GRID_GAP,
  GRID_H_PADDING,
  IlmEmptyState,
  IlmErrorState,
  IlmFeaturedCard,
  IlmFilterDropdown,
  IlmGridCard,
  IlmLoadingState,
  IlmSearchFilterRow,
} from "../../../../components/ilm";
import { useIlmCategories } from "../../../../hooks/useIlmCategories";
import { useIlmArticles } from "../../../../hooks/useIlmArticles";
import type { IlmArticleListItem } from "../../../../types/ilm.types";
import type { IlmStackParamList } from "../../../../navigation/types";
import { detectTitleLanguage } from "../../../../utils/detectTitleLanguage";

type Nav = NativeStackNavigationProp<IlmStackParamList, "IlmHome">;

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

const IlmHomeScreen = () => {
  const navigation = useNavigation<Nav>();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [dropdownAnchor, setDropdownAnchor] = useState({ top: 0, right: 0 });
  const filterButtonRef = useRef<View>(null);

  const { categories } = useIlmCategories();
  const {
    articles,
    isLoading: articlesLoading,
    isError: articlesError,
    refetch: refetchArticles,
  } = useIlmArticles({
    category: selectedCategory ?? undefined,
    limit: 100,
  });

  const triggerHaptic = useCallback((type: "light" | "medium" = "light") => {
    ReactNativeHapticFeedback.trigger(
      type === "light" ? "impactLight" : "impactMedium",
      { enableVibrateFallback: true, ignoreAndroidSystemSettings: false },
    );
  }, []);

  const visibleArticles = useMemo(() => {
    let list = articles;

    // Text search
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.excerpt ?? "").toLowerCase().includes(q) ||
          (a.subtitle ?? "").toLowerCase().includes(q),
      );
    }

    // Language filter — client-side, based on detected title script
    if (selectedLanguages.length > 0) {
      list = list.filter((a) =>
        selectedLanguages.includes(detectTitleLanguage(a.title)),
      );
    }

    return list;
  }, [articles, searchQuery, selectedLanguages]);

  const isSearching = searchQuery.trim().length > 0;

  const featuredArticle = useMemo(
    () => (isSearching ? undefined : visibleArticles.find((a) => a.isFeatured)),
    [visibleArticles, isSearching],
  );

  const regularArticles = useMemo(
    () =>
      isSearching
        ? visibleArticles
        : visibleArticles.filter((a) => !a.isFeatured),
    [visibleArticles, isSearching],
  );

  const showFullSkeleton = articlesLoading && articles.length === 0;
  const activeFilterCount =
    (selectedCategory ? 1 : 0) + selectedLanguages.length;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetchArticles();
    } catch {
      /* react-query handles errors */
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchArticles]);

  const handleApplyFilters = useCallback(
    (category: string | null, languages: string[]) => {
      setSelectedCategory(category);
      setSelectedLanguages(languages);
    },
    [],
  );

  const handleArticlePress = useCallback(
    (article: IlmArticleListItem) => {
      triggerHaptic("medium");
      navigation.navigate("IlmReader", { slug: article.slug });
    },
    [navigation, triggerHaptic],
  );

  const handleBack = useCallback(() => {
    triggerHaptic("light");
    requestAnimationFrame(() => navigation.goBack());
  }, [navigation, triggerHaptic]);

  const openFilter = useCallback(() => {
    triggerHaptic("light");
    filterButtonRef.current?.measureInWindow((x, y, w, h) => {
      setDropdownAnchor({ top: y + h + 8, right: SCREEN_WIDTH - (x + w) });
      setFilterVisible(true);
    });
  }, [triggerHaptic]);

  const closeFilter = useCallback(() => setFilterVisible(false), []);

  const clearSearch = useCallback(() => {
    triggerHaptic("light");
    setSearchQuery("");
  }, [triggerHaptic]);

  const dropdownWidth = Math.min(320, SCREEN_WIDTH - 32);

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]}
        locations={[0, 0.1, 0.4, 0.6]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: SCREEN_HEIGHT * 0.4,
        }}
      />

      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 24,
            marginBottom: 20,
          }}
        >
          <TouchableOpacity
            onPress={handleBack}
            style={{
              width: 40,
              height: 40,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "rgba(255, 255, 255, 0.65)",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="arrow-left" size={22} color="black" />
          </TouchableOpacity>
          <View style={{ width: 40 }} />
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            overflow: "hidden",
          }}
        >
          <IlmSearchFilterRow
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={clearSearch}
            onOpenFilter={openFilter}
            activeFilterCount={activeFilterCount}
            filterButtonRef={filterButtonRef}
          />

          <FlashList
            data={regularArticles}
            keyExtractor={(item) => item.id}
            numColumns={2}
            masonry
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: GRID_H_PADDING - GRID_GAP / 2,
              paddingTop: 4,
              paddingBottom: 48,
            }}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={BRAND_GREEN}
                colors={[BRAND_GREEN]}
              />
            }
            ListHeaderComponent={
              <View>
                {showFullSkeleton ? <IlmLoadingState /> : null}
                {articlesError && !showFullSkeleton ? (
                  <IlmErrorState onRetry={handleRefresh} />
                ) : null}
                {featuredArticle && !showFullSkeleton && !articlesError ? (
                  <IlmFeaturedCard
                    article={featuredArticle}
                    onPress={() => handleArticlePress(featuredArticle)}
                  />
                ) : null}
              </View>
            }
            ListEmptyComponent={
              !showFullSkeleton && !articlesError ? (
                <IlmEmptyState isSearching={isSearching} />
              ) : null
            }
            renderItem={({ item }) => (
              <View
                style={{
                  paddingHorizontal: GRID_GAP / 2,
                  paddingBottom: GRID_GAP,
                }}
              >
                <IlmGridCard
                  article={item}
                  onPress={() => handleArticlePress(item)}
                />
              </View>
            )}
          />
        </View>
      </SafeAreaView>

      <IlmFilterDropdown
        visible={filterVisible}
        onClose={closeFilter}
        anchor={dropdownAnchor}
        dropdownWidth={dropdownWidth}
        categories={categories}
        selectedCategory={selectedCategory}
        selectedLanguages={selectedLanguages}
        onApply={handleApplyFilters}
      />
    </View>
  );
};

export default IlmHomeScreen;
