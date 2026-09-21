import React, { useCallback, useRef, useState } from "react";
import {
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Dimensions,
  ActivityIndicator,
  Animated,
  Share,
  StatusBar,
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
import { SURAH_LIST } from "../../../../services/quranStaticData";
import Svg, { Path } from "react-native-svg";

// ─── Constants ───
const { width: SCREEN_WIDTH } = Dimensions.get("window");
const BRAND_GREEN = "#2E7D32";
const DEFAULT_CATEGORY_COLOR = BRAND_GREEN;

const RTL_CHARS =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

// ─── Helpers ───
const toArabicNumber = (n: string | number): string =>
  String(n).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);

const isRTLText = (text: string): boolean => {
  const stripped = text.replace(/\s+/g, "");
  if (stripped.length === 0) return false;
  const matches = stripped.match(RTL_CHARS);
  const rtlCount = matches ? matches.length : 0;
  return rtlCount / stripped.length > 0.5;
};

const getSurahArabic = (name: string): string => {
  if (!name) return "";
  const target = name.trim().toLowerCase().replace(/[-_\s']+/g, "");

  const hit = SURAH_LIST.find((s) => {
    const en = s.name_en.toLowerCase().replace(/[-_\s']+/g, "");
    const ar = s.name_ar.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, "");
    return (
      en === target ||
      ar === name.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, "")
    );
  });

  return hit ? hit.name_ar : name;
};

const extractText = (node: TipTapNode): string => {
  if (node.text) return node.text;
  if (!node.content) return "";
  return node.content.map(extractText).join("");
};

// ─────────────────────────────────────────────
// CURVED HEADER
// ─────────────────────────────────────────────
const CurvedHeader = ({
  width,
  height,
  archHeight = 16,
  color = "#FFFFFF",
  progress,
  progressColor = BRAND_GREEN,
  strokeWidth = 3,
}: {
  width: number;
  height: number;
  archHeight?: number;
  color?: string;
  progress?: Animated.AnimatedInterpolation<number>;
  progressColor?: string;
  strokeWidth?: number;
}) => {
  const fillPath = `
    M 0 0
    L ${width} 0
    L ${width} ${height}
    Q ${width * 0.75} ${height - archHeight * 0.9} ${width * 0.5} ${
    height - archHeight
  }
    Q ${width * 0.25} ${height - archHeight * 0.9} 0 ${height}
    Z
  `;

  const strokePath = `
    M 0 ${height}
    Q ${width * 0.25} ${height - archHeight * 0.9} ${width * 0.5} ${
    height - archHeight
  }
    Q ${width * 0.75} ${height - archHeight * 0.9} ${width} ${height}
  `;

  const arcLength = width;
  const AnimatedPath = Animated.createAnimatedComponent(Path);

  const strokeDashoffset = progress?.interpolate({
    inputRange: [0, 1],
    outputRange: [arcLength, 0],
    extrapolate: "clamp",
  });

  return (
    <Svg
      width={width}
      height={height + strokeWidth + 2}
      style={{ position: "absolute", top: 0, left: 0 }}
      pointerEvents="none"
    >
      <Path d={fillPath} fill={color} />
      {strokeDashoffset && (
        <AnimatedPath
          d={strokePath}
          stroke={progressColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${arcLength}`}
          strokeDashoffset={strokeDashoffset as any}
        />
      )}
    </Svg>
  );
};

// ─────────────────────────────────────────────
// HERO — image or Hamdoo logo fallback
// ─────────────────────────────────────────────
const Hero = ({ article }: { article: IlmArticleDetail }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ height: 380 + insets.top * 0.2 }}>
      {article.coverImageUrl ? (
        <Image
          source={{ uri: article.coverImageUrl }}
          className="w-full h-full absolute"
          resizeMode="cover"
        />
      ) : (
        <View className="w-full h-full absolute bg-[#0B1A0F] items-center justify-center">
          <Image
            // Adjust the path below if your assets folder lives elsewhere
            source={require("../../../../../android/app/src/main/ic_launcher-playstore.png")}
            style={{ width: 480, height: 480, opacity: 0.28 }}
            resizeMode="contain"
          />
        </View>
      )}

      {/* Dark gradient overlay for text readability */}
      <LinearGradient
        colors={["rgba(0,0,0,0.15)", "transparent", "rgba(0,0,0,0.82)"]}
        locations={[0, 0.4, 1]}
        className="w-full h-full absolute"
      />

      <View
        className="flex-1 justify-end px-6 pb-16"
        style={{ paddingTop: insets.top + 60 }}
      >
        <View className="flex-row items-center mb-3">
          <View className="rounded-full px-3 py-[5px] bg-white/22">
            <Text
              variant="semibold"
              className="text-white text-[11px] tracking-widest"
            >
              {article.category.name.toUpperCase()}
            </Text>
          </View>
          {article.category.arabicName && (
            <Text
              className="text-white/75 text-[15px] ml-3"
              style={{ fontFamily: "Tajawal-Regular" }}
            >
              {article.category.arabicName}
            </Text>
          )}
        </View>

        <Text
          variant="semibold"
          className="text-white text-[30px] leading-[36px] mb-3"
        >
          {article.title}
        </Text>

        {article.subtitle && (
          <Text className="text-white/80 text-[15px] leading-6 mb-2">
            {article.subtitle}
          </Text>
        )}
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// ARTICLE META — author + date (reading time removed)
// ─────────────────────────────────────────────
const ArticleMeta = ({
  article,
  categoryColor,
}: {
  article: IlmArticleDetail;
  categoryColor: string;
}) => {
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
          <Text variant="semibold" className="text-[15px] text-gray-900">
            {article.author.name}
          </Text>
          {article.author.isVerified && (
            <Icon
              name="check-decagram"
              size={16}
              color={BRAND_GREEN}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
        <Text className="text-[12px] text-gray-500 mt-[3px]">{date}</Text>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// AYAH BLOCK
// ─────────────────────────────────────────────
const AyahBlock = ({
  arabic,
  surah,
  ayah,
}: {
  arabic: string;
  surah: string;
  ayah: string;
}) => {
  const arabicNum = toArabicNumber(ayah);
  const surahAr = getSurahArabic(surah);

  return (
    <View
      style={{
        backgroundColor: "#F4F8F4",
        borderWidth: 1,
        borderColor: "#D9E8DB",
        borderRadius: 38,
        paddingHorizontal: 16,
        paddingVertical: 16,
        marginVertical: 18,
      }}
    >
      <Text
        style={{
          fontFamily: "KFGQPC Uthmanic Script HAFS Regular",
          fontSize: 24,
          lineHeight: 46,
          color: "#0B1A0F",
          textAlign: "center",
          writingDirection: "rtl",
        }}
      >
        {arabic}
        {" "}
        <Text
          style={{
            fontFamily: "KFGQPC Uthmanic Script HAFS Regular",
            fontSize: 34,
            color: "#000000",
            paddingHorizontal: 2,
          }}
        >
          {arabicNum}
        </Text>
        {" "}
        <Text
          style={{
            fontFamily: "KFGQPC Uthmanic Script HAFS Regular",
            fontSize: 19,
            color: "#000000",
          }}
        >
          [{surahAr}]
        </Text>
      </Text>
    </View>
  );
};

// ─────────────────────────────────────────────
// HADITH BLOCK
// ─────────────────────────────────────────────
const HadithBlock = ({
  text,
  collection,
  number,
  grade,
}: {
  text: string;
  collection: string;
  number: string;
  grade: string;
}) => {
  const isArabic = isRTLText(text);

  return (
    <View
      className="rounded-2xl my-5 overflow-hidden"
      style={{
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#EEF2EE",
      }}
    >
      <View className="flex-row">
        <View style={{ width: 5, backgroundColor: BRAND_GREEN }} />
        <View className="flex-1 p-5">
          <View className="flex-row items-center mb-3">
            <Icon name="format-quote-open" size={18} color={BRAND_GREEN} />
            <Text
              variant="semibold"
              className="text-[10.5px] tracking-widest text-gray-500 ml-2"
            >
              HADITH
            </Text>
          </View>
          <Text
            className="text-gray-800"
            style={{
              fontSize: 17,
              lineHeight: isArabic ? 36 : 28,
              textAlign: "justify",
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
                <Text variant="medium" className="text-[11px] text-gray-700">
                  {collection}
                  {number ? ` · ${number}` : ""}
                </Text>
              </View>
            ) : null}
            {grade ? (
              <View className="rounded-full px-2.5 py-1 bg-amber-50 mb-1">
                <Text variant="medium" className="text-[11px] text-amber-700">
                  {grade}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// BLOCK NODE — larger typography
// ─────────────────────────────────────────────
const BlockNode = ({ node }: { node: TipTapNode }) => {
  const text = extractText(node);

  switch (node.type) {
    case "heading": {
      const level = (node.attrs?.level as number) ?? 2;
      const size = level === 1 ? 26 : level === 2 ? 22 : 19;
      const isArabic = isRTLText(text);
      return (
        <Text
          variant="semibold"
          className="text-gray-900 mt-6 mb-3"
          style={{
            fontSize: size,
            lineHeight: size + 9,
            textAlign: isArabic ? "right" : "left",
            writingDirection: isArabic ? "rtl" : "ltr",
          }}
        >
          {text}
        </Text>
      );
    }

    case "paragraph": {
      const isArabic = isRTLText(text);
      return (
        <Text
          className="text-gray-700 mb-4"
          style={{
            fontSize: 17.5,
            lineHeight: isArabic ? 40 : 29,
            textAlign: "justify",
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
            className="italic text-gray-600"
            style={{
              fontSize: 17,
              lineHeight: isArabic ? 34 : 27,
              textAlign: "justify",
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
            <Text className="text-[12.5px] text-gray-500 text-center mt-2 italic">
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
            const isArabic = isRTLText(itemText);
            return (
              <View key={i} className="flex-row mb-2">
                <Text
                  className="text-gray-700 mr-2"
                  style={{
                    fontSize: 17,
                    lineHeight: isArabic ? 34 : 27,
                  }}
                >
                  {node.type === "orderedList" ? `${i + 1}.` : "•"}
                </Text>
                <Text
                  className="flex-1 text-gray-700"
                  style={{
                    fontSize: 17,
                    lineHeight: isArabic ? 34 : 27,
                    textAlign: "justify",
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

    default: {
      if (!text) return null;
      const isArabic = isRTLText(text);
      return (
        <Text
          className="text-gray-700 mb-4"
          style={{
            fontSize: 17.5,
            lineHeight: isArabic ? 40 : 29,
            textAlign: "justify",
            writingDirection: isArabic ? "rtl" : "ltr",
          }}
        >
          {text}
        </Text>
      );
    }
  }
};

// ─────────────────────────────────────────────
// TIPTAP RENDERER
// ─────────────────────────────────────────────
const TipTapRenderer = ({
  doc,
}: {
  doc: IlmArticleDetail["contentJson"];
}) => {
  if (!doc || !doc.content || !Array.isArray(doc.content)) return null;
  return (
    <View>
      {doc.content.map((node, idx) => (
        <BlockNode key={idx} node={node} />
      ))}
    </View>
  );
};

// ─────────────────────────────────────────────
// AUTHOR CARD — with light border
// ─────────────────────────────────────────────
const AuthorCard = ({ article }: { article: IlmArticleDetail }) => {
  if (!article.author.bio) return null;

  return (
    <View
      className="mt-8 p-5 rounded-2xl bg-gray-50"
      style={{
        borderWidth: 1,
        borderColor: "#E8EFEA",
      }}
    >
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
            <Text variant="semibold" className="text-[15px] text-gray-900">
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
          <Text className="text-[12px] text-gray-500 mt-[2px]">Author</Text>
        </View>
      </View>
      <Text className="text-[14px] text-gray-600 leading-6">
        {article.author.bio}
      </Text>
    </View>
  );
};

// ─────────────────────────────────────────────
// ACTION ROW — with bounce animation
// ─────────────────────────────────────────────
const ActionRow = ({
  liked,
  onToggleLike,
  onShare,
}: {
  liked: boolean;
  onToggleLike: () => void;
  onShare: () => void;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleLikePress = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight");

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.35,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();

    onToggleLike();
  }, [onToggleLike, scaleAnim]);

  return (
    <View className="flex-row items-center justify-between mt-8 mb-4 px-2">
      <TouchableOpacity
        onPress={handleLikePress}
        activeOpacity={0.8}
        className="flex-row items-center py-2.5 px-4 rounded-full"
        style={{
          backgroundColor: liked ? "#FEE9E9" : "#F5F7F6",
        }}
      >
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Icon
            name={liked ? "heart" : "heart-outline"}
            size={19}
            color={liked ? "#E53935" : "#555"}
          />
        </Animated.View>
        <Text
          variant="medium"
          className="ml-2 text-[14px]"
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
        <Icon name="share-variant-outline" size={18} color="#555" />
        <Text variant="medium" className="ml-2 text-[14px] text-gray-700">
          Share
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// ─────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────
const ReaderSkeleton = ({
  topInset,
  onBack,
}: {
  topInset: number;
  onBack: () => void;
}) => {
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
};

// ─────────────────────────────────────────────
// ERROR
// ─────────────────────────────────────────────
const ReaderError = ({
  onBack,
  onRetry,
  topInset,
}: {
  onBack: () => void;
  onRetry: () => void;
  topInset: number;
}) => {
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
        <Text variant="semibold" className="text-[17px] text-gray-900 mb-1">
          Couldn't load article
        </Text>
        <Text className="text-[14px] text-gray-500 text-center mb-5 leading-5">
          Please check your connection and try again
        </Text>
        <TouchableOpacity
          onPress={onRetry}
          activeOpacity={0.85}
          className="rounded-full px-6 py-2.5"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          <Text variant="medium" className="text-white text-[14px]">
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
const IlmReaderScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<IlmStackParamList, "IlmReader">>();
  const slug = route.params.slug;
  const insets = useSafeAreaInsets();

  const { article, isLoading, isError, refetch } = useIlmArticle(slug ?? null);

  // Reading progress
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  const scrollRange = Math.max(1, contentHeight - viewportHeight);

  const progress = scrollY.interpolate({
    inputRange: [0, scrollRange],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  // ── Like state (lifted here so double-tap can toggle it) ──
  const [liked, setLiked] = useState(false);
  const lastTapRef = useRef(0);

  // ── Flying heart animation ──
  const [showBigHeart, setShowBigHeart] = useState(false);
  const bigHeartOpacity = useRef(new Animated.Value(0)).current;
  const bigHeartScale = useRef(new Animated.Value(0.4)).current;

  const playBigHeart = useCallback(() => {
    setShowBigHeart(true);
    bigHeartOpacity.setValue(1);
    bigHeartScale.setValue(0.4);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(bigHeartScale, {
          toValue: 1.15,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(bigHeartScale, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(400),
        Animated.timing(bigHeartOpacity, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => setShowBigHeart(false));
  }, [bigHeartOpacity, bigHeartScale]);

  const triggerHaptic = useCallback(
    (type: "light" | "medium" = "light") => {
      ReactNativeHapticFeedback.trigger(
        type === "light" ? "impactLight" : "impactMedium",
        { enableVibrateFallback: true, ignoreAndroidSystemSettings: false }
      );
    },
    []
  );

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

  const handleToggleLike = useCallback(() => {
    setLiked((v) => !v);
  }, []);

  // ── Double-tap handler ──
  const handleContentTap = useCallback(() => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Double tap detected
      if (!liked) {
        ReactNativeHapticFeedback.trigger("impactMedium");
        setLiked(true);
        playBigHeart();
      } else {
        // Already liked — just replay the heart for feedback
        playBigHeart();
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  }, [liked, playBigHeart]);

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

  const categoryColor = article.category.color ?? DEFAULT_CATEGORY_COLOR;

  return (
    <View className="flex-1 bg-white">
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      {/* Curved arch header */}
      <View style={{ zIndex: 45 }}>
        <CurvedHeader
          width={SCREEN_WIDTH}
          height={insets.top + 12}
          archHeight={18}
          color="#FFFFFF"
          progress={progress}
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
        {/* Wrap scrollable content in TouchableWithoutFeedback for double-tap */}
        <TouchableWithoutFeedback onPress={handleContentTap}>
          <View>
            <Hero article={article} />

            <View
              className="bg-white -mt-8 rounded-t-[32px] px-6 pt-8"
              style={{ paddingBottom: 24 }}
            >
              <ArticleMeta
                article={article}
                categoryColor={categoryColor}
              />

              <View className="h-[1px] bg-gray-100 my-5" />

              <TipTapRenderer doc={article.contentJson} />

              <AuthorCard article={article} />

              <ActionRow
                liked={liked}
                onToggleLike={handleToggleLike}
                onShare={handleShare}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Animated.ScrollView>

      {/* Big flying heart — only visible after double tap */}
      {showBigHeart && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            opacity: bigHeartOpacity,
            transform: [{ scale: bigHeartScale }],
          }}
        >
          <Icon name="heart" size={120} color="#E53935" />
        </Animated.View>
      )}
    </View>
  );
};

export default IlmReaderScreen;
