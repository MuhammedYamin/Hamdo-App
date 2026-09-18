import React, { useCallback, useRef } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  Animated,
  Share,
  Platform,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../../../../components/TextWrapper";
import { useIlmArticle } from "../../../../hooks/useIlmArticle";
import type {
  IlmArticleDetail,
  TipTapNode,
} from "../../../../types/ilm.types";
import type { RouteProp } from "@react-navigation/native";
import type { IlmStackParamList } from "../../../../navigation/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const BRAND_GREEN = "#2E7D32";
const DEFAULT_CATEGORY_COLOR = BRAND_GREEN;

// Arabic / Urdu / Persian script range — used to auto-detect RTL text
const RTL_CHARS = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

function isRTLText(text: string): boolean {
  const stripped = text.replace(/\s+/g, "");
  if (stripped.length === 0) return false;
  const matches = stripped.match(RTL_CHARS);
  const rtlCount = matches ? matches.length : 0;
  return rtlCount / stripped.length > 0.5;
}
// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
export default function IlmReaderScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<IlmStackParamList, "IlmReader">>();
  const slug = route.params.slug;
  const insets = useSafeAreaInsets();

  const { article, isLoading, isError, refetch } = useIlmArticle(slug ?? null);

  // Reading progress animation
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = React.useState(0);
  const [viewportHeight, setViewportHeight] = React.useState(0);

  const scrollRange = Math.max(1, contentHeight - viewportHeight);

  const progressWidth = scrollY.interpolate({
    inputRange: [0, scrollRange],
    outputRange: ["0%", "100%"],
    extrapolate: "clamp",
  });

  const triggerHaptic = useCallback((type: "light" | "medium" = "light") => {
    ReactNativeHapticFeedback.trigger(
      type === "light" ? "impactLight" : "impactMedium",
      { enableVibrateFallback: true, ignoreAndroidSystemSettings: false }
    );
  }, []);

  const handleBack = useCallback(() => {
    triggerHaptic("light");
    navigation.goBack();
  }, [navigation, triggerHaptic]);

  const handleShare = useCallback(async () => {
    if (!article) return;
    triggerHaptic("medium");
    try {
      const url = `https://hamdooapp.com/ilm/${article.slug}`;
      await Share.share({
        message: `${article.title}\n\n${article.excerpt ?? ""}\n\nRead more: ${url}`,
        url,
        title: article.title,
      });
    } catch {
      // user cancelled
    }
  }, [article, triggerHaptic]);

  // ─── Loading ───
  if (isLoading || !article) {
    if (isError) {
      return (
        <ReaderError
          onBack={handleBack}
          onRetry={refetch}
          topInset={insets.top}
        />
      );
    }
    return <ReaderSkeleton topInset={insets.top} onBack={handleBack} />;
  }

  const categoryColor =
    article.category.color ?? DEFAULT_CATEGORY_COLOR;

  return (
    <View className="flex-1 bg-white">
      {/* Reading progress bar */}
      <View
        className="absolute left-0 right-0 z-50 bg-transparent"
        style={{ top: insets.top, height: 3 }}
      >
        <Animated.View
          style={{
            height: 3,
            width: progressWidth,
            backgroundColor: BRAND_GREEN,
          }}
        />
      </View>

      {/* Floating back button */}
      <TouchableOpacity
        onPress={handleBack}
        activeOpacity={0.85}
        className="absolute z-50"
        style={{
          top: insets.top + 12,
          left: 20,
          width: 42,
          height: 42,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.95)",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 10,
          elevation: 8,
        }}
      >
        <Icon name="arrow-left" size={22} color="#111" />
      </TouchableOpacity>

      {/* Share button */}
      <TouchableOpacity
        onPress={handleShare}
        activeOpacity={0.85}
        className="absolute z-50"
        style={{
          top: insets.top + 12,
          right: 20,
          width: 42,
          height: 42,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.95)",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 10,
          elevation: 8,
        }}
      >
        <Icon name="share-variant-outline" size={20} color="#111" />
      </TouchableOpacity>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        onContentSizeChange={(_, h) => setContentHeight(h)}
        onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
      >
        {/* ─── Hero ─── */}
        <Hero article={article} />

        {/* ─── Body ─── */}
        <View
          className="bg-white -mt-8 rounded-t-[32px] px-6 pt-8"
          style={{ paddingBottom: 24 }}
        >
          <ArticleMeta article={article} categoryColor={categoryColor} />

          <View className="h-[1px] bg-gray-100 my-5" />

          <TipTapRenderer doc={article.contentJson} />

          {/* Author card */}
          <AuthorCard article={article} />

          {/* Like + Share row */}
          <ActionRow onShare={handleShare} />
        </View>
      </Animated.ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────
