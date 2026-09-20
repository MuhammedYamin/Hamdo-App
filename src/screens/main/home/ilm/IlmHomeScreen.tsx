import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
  View,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Image,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Modal,
  Pressable,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../../../../components/TextWrapper";
import { useIlmCategories } from "../../../../hooks/useIlmCategories";
import { useIlmArticles } from "../../../../hooks/useIlmArticles";
import type {
  IlmArticleListItem,
  IlmCategory,
} from "../../../../types/ilm.types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { IlmStackParamList } from "../../../../navigation/types";

// ─── Constants ───
type Nav = NativeStackNavigationProp<IlmStackParamList, "IlmHome">;

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");
const BRAND_GREEN = "#2E7D32";
const DEFAULT_CATEGORY_COLOR = BRAND_GREEN;

const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "ml", label: "മലയാളം" },
  { code: "kn", label: "ಕನ್ನಡ" },
];

// ─────────────────────────────────────────────
// CATEGORY CHIP
// ─────────────────────────────────────────────
interface CategoryChipProps {
  label: string;
  icon?: string;
  color?: string;
  active: boolean;
  count?: number;
  onPress: () => void;
}

const CategoryChip = ({
  label,
  icon,
  color = DEFAULT_CATEGORY_COLOR,
  active,
  count,
  onPress,
}: CategoryChipProps) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      className="flex-row items-center rounded-full px-3.5 py-2"
      style={{
        backgroundColor: active ? color : "#F5F7F6",
        borderWidth: 1,
        borderColor: active ? color : "#E8ECEA",
      }}
    >
      {icon && (
        <Icon
          name={icon}
          size={14}
          color={active ? "#FFFFFF" : color}
          style={{ marginRight: 6 }}
        />
      )}
      <Text
        className={`text-[12.5px] font-semibold ${
          active ? "text-white" : "text-gray-800"
        }`}
        style={{ includeFontPadding: false, lineHeight: 16 }}
      >
        {label}
      </Text>
      {typeof count === "number" && count > 0 && (
        <View
          className={`ml-2 px-1.5 rounded-full items-center justify-center ${
            active ? "bg-white/25" : "bg-gray-200"
          }`}
          style={{ height: 16, minWidth: 16 }}
        >
          <Text
            className={`text-[10px] font-bold ${
              active ? "text-white" : "text-gray-600"
            }`}
            style={{ includeFontPadding: false, lineHeight: 12 }}
          >
            {count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};
// ─────────────────────────────────────────────
// SEARCH + FILTER ROW (top of white sheet)
// ─────────────────────────────────────────────
interface SearchFilterRowProps {
  value: string;
  onChangeText: (t: string) => void;
  onClear: () => void;
  onOpenFilter: () => void;
  activeFilterCount: number;
  filterButtonRef: React.RefObject<View | null>;
}

const SearchFilterRow = ({
  value,
  onChangeText,
  onClear,
  onOpenFilter,
  activeFilterCount,
  filterButtonRef,
}: SearchFilterRowProps) => {
  const inputRef = useRef<TextInput>(null);

  return (
    <View
      className="flex-row items-center px-6 pt-5 pb-4"
      style={{ gap: 10 }}
    >
      {/* ── Search Bar ── */}
      <Pressable
        onPress={() => inputRef.current?.focus()}
        style={{
          flex: 1,
          backgroundColor: "#FFFFFF",
          borderRadius: 40,
          paddingHorizontal: 12,
          paddingVertical: 10,
          shadowColor: BRAND_GREEN,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.1,
          shadowRadius: 20,
          elevation: 5,
          borderWidth: 1,
          borderColor: "#F3F4F6",
        }}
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

          {value.length > 0 && (
            <TouchableOpacity
              onPress={onClear}
              style={{ padding: 4 }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </Pressable>

      {/* ── Filter Button (3D raised, matching) ── */}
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
            backgroundColor: "#FFFFFF",
            shadowColor: BRAND_GREEN,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.1,
            shadowRadius: 20,
            elevation: 5,
            borderWidth: 1,
            borderColor: "#F3F4F6",
          }}
        >
          <Icon name="tune-variant" size={22} color={BRAND_GREEN} />

          {activeFilterCount > 0 && (
            <View
              className="absolute rounded-full items-center justify-center"
              style={{
                top: -2,
                right: -2,
                backgroundColor: "#E53935",
                minWidth: 20,
                height: 20,
                paddingHorizontal: 5,
                borderWidth: 2,
                borderColor: "#FFFFFF",
              }}
            >
              <Text
                className="text-white text-[10.5px] font-bold"
                style={{ includeFontPadding: false, lineHeight: 13 }}
              >
                {activeFilterCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};
// ─────────────────────────────────────────────
// FILTER DROPDOWN
// ─────────────────────────────────────────────
interface FilterDropdownProps {
  visible: boolean;
  onClose: () => void;
  anchor: { top: number; right: number };
  categories: IlmCategory[];
  selectedCategory: string | null;
  selectedLanguages: string[];
  onApply: (category: string | null, languages: string[]) => void;
}

const FilterDropdown = ({
  visible,
  onClose,
  anchor,
  categories,
  selectedCategory,
  selectedLanguages,
  onApply,
}: FilterDropdownProps) => {
  const [draftCategory, setDraftCategory] = useState<string | null>(
    selectedCategory
  );
  const [draftLanguages, setDraftLanguages] =
    useState<string[]>(selectedLanguages);

  useEffect(() => {
    if (visible) {
      setDraftCategory(selectedCategory);
      setDraftLanguages(selectedLanguages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const toggleDraftLanguage = useCallback((code: string) => {
    ReactNativeHapticFeedback.trigger("impactLight");
    setDraftLanguages((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }, []);

  const handleReset = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight");
    setDraftCategory(null);
    setDraftLanguages([]);
  }, []);

  const handleApply = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactMedium");
    onApply(draftCategory, draftLanguages);
    onClose();
  }, [draftCategory, draftLanguages, onApply, onClose]);

  const dropdownWidth = Math.min(320, SCREEN_WIDTH - 32);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable className="flex-1" onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: anchor.top,
            right: anchor.right,
            width: dropdownWidth,
          }}
        >
          <View
            className="bg-white rounded-2xl p-4"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.16,
              shadowRadius: 20,
              elevation: 12,
              borderWidth: 1,
              borderColor: "#EEF2EE",
            }}
          >
            {/* ── Header ── */}
            <View className="flex-row items-center justify-between mb-4">
              <Text
                variant="semibold"
                className="text-[15px] text-gray-900"
                style={{ includeFontPadding: false, lineHeight: 20 }}
              >
                Filter
              </Text>

              <TouchableOpacity
                onPress={handleReset}
                activeOpacity={0.7}
                className="rounded-full bg-gray-100 items-center justify-center"
                style={{ height: 28, paddingHorizontal: 12 }}
              >
                <Text
                  className="text-[11.5px] font-semibold text-gray-700"
                  style={{ includeFontPadding: false, lineHeight: 15 }}
                >
                  Reset
                </Text>
              </TouchableOpacity>
            </View>

            {/* ── Category section ── */}
            <Text
              variant="semibold"
              className="text-[10.5px] text-gray-500 tracking-wide"
              style={{
                includeFontPadding: false,
                lineHeight: 14,
                marginBottom: 10,
              }}
            >
              CATEGORY
            </Text>

            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              <CategoryChip
                label="All"
                icon="apps"
                active={draftCategory === null}
                onPress={() => setDraftCategory(null)}
              />
              {categories.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.name}
                  icon={cat.icon ?? "book-open-variant"}
                  color={cat.color ?? DEFAULT_CATEGORY_COLOR}
                  active={draftCategory === cat.slug}
                  onPress={() => setDraftCategory(cat.slug)}
                />
              ))}
            </View>

            {/* ── Language section ── */}
            <Text
              variant="semibold"
              className="text-[10.5px] text-gray-500 tracking-wide"
              style={{
                includeFontPadding: false,
                lineHeight: 14,
                marginTop: 16,
                marginBottom: 10,
              }}
            >
              LANGUAGE
            </Text>

            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = draftLanguages.includes(lang.code);
                return (
                  <TouchableOpacity
                    key={lang.code}
                    onPress={() => toggleDraftLanguage(lang.code)}
                    activeOpacity={0.85}
                    className="rounded-full px-3.5 py-2"
                    style={{
                      backgroundColor: active ? BRAND_GREEN : "#F5F7F6",
                      borderWidth: 1,
                      borderColor: active ? BRAND_GREEN : "#E8ECEA",
                    }}
                  >
                    <Text
                      className={`text-[12.5px] font-semibold ${
                        active ? "text-white" : "text-gray-800"
                      }`}
                      style={{ includeFontPadding: false, lineHeight: 16 }}
                    >
                      {lang.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ── Apply ── */}
            <TouchableOpacity
              onPress={handleApply}
              activeOpacity={0.85}
              className="rounded-full items-center justify-center"
              style={{
                backgroundColor: BRAND_GREEN,
                height: 44,
                marginTop: 18,
              }}
            >
              <Text
                variant="semibold"
                className="text-white text-[14px]"
                style={{ includeFontPadding: false, lineHeight: 18 }}
              >
                Apply Filters
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
// ─────────────────────────────────────────────
// FEATURED CARD
// ─────────────────────────────────────────────
interface FeaturedCardProps {
  article: IlmArticleListItem;
  onPress: () => void;
}

const FeaturedCard = ({ article, onPress }: FeaturedCardProps) => {
  const color = article.category.color ?? DEFAULT_CATEGORY_COLOR;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      className="mx-6 mb-6 rounded-3xl overflow-hidden"
      style={{
        height: 230,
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
          className="w-full h-full absolute"
          resizeMode="cover"
        />
      ) : (
        <View
          style={{ backgroundColor: color }}
          className="w-full h-full absolute items-center justify-center"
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
        className="w-full h-full absolute"
      />

      <View className="flex-1 p-5 justify-between">
        {/* Top: FEATURED badge */}
        <View className="flex-row">
          <View className="bg-white/22 rounded-full px-3 py-1 flex-row items-center">
            <Icon name="star-four-points" size={11} color="#FFFFFF" />
            <Text
              className="text-white text-[10px] font-bold ml-1.5 tracking-wider"
              style={{ includeFontPadding: false, lineHeight: 13 }}
            >
              FEATURED
            </Text>
          </View>
        </View>

        {/* Bottom: category + title + stats */}
        <View>
          <View className="flex-row items-center mb-2">
            <View
              className="rounded-full px-2.5 py-[3px]"
              style={{ backgroundColor: color }}
            >
              <Text
                className="text-white text-[10px] font-bold tracking-wide"
                style={{ includeFontPadding: false, lineHeight: 13 }}
              >
                {article.category.name.toUpperCase()}
              </Text>
            </View>
          </View>

          <Text
            className="text-white text-[20px] font-bold leading-[26px]"
            numberOfLines={2}
            style={{ includeFontPadding: false }}
          >
            {article.title}
          </Text>

          {/* Stats row — perfectly aligned */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              marginTop: 12,
            }}
          >
            {/* Author */}
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Icon
                name="account-circle"
                size={14}
                color="rgba(255,255,255,0.9)"
              />
              <Text
                className="text-white/90 text-[12px] font-medium"
                style={{ includeFontPadding: false, lineHeight: 15 }}
              >
                {article.author.name}
              </Text>
            </View>

            {/* Likes */}
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Icon name="heart" size={13} color="rgba(255,255,255,0.85)" />
              <Text
                className="text-white/90 text-[12px] font-medium"
                style={{ includeFontPadding: false, lineHeight: 15 }}
              >
                {article.likeCount}
              </Text>
            </View>

            {/* Views */}
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Icon
                name="eye-outline"
                size={14}
                color="rgba(255,255,255,0.85)"
              />
              <Text
                className="text-white/90 text-[12px] font-medium"
                style={{ includeFontPadding: false, lineHeight: 15 }}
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
// ─────────────────────────────────────────────
// ARTICLE CARD
// ─────────────────────────────────────────────
interface ArticleCardProps {
  article: IlmArticleListItem;
  onPress: () => void;
}

const ArticleCard = ({ article, onPress }: ArticleCardProps) => {
  const color = article.category.color ?? DEFAULT_CATEGORY_COLOR;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      className="mx-6 mb-3 rounded-2xl bg-white flex-row overflow-hidden"
      style={{
        borderWidth: 1,
        borderColor: "#F0F2F1",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      <View className="w-[100px] h-[118px] overflow-hidden">
        {article.coverImageUrl ? (
          <Image
            source={{ uri: article.coverImageUrl }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{ backgroundColor: color }}
            className="w-full h-full items-center justify-center"
          >
            <Icon
              name={article.category.icon ?? "book-open-variant"}
              size={34}
              color="rgba(255,255,255,0.35)"
            />
          </View>
        )}
      </View>

      <View className="flex-1 p-3 justify-between">
        <View>
          {/* Author row — badge removed, aligned */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              marginBottom: 6,
            }}
          >
            <Icon name="account-circle" size={13} color="#9CA3AF" />
            <Text
              className="text-[11px] text-gray-500 font-medium"
              numberOfLines={1}
              style={{ includeFontPadding: false, lineHeight: 14 }}
            >
              {article.author.name}
            </Text>
          </View>

          <Text
            className="text-[14px] font-bold text-gray-900 leading-[19px]"
            numberOfLines={2}
            style={{ includeFontPadding: false }}
          >
            {article.title}
          </Text>
        </View>

        {/* Stats row — aligned, no dot separator */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginTop: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Icon name="heart-outline" size={12} color="#9CA3AF" />
            <Text
              className="text-[11px] text-gray-500"
              style={{ includeFontPadding: false, lineHeight: 13 }}
            >
              {article.likeCount}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Icon name="eye-outline" size={12} color="#9CA3AF" />
            <Text
              className="text-[11px] text-gray-500"
              style={{ includeFontPadding: false, lineHeight: 13 }}
            >
              {article.viewCount}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};
// ─────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────
const LoadingState = () => {
  return (
    <View className="px-6">
      <View
        className="rounded-3xl bg-gray-100 mb-6"
        style={{ height: 230 }}
      />
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          className="rounded-2xl bg-gray-100 mb-3"
          style={{ height: 118 }}
        />
      ))}
      <View className="items-center py-4">
        <ActivityIndicator color={BRAND_GREEN} />
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// ERROR STATE
// ─────────────────────────────────────────────
const ErrorState = ({ onRetry }: { onRetry: () => void }) => {
  return (
    <View className="items-center justify-center py-16 px-6">
      <View className="w-16 h-16 rounded-full bg-red-50 items-center justify-center mb-4">
        <Icon name="alert-circle-outline" size={32} color="#EF4444" />
      </View>
      <Text className="text-[16px] font-bold text-gray-900 mb-1">
        Couldn't load articles
      </Text>
      <Text className="text-[13px] text-gray-500 text-center mb-5 leading-5">
        Please check your connection and try again
      </Text>
      <TouchableOpacity
        onPress={onRetry}
        activeOpacity={0.85}
        className="rounded-full px-6 py-2.5"
        style={{ backgroundColor: BRAND_GREEN }}
      >
        <Text className="text-white font-semibold text-[13px]">
          Try Again
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// ─────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────
const EmptyState = ({ isSearching }: { isSearching: boolean }) => {
  return (
    <View className="items-center justify-center py-16 px-6">
      <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4">
        <Icon
          name={
            isSearching ? "magnify-close" : "book-open-page-variant-outline"
          }
          size={32}
          color="#9CA3AF"
        />
      </View>
      <Text className="text-[16px] font-bold text-gray-900 mb-1">
        {isSearching ? "No results" : "No articles yet"}
      </Text>
      <Text className="text-[13px] text-gray-500 text-center leading-5">
        {isSearching
          ? "Try a different search term or clear the filters."
          : "New content is on the way. Check back soon."}
      </Text>
    </View>
  );
};

// ─────────────────────────────────────────────
// LIST HEADER
// ─────────────────────────────────────────────
interface ListHeaderProps {
  searchQuery: string;
  onChangeSearch: (t: string) => void;
  onClearSearch: () => void;
  onOpenFilter: () => void;
  activeFilterCount: number;
  filterButtonRef: React.RefObject<View | null>;
  isLoading: boolean;
  articlesError: boolean;
  onRetry: () => void;
  featuredArticle: IlmArticleListItem | undefined;
  onArticlePress: (article: IlmArticleListItem) => void;
  regularCount: number;
  isSearching: boolean;
  selectedCategory: string | null;
}

const ListHeader = ({
  searchQuery,
  onChangeSearch,
  onClearSearch,
  onOpenFilter,
  activeFilterCount,
  filterButtonRef,
  isLoading,
  articlesError,
  onRetry,
  featuredArticle,
  onArticlePress,
  regularCount,
  isSearching,
  selectedCategory,
}: ListHeaderProps) => {
  return (
    <View>
      <SearchFilterRow
        value={searchQuery}
        onChangeText={onChangeSearch}
        onClear={onClearSearch}
        onOpenFilter={onOpenFilter}
        activeFilterCount={activeFilterCount}
        filterButtonRef={filterButtonRef}
      />

      {isLoading && <LoadingState />}
      {articlesError && !isLoading && <ErrorState onRetry={onRetry} />}

      {featuredArticle && !isLoading && !articlesError && (
        <FeaturedCard
          article={featuredArticle}
          onPress={() => onArticlePress(featuredArticle)}
        />
      )}

      {!isLoading && !articlesError && regularCount > 0 && (
        <View className="flex-row items-center justify-between px-6 mb-4 mt-1">
          <Text className="text-[17px] font-bold text-gray-900">
            {isSearching
              ? "Search Results"
              : selectedCategory
              ? "Articles"
              : "Latest Articles"}
          </Text>
          <Text className="text-[12px] text-gray-400">
            {regularCount} {regularCount === 1 ? "article" : "articles"}
          </Text>
        </View>
      )}
    </View>
  );
};

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
const IlmHomeScreen = () => {
  const navigation = useNavigation<Nav>();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dropdown anchor position
  const [dropdownAnchor, setDropdownAnchor] = useState({ top: 0, right: 0 });
  const filterButtonRef = useRef<View>(null);

  const { categories, isError: categoriesError } = useIlmCategories();

  const {
    articles,
    isLoading: articlesLoading,
    isError: articlesError,
    refetch: refetchArticles,
  } = useIlmArticles({
    category: selectedCategory ?? undefined,
    limit: 20,
  });

  const triggerHaptic = useCallback((type: "light" | "medium" = "light") => {
    ReactNativeHapticFeedback.trigger(
      type === "light" ? "impactLight" : "impactMedium",
      {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      }
    );
  }, []);

  const visibleArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.excerpt ?? "").toLowerCase().includes(q) ||
        (a.subtitle ?? "").toLowerCase().includes(q)
    );
  }, [articles, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  const featuredArticle = useMemo(
    () =>
      isSearching ? undefined : visibleArticles.find((a) => a.isFeatured),
    [visibleArticles, isSearching]
  );

  const regularArticles = useMemo(
    () =>
      isSearching
        ? visibleArticles
        : visibleArticles.filter((a) => !a.isFeatured),
    [visibleArticles, isSearching]
  );

  const showFullSkeleton = articlesLoading && articles.length === 0;

  const activeFilterCount =
    (selectedCategory ? 1 : 0) + selectedLanguages.length;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetchArticles();
    } catch {
      // react-query handles errors
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchArticles]);

  // Commits both filters at once — called only from dropdown Apply button
  const handleApplyFilters = useCallback(
    (category: string | null, languages: string[]) => {
      setSelectedCategory(category);
      setSelectedLanguages(languages);
    },
    []
  );

  const handleArticlePress = useCallback(
    (article: IlmArticleListItem) => {
      triggerHaptic("medium");
      navigation.navigate("IlmReader", { slug: article.slug });
    },
    [navigation, triggerHaptic]
  );

  const handleBack = useCallback(() => {
    triggerHaptic("light");
    requestAnimationFrame(() => {
      navigation.goBack();
    });
  }, [navigation, triggerHaptic]);

  const openFilter = useCallback(() => {
    triggerHaptic("light");
    filterButtonRef.current?.measureInWindow((x, y, w, h) => {
      setDropdownAnchor({
        top: y + h + 8,
        right: SCREEN_WIDTH - (x + w),
      });
      setFilterVisible(true);
    });
  }, [triggerHaptic]);

  const closeFilter = useCallback(() => setFilterVisible(false), []);

  const clearSearch = useCallback(() => {
    triggerHaptic("light");
    setSearchQuery("");
  }, [triggerHaptic]);

  return (
    <View className="flex-1">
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

      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        {/* Header — unchanged */}
        <View className="relative flex-row items-center justify-between px-6 mb-5">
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
              shadowColor: "#000000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="arrow-left" size={22} color="black" />
          </TouchableOpacity>
          <View className="w-10" />
        </View>

        <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden">
          <FlatList
            data={regularArticles}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 48 }}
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
              <ListHeader
                searchQuery={searchQuery}
                onChangeSearch={setSearchQuery}
                onClearSearch={clearSearch}
                onOpenFilter={openFilter}
                activeFilterCount={activeFilterCount}
                filterButtonRef={filterButtonRef}
                isLoading={showFullSkeleton}
                articlesError={articlesError}
                onRetry={handleRefresh}
                featuredArticle={
                  !showFullSkeleton && !articlesError
                    ? featuredArticle
                    : undefined
                }
                onArticlePress={handleArticlePress}
                regularCount={regularArticles.length}
                isSearching={isSearching}
                selectedCategory={selectedCategory}
              />
            }
            ListEmptyComponent={
              !showFullSkeleton && !articlesError ? (
                <EmptyState isSearching={isSearching} />
              ) : null
            }
            renderItem={({ item }) => (
              <ArticleCard
                article={item}
                onPress={() => handleArticlePress(item)}
              />
            )}
          />
        </View>
      </SafeAreaView>

      {/* Inline dropdown filter */}
      <FilterDropdown
        visible={filterVisible}
        onClose={closeFilter}
        anchor={dropdownAnchor}
        categories={categories}
        selectedCategory={selectedCategory}
        selectedLanguages={selectedLanguages}
        onApply={handleApplyFilters}
      />
    </View>
  );
};

export default IlmHomeScreen;
