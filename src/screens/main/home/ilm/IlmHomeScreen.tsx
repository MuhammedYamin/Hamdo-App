import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Dimensions,
  TouchableOpacity,
  FlatList,
  Image,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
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


type Nav = NativeStackNavigationProp<IlmStackParamList, "IlmHome">;

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const BRAND_GREEN = "#2E7D32";
const DEFAULT_CATEGORY_COLOR = BRAND_GREEN;

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
export default function IlmHomeScreen() {
  const navigation = useNavigation<Nav>();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const {
    categories,
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useIlmCategories();

  const {
    articles,
    isLoading: articlesLoading,
    isFetching: articlesFetching,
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

  const featuredArticle = useMemo(
    () => articles.find((a) => a.isFeatured),
    [articles]
  );

  const regularArticles = useMemo(
    () => articles.filter((a) => !a.isFeatured),
    [articles]
  );

  const isLoading = categoriesLoading || articlesLoading;
  const showFullSkeleton = isLoading && articles.length === 0;

  const handleRefresh = useCallback(() => {
    refetchArticles();
  }, [refetchArticles]);

  const handleCategoryPress = useCallback(
    (slug: string | null) => {
      triggerHaptic("light");
      setSelectedCategory((prev) => (prev === slug ? null : slug));
    },
    [triggerHaptic]
  );

  const handleArticlePress = useCallback(
    (article: IlmArticleListItem) => {
      triggerHaptic("medium");
      navigation.navigate("IlmReader", { slug: article.slug });
    },
    [navigation, triggerHaptic]
  );

  return (
    <View className="flex-1">
      {/* ─── Header gradient ─── */}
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
        {/* ─── Top bar  ─── */}
        <View className="relative flex-row items-center justify-between px-6 mb-5">
          <TouchableOpacity
            onPress={() => {
              triggerHaptic("light");
              requestAnimationFrame(() => {
                navigation.goBack();
              });
            }}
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

        {/* ─── White sheet with content ─── */}
        <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden">
          <FlatList
            data={regularArticles}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 48 }}
            refreshControl={
              <RefreshControl
                refreshing={articlesFetching && !isLoading}
                onRefresh={handleRefresh}
                tintColor={BRAND_GREEN}
                colors={[BRAND_GREEN]}
              />
            }
            ListHeaderComponent={
              <Header
                categories={categories}
                categoriesError={categoriesError}
                selectedCategory={selectedCategory}
                onCategoryPress={handleCategoryPress}
                isLoading={showFullSkeleton}
                articlesError={articlesError}
                onRetry={handleRefresh}
                featuredArticle={
                  !showFullSkeleton && !articlesError ? featuredArticle : undefined
                }
                onArticlePress={handleArticlePress}
                regularCount={regularArticles.length}
              />
            }
            ListEmptyComponent={
              !showFullSkeleton && !articlesError ? <EmptyState /> : null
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
    </View>
  );
}

// ─────────────────────────────────────────────
// HEADER (title + categories + featured + section label)
// ─────────────────────────────────────────────
interface HeaderProps {
  categories: IlmCategory[];
  categoriesError: boolean;
  selectedCategory: string | null;
  onCategoryPress: (slug: string | null) => void;
  isLoading: boolean;
  articlesError: boolean;
  onRetry: () => void;
  featuredArticle: IlmArticleListItem | undefined;
  onArticlePress: (article: IlmArticleListItem) => void;
  regularCount: number;
}

function Header({
  categories,
  categoriesError,
  selectedCategory,
  onCategoryPress,
  isLoading,
  articlesError,
  onRetry,
  featuredArticle,
  onArticlePress,
  regularCount,
}: HeaderProps) {
  return (
    <View>
      {/* Title block */}
      <View className="pt-6">



      {/* Category chips */}
      {!categoriesError && categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 24,
            gap: 8,
          }}
        >
          <CategoryChip
            label="All"
            icon="apps"
            active={selectedCategory === null}
            onPress={() => onCategoryPress(null)}
          />
          {categories.map((cat) => (
            <CategoryChip
              key={cat.id}
              label={cat.name}
              icon={cat.icon ?? "book-open-variant"}
              color={cat.color ?? DEFAULT_CATEGORY_COLOR}
              active={selectedCategory === cat.slug}
              count={cat._count?.articles}
              onPress={() => onCategoryPress(cat.slug)}
            />
          ))}
        </ScrollView>
      )}