// HERO (cover image + gradient + title)
// ─────────────────────────────────────────────
function Hero({ article }: { article: IlmArticleDetail }) {
  const insets = useSafeAreaInsets();
  const color = article.category.color ?? DEFAULT_CATEGORY_COLOR;

  return (
    <View style={{ height: 380 + insets.top * 0.2 }}>
      {article.coverImageUrl ? (
        <Image
          source={{ uri: article.coverImageUrl }}
          className="w-full h-full absolute"
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={[color, "#0B1A0F"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          className="w-full h-full absolute"
        >
          <View className="flex-1 items-center justify-center opacity-[0.08]">
            <Icon
              name={article.category.icon ?? "book-open-variant"}
              size={220}
              color="#FFFFFF"
            />
          </View>
        </LinearGradient>
      )}

      {/* Dark gradient overlay for text readability */}
      <LinearGradient
        colors={["rgba(0,0,0,0.25)", "transparent", "rgba(0,0,0,0.75)"]}
        locations={[0, 0.35, 1]}
        className="w-full h-full absolute"
      />

      {/* Hero text */}
      <View
        className="flex-1 justify-end px-6 pb-16"
        style={{ paddingTop: insets.top + 60 }}
      >
        <View className="flex-row items-center mb-3">
          <View
            className="rounded-full px-3 py-[5px]"
            style={{ backgroundColor: color }}
          >
            <Text variant="semibold" className="text-white text-[10px]  tracking-widest">
              {article.category.name.toUpperCase()}
            </Text>
          </View>
          {article.category.arabicName && (
            <Text
              className="text-white/70 text-[14px] ml-3"
              style={{ fontFamily: "Tajawal-Regular" }}
            >
              {article.category.arabicName}
            </Text>
          )}
        </View>

        <Text variant="semibold" className="text-white text-[28px] leading-[34px] mb-3">
          {article.title}
        </Text>

        {article.subtitle && (
          <Text className="text-white/75 text-[14px] leading-5 mb-2">
            {article.subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// META (author + date + reading time)
// ─────────────────────────────────────────────
function ArticleMeta({
  article,
  categoryColor,
}: {
  article: IlmArticleDetail;
  categoryColor: string;
}) {
  const date = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <View className="flex-row items-center">
      <View
        className="w-11 h-11 rounded-full items-center justify-center"
        style={{ backgroundColor: categoryColor + "1A" }}
      >
        {article.author.avatarUrl ? (
          <Image
            source={{ uri: article.author.avatarUrl }}
            className="w-11 h-11 rounded-full"
          />
        ) : (
          <Icon name="account" size={22} color={categoryColor} />
        )}
      </View>

      <View className="flex-1 ml-3">
        <View className="flex-row items-center">
          <Text variant="semibold" className="text-[14px]  text-gray-900">
            {article.author.name}
          </Text>
          {article.author.isVerified && (
            <Icon
              name="check-decagram"
              size={15}
              color={BRAND_GREEN}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
        <View className="flex-row items-center mt-[3px]">
          <Text className="text-[11.5px] text-gray-500">{date}</Text>
          <Text className="text-gray-300 mx-1.5 text-[11.5px]">•</Text>
          <Icon name="clock-outline" size={11} color="#9CA3AF" />
          <Text className="text-[11.5px] text-gray-500 ml-1">
            {article.readingMinutes} min read
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// TIPTAP RENDERER — walks the JSON tree
// ─────────────────────────────────────────────
interface RendererProps {
  doc: IlmArticleDetail["contentJson"];
}

function TipTapRenderer({ doc }: RendererProps) {
  if (!doc || !doc.content || !Array.isArray(doc.content)) return null;
  return (
    <View>
      {doc.content.map((node, idx) => (
        <BlockNode key={idx} node={node} />
      ))}
    </View>
  );
}

function BlockNode({ node }: { node: TipTapNode }) {
  const text = extractText(node);

  switch (node.type) {
    case "heading": {
      const level = (node.attrs?.level as number) ?? 2;
      const size = level === 1 ? 24 : level === 2 ? 20 : 17;
      return (
        <Text
          variant="semibold"
          className=" text-gray-900 mt-6 mb-3"
          style={{ fontSize: size, lineHeight: size + 8 }}
        >
          {text}
        </Text>
      );
    }

    case "paragraph": {
      const isArabic = isRTLText(text);
      return (
        <Text
          className="text-[16px] text-gray-700 mb-4"
          style={{
            lineHeight: isArabic ? 34 : 26,
            textAlign: isArabic ? "right" : "left",
            writingDirection: isArabic ? "rtl" : "ltr",
          }}
        >
          {text}
        </Text>
      );
    }

    case "ayah": {
      const surah = (node.attrs?.surah as string) ?? "";
      const ayah = (node.attrs?.ayah as string) ?? "";
      return <AyahBlock arabic={text} surah={surah} ayah={ayah} />;
    }

    case "hadith": {
      const collection = (node.attrs?.collection as string) ?? "";
      const number = (node.attrs?.number as string) ?? "";
      const grade = (node.attrs?.grade as string) ?? "";
      return (
        <HadithBlock
          text={text}
          collection={collection}
          number={number}
          grade={grade}
        />
      );
    }

    case "quote": {
      const isArabic = isRTLText(text);
      return (
        <View className="border-l-4 border-gray-300 pl-4 py-1 my-4">
          <Text
            className="text-[15.5px] italic text-gray-600"
            style={{
              lineHeight: isArabic ? 32 : 24,
              textAlign: isArabic ? "right" : "left",
              writingDirection: isArabic ? "rtl" : "ltr",
            }}
          >
            {text}
          </Text>
        </View>
      );
    }

    case "image": {
      const uri = (node.attrs?.src as string) ?? "";
      const caption = (node.attrs?.alt as string) ?? "";
      if (!uri) return null;
      return (
        <View className="my-5">
          <Image
            source={{ uri }}
            className="w-full rounded-2xl"
            style={{ height: SCREEN_WIDTH * 0.55 }}
            resizeMode="cover"
          />
          {caption ? (
            <Text className="text-[11.5px] text-gray-500 text-center mt-2 italic">
              {caption}
            </Text>
          ) : null}
        </View>
      );
    }

    case "bulletList":
    case "orderedList": {
      const items = node.content ?? [];
      return (
        <View className="my-3">
          {items.map((item, i) => {
            const itemText = extractText(item);
            const isArabic = ARABIC_REGEX.test(itemText);
            return (
              <View key={i} className="flex-row mb-2">
                <Text
                  className="text-[15px] text-gray-700 mr-2"
                  style={{ lineHeight: isArabic ? 32 : 24 }}
                >
                  {node.type === "orderedList" ? `${i + 1}.` : "•"}
                </Text>
                <Text
                  className="flex-1 text-[15.5px] text-gray-700"
                  style={{
                    lineHeight: isArabic ? 32 : 24,
                    textAlign: isArabic ? "right" : "left",
                  }}
                >
                  {itemText}
                </Text>
              </View>
            );
          })}
        </View>
      );
    }

    case "horizontalRule":
      return (
        <View className="items-center my-6">
          <View className="w-12 h-[2px] bg-gray-200 rounded-full" />
        </View>
      );

    // Fallback: unknown types render as paragraph
    default: {
      if (!text) return null;
      return (
        <Text className="text-[16px] text-gray-700 mb-4 leading-6">
          {text}
        </Text>
      );
    }
  }
}

// Extract all text from a node and its children (handles TipTap nesting)
function extractText(node: TipTapNode): string {
  if (node.text) return node.text;
  if (!node.content) return "";
  return node.content.map(extractText).join("");
}

// ─────────────────────────────────────────────
// AYAH BLOCK (Quran verse)
// ─────────────────────────────────────────────
function AyahBlock({
  arabic,
  surah,
  ayah,
}: {
  arabic: string;
  surah: string;
  ayah: string;
}) {
  return (
    <View
      className="rounded-2xl p-5 my-5"
      style={{
        backgroundColor: "#F4F8F4",
        borderWidth: 1,
        borderColor: "#D9E8DB",
      }}
    >
      <View className="items-center mb-3">
        <Icon name="star-crescent" size={14} color={BRAND_GREEN} />
      </View>
      <Text
        className="text-gray-900 text-center"
        style={{
          fontSize: 24,
          lineHeight: 46,
          textAlign: "center",
          writingDirection: "rtl",
        }}
      >
        {arabic}
      </Text>
      <View className="items-center mt-4">
        <View
          className="rounded-full px-3 py-1"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          <Text variant="semibold" className="text-white text-[11px]  tracking-wide">
            {surah.toUpperCase()} {ayah ? `· ${ayah}` : ""}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// HADITH BLOCK
// ─────────────────────────────────────────────
function HadithBlock({
  text,
  collection,
  number,
  grade,
}: {
  text: string;
  collection: string;
  number: string;
  grade: string;
}) {
  const isArabic = ARABIC_REGEX.test(text);

  return (
    <View
      className="rounded-2xl my-5 overflow-hidden"
      style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EEF2EE" }}
    >
      <View className="flex-row">
        <View style={{ width: 5, backgroundColor: BRAND_GREEN }} />
        <View className="flex-1 p-5">
          <View className="flex-row items-center mb-3">
            <Icon name="format-quote-open" size={18} color={BRAND_GREEN} />
            <Text variant="semibold" className="text-[10px]  tracking-widest text-gray-500 ml-2">
              HADITH
            </Text>
          </View>
          <Text
            className="text-[15.5px] text-gray-800"
            style={{
              lineHeight: isArabic ? 34 : 25,
              textAlign: isArabic ? "right" : "left",
              writingDirection: isArabic ? "rtl" : "ltr",
            }}
          >
            {text}
          </Text>
          <View className="flex-row items-center mt-4 flex-wrap">
            {collection ? (
              <View
                className="rounded-full px-2.5 py-1 mr-2 mb-1"
                style={{ backgroundColor: "#F4F8F4" }}
              >
                <Text variant="medium" className="text-[10.5px]  text-gray-700">
                  {collection}
                  {number ? ` · ${number}` : ""}
                </Text>
              </View>
            ) : null}
            {grade ? (
              <View className="rounded-full px-2.5 py-1 bg-amber-50 mb-1">
                <Text variant="medium" className="text-[10.5px] text-amber-700">
                  {grade}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// AUTHOR CARD
// ─────────────────────────────────────────────
function AuthorCard({ article }: { article: IlmArticleDetail }) {
  if (!article.author.bio) return null;

  return (
    <View className="mt-8 p-5 rounded-2xl bg-gray-50">
      <View className="flex-row items-center mb-3">
        <View
          className="w-12 h-12 rounded-full items-center justify-center"
          style={{ backgroundColor: BRAND_GREEN + "1A" }}
        >
          {article.author.avatarUrl ? (
            <Image
              source={{ uri: article.author.avatarUrl }}
              className="w-12 h-12 rounded-full"
            />
          ) : (
            <Icon name="account" size={26} color={BRAND_GREEN} />
          )}
        </View>
        <View className="flex-1 ml-3">
          <View className="flex-row items-center">
            <Text variant="semibold" className="text-[14px]  text-gray-900">
              {article.author.name}
            </Text>
            {article.author.isVerified && (
              <Icon
                name="check-decagram"
                size={14}
                color={BRAND_GREEN}
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
          <Text className="text-[11.5px] text-gray-500 mt-[2px]">
            Author
          </Text>
        </View>
      </View>
      <Text className="text-[13px] text-gray-600 leading-5">
        {article.author.bio}
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────
// ACTION ROW (like / share)
// ─────────────────────────────────────────────
function ActionRow({ onShare }: { onShare: () => void }) {
  const [liked, setLiked] = React.useState(false);

  const toggleLike = () => {
    ReactNativeHapticFeedback.trigger("impactLight");
    setLiked((v) => !v);
  };

  return (
    <View className="flex-row items-center justify-between mt-8 mb-4 px-2">
      <TouchableOpacity
        onPress={toggleLike}
        activeOpacity={0.8}
        className="flex-row items-center py-2.5 px-4 rounded-full"
        style={{
          backgroundColor: liked ? "#FEE9E9" : "#F5F7F6",
        }}
      >
        <Icon
          name={liked ? "heart" : "heart-outline"}
          size={18}
          color={liked ? "#E53935" : "#555"}
        />
        <Text
          variant="medium"
          className="ml-2 text-[13px] "
          style={{ color: liked ? "#E53935" : "#555" }}
        >
          {liked ? "Liked" : "Like"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onShare}
        activeOpacity={0.8}
        className="flex-row items-center py-2.5 px-4 rounded-full bg-gray-100"
      >
        <Icon name="share-variant-outline" size={17} color="#555" />
        <Text variant="medium" className="ml-2 text-[13px] text-gray-700">
          Share
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────
function ReaderSkeleton({
  topInset,
  onBack,
}: {
  topInset: number;
  onBack: () => void;
}) {
  return (
    <View className="flex-1 bg-white">
      <TouchableOpacity
        onPress={onBack}
        className="absolute z-50"
        style={{
          top: topInset + 12,
          left: 20,
          width: 42,
          height: 42,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.95)",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        <Icon name="arrow-left" size={22} color="#111" />
      </TouchableOpacity>

      <View className="bg-gray-100" style={{ height: 380 }} />
      <View className="bg-white -mt-8 rounded-t-[32px] p-6">
        <View className="flex-row items-center mb-6">
          <View className="w-11 h-11 rounded-full bg-gray-100" />
          <View className="flex-1 ml-3">
            <View className="h-3 w-32 bg-gray-100 rounded" />
            <View className="h-3 w-20 bg-gray-100 rounded mt-2" />
          </View>
        </View>
        {[1, 2, 3, 4, 5].map((i) => (
          <View key={i} className="h-4 bg-gray-100 rounded mb-3" />
        ))}
        <View className="items-center py-6">
          <ActivityIndicator color={BRAND_GREEN} />
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// ERROR
// ─────────────────────────────────────────────
function ReaderError({
  onBack,
  onRetry,
  topInset,
}: {
  onBack: () => void;
  onRetry: () => void;
  topInset: number;
}) {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <TouchableOpacity
        onPress={onBack}
        className="absolute z-50"
        style={{ top: topInset + 12, left: 20 }}
      >
        <Icon name="arrow-left" size={26} color="#111" />
      </TouchableOpacity>

      <View className="flex-1 items-center justify-center px-8">
        <View className="w-16 h-16 rounded-full bg-red-50 items-center justify-center mb-4">
          <Icon name="alert-circle-outline" size={32} color="#EF4444" />
        </View>
        <Text variant="semibold" className="text-[16px] text-gray-900 mb-1">
          Couldn't load article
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
          <Text variant="medium" className="text-white text-[13px]">
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