</View>
      {/* Loading */}
      {isLoading && <LoadingState />}

      {/* Error */}
      {articlesError && !isLoading && <ErrorState onRetry={onRetry} />}

      {/* Featured hero */}
      {featuredArticle && (
        <FeaturedCard
          article={featuredArticle}
          onPress={() => onArticlePress(featuredArticle)}
        />
      )}

      {/* Section title */}
      {!isLoading && !articlesError && regularCount > 0 && (
        <View className="flex-row items-center justify-between px-6 mb-4 mt-1">
          <Text className="text-[17px] font-bold text-gray-900">
            {selectedCategory ? "Articles" : "Latest Articles"}
          </Text>
          <Text className="text-[12px] text-gray-400">
            {regularCount} {regularCount === 1 ? "article" : "articles"}
          </Text>
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────
// CATEGORY CHIP
// ─────────────────────────────────────────────
interface CategoryChipProps {
  label: string;
  icon: string;
  color?: string;
  active: boolean;
  count?: number;
  onPress: () => void;
}

function CategoryChip({
  label,
  icon,
  color = DEFAULT_CATEGORY_COLOR,
  active,
  count,
  onPress,
}: CategoryChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      className="flex-row items-center rounded-full px-4 py-2"
      style={{
        backgroundColor: active ? color : "#F5F7F6",
        borderWidth: active ? 0 : 1,
        borderColor: "#E8ECEA",
      }}
    >
      <Icon name={icon} size={16} color={active ? "#FFFFFF" : color} />
      <Text
        className={`ml-2 text-[13px] font-semibold ${
          active ? "text-white" : "text-gray-800"
        }`}
      >
        {label}
      </Text>
      {typeof count === "number" && count > 0 && (
        <View
          className={`ml-2 px-1.5 py-[1px] rounded-full ${
            active ? "bg-white/25" : "bg-gray-200"
          }`}
        >
          <Text
            className={`text-[10px] font-bold ${
              active ? "text-white" : "text-gray-600"
            }`}
          >
            {count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────
// FEATURED CARD (big hero)
// ─────────────────────────────────────────────
interface FeaturedCardProps {
  article: IlmArticleListItem;
  onPress: () => void;
}

function FeaturedCard({ article, onPress }: FeaturedCardProps) {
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
      {/* Background — image or color fallback */}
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

      {/* Dark gradient overlay for readability */}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.1)", "rgba(0,0,0,0.85)"]}
        locations={[0.25, 0.55, 1]}
        className="w-full h-full absolute"
      />

      {/* Content */}
      <View className="flex-1 p-5 justify-between">
        {/* Top: featured badge */}
        <View className="flex-row">
          <View className="bg-white/22 rounded-full px-3 py-1 flex-row items-center">
            <Icon name="star-four-points" size={11} color="#FFFFFF" />
            <Text className="text-white text-[10px] font-bold ml-1.5 tracking-wider">
              FEATURED
            </Text>
          </View>
        </View>

        {/* Bottom: meta */}
        <View>
          <View className="flex-row items-center mb-2">
            <View
              className="rounded-full px-2.5 py-[3px]"
              style={{ backgroundColor: color }}
            >
              <Text className="text-white text-[10px] font-bold tracking-wide">
                {article.category.name.toUpperCase()}
              </Text>
            </View>
          </View>

          <Text
            className="text-white text-[20px] font-bold leading-[26px]"
            numberOfLines={2}
          >
            {article.title}
          </Text>

          <View className="flex-row items-center mt-3">
            <Icon
              name="account-circle"
              size={14}
              color="rgba(255,255,255,0.9)"
            />
            <Text className="text-white/90 text-[12px] ml-1.5 font-medium">
              {article.author.name}
            </Text>
            <Text className="text-white/50 mx-2 text-[12px]">•</Text>
            <Icon
              name="clock-outline"
              size={12}
              color="rgba(255,255,255,0.8)"
            />
            <Text className="text-white/90 text-[12px] ml-1 font-medium">
              {article.readingMinutes} min
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────
// ARTICLE CARD (list item)
// ─────────────────────────────────────────────
interface ArticleCardProps {
  article: IlmArticleListItem;
  onPress: () => void;
}

function ArticleCard({ article, onPress }: ArticleCardProps) {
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
      {/* Thumbnail */}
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

      {/* Content */}
      <View className="flex-1 p-3 justify-between">
        <View>
          <View className="flex-row items-center mb-1.5">
            <View
              className="rounded-full px-2 py-[2px]"
              style={{ backgroundColor: color + "1A" }}
            >
              <Text
                style={{ color }}
                className="text-[9px] font-bold tracking-wide"
              >
                {article.category.name.toUpperCase()}
              </Text>
            </View>
            {article.author.isVerified && (
              <Icon
                name="check-decagram"
                size={13}
                color={BRAND_GREEN}
                style={{ marginLeft: 5 }}
              />
            )}
          </View>

          <Text
            className="text-[14px] font-bold text-gray-900 leading-[19px]"
            numberOfLines={2}
          >
            {article.title}
          </Text>
        </View>

        <View className="flex-row items-center mt-2">
          <Icon name="clock-outline" size={11} color="#9CA3AF" />
          <Text className="text-[10.5px] text-gray-500 ml-1">
            {article.readingMinutes} min
          </Text>
          <Text className="text-[10.5px] text-gray-300 mx-1.5">•</Text>
          <Icon name="eye-outline" size={11} color="#9CA3AF" />
          <Text className="text-[10.5px] text-gray-500 ml-1">
            {article.viewCount}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────
function LoadingState() {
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
}

// ─────────────────────────────────────────────
// ERROR STATE
// ─────────────────────────────────────────────
function ErrorState({ onRetry }: { onRetry: () => void }) {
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
}

// ─────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────
function EmptyState() {
  return (
    <View className="items-center justify-center py-16 px-6">
      <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4">
        <Icon
          name="book-open-page-variant-outline"
          size={32}
          color="#9CA3AF"
        />
      </View>
      <Text className="text-[16px] font-bold text-gray-900 mb-1">
        No articles yet
      </Text>
      <Text className="text-[13px] text-gray-500 text-center leading-5">
        New content is on the way. Check back soon.
      </Text>
    </View>
  );
}
