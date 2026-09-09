import {
  View,
  Dimensions,
  ImageBackground,
  TextInput,
  Pressable,
  ScrollView,
  FlatList,
  Image,
  Animated,
  TouchableOpacity,
  ActivityIndicator
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../../../../components/TextWrapper";
import { SafeAreaView } from "react-native-safe-area-context";
import { SurahRow, JuzRow, AudioRow, SurahItem, JuzListItem, SavedRowItem, AudioRowItem } from "./QuranRowRender";
import QuickAccessFrame from "../../../../components/QuickAccessSurahFrame";
import { getLastReadSurah } from "../../../../utils/storage";
import { useFocusEffect } from "@react-navigation/native";
import { getBookmarks, toggleBookmark } from "../../../../utils/storage";
import { BookmarkItem } from '../../../../utils/storage';
import { SURAH_START_PAGES } from "../../../../services/surahPageMapping";
import { NowPlayingBanner } from "./NowPlayingBanner";
import { SURAH_LIST, JUZ_LIST } from "../../../../services/quranStaticData";
import { useAudioContext } from '../../../../context/AudioContext';

const BG_IMAGE = require("../../../../../assets/images/ziker_bg.webp");
const QURAN_HEADER_ICON = require("../../../../../assets/images/icons/quran-kareem.webp");

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

const INITIAL_CONTAINER_WIDTH = SCREEN_WIDTH - 72;

type TabType = "Surah" | "Juz" | "Audio" | "Saved";

const PLACEHOLDERS: Record<TabType, string> = {
  Surah: "Search surah name or number",
  Juz: "Search juz or surah",
  Audio: "Search recitations",
  Saved: "Search bookmarks or page",
};

const TAB_ORDER: Record<TabType, number> = {
  Surah: 0,
  Juz: 1,
  Audio: 2,
  Saved: 3,
};

const TABS: TabType[] = ["Surah", "Juz", "Audio", "Saved"];

// Animated FlatList for scroll events
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

const SURAH_MAP = new Map(SURAH_LIST.map((s) => [s.id, s]));
const DEFAULT_QUICK_IDS = [36, 67, 56, 44, 32];

const getQuickAccessList = () => {
  const lastReadId = getLastReadSurah();
  const combinedIds = (lastReadId && SURAH_MAP.has(lastReadId))
    ? [lastReadId, ...DEFAULT_QUICK_IDS.filter((id) => id !== lastReadId)]
    : DEFAULT_QUICK_IDS;

  return combinedIds
    .map((id) => SURAH_MAP.get(id))
    .filter((s): s is SurahItem => s !== undefined);
};

export default function QuranHomeScreen() {
  const navigation = useNavigation<any>();
  const { setCurrentlyPlayingSurah, selectedReciter } = useAudioContext();

  const [isReady, setIsReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("Surah");
  const [searchQuery, setSearchQuery] = useState("");

  // Data states
  const [savedBookmarks, setSavedBookmarks] = useState<BookmarkItem[]>([]);
  const [quickAccessSurahs, setQuickAccessSurahs] = useState<SurahItem[]>([]);

  // Scroll tracking & tab indicator
  const horizontalPagerRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = useState(INITIAL_CONTAINER_WIDTH);
  const [isMeasured, setIsMeasured] = useState(false);
  const tabWidth = containerWidth > 0 ? (containerWidth - 8) / TABS.length : 0;
  const currentScrollXRef = useRef(0);
  const currentTabIndexRef = useRef(0); // defaults to Surah



  // Interpolate scroll position to indicator position (always used)
  const scrollTabPositionX = useMemo(() => {
    if (tabWidth > 0) {
      return scrollX.interpolate({
        inputRange: TABS.map((_, i) => i * SCREEN_WIDTH),
        outputRange: TABS.map((_, i) => i * tabWidth),
        extrapolate: "clamp",
      });
    }
    // Fallback if width not set yet
    return new Animated.Value(0);
  }, [tabWidth, scrollX]);


  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);


  // Deferred initial render
  useFocusEffect(
    useCallback(() => {
      // Load bookmarks and quick access (can be synchronous)
      setSavedBookmarks(getBookmarks());
      setQuickAccessSurahs(getQuickAccessList());

      // Restore scroll position after render
      const timer = setTimeout(() => {
        if (horizontalPagerRef.current) {
          const offset = currentTabIndexRef.current * SCREEN_WIDTH;
          horizontalPagerRef.current.scrollToOffset({ offset, animated: false });
          const tab = TABS[currentTabIndexRef.current];
          if (tab && tab !== activeTab) {
            setActiveTab(tab);
          }
        }
      }, 50); // small delay to ensure list is ready

      return () => clearTimeout(timer);
    }, []) // empty deps so it runs every focus
  );


  // Load bookmarks and quick access on focus
  useFocusEffect(
    useCallback(() => {
      setSavedBookmarks(getBookmarks());
      setQuickAccessSurahs(getQuickAccessList());
    }, [])
  );

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight", {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  // Filtered data
  const filteredSurahs = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return SURAH_LIST;
    return SURAH_LIST.filter(
      (surah) =>
        surah.name_en.toLowerCase().includes(query) ||
        surah.number.toString() === query
    );
  }, [searchQuery]);

  const filteredJuzs = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return JUZ_LIST;
    return JUZ_LIST.filter(
      (juz) =>
        juz.juz_number.toString() === query ||
        juz.surah_names.some((name) => name.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  const filteredBookmarks = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return savedBookmarks;
    return savedBookmarks.filter((bookmark) => {
      const surahNameEn = bookmark.surahNameEn?.toLowerCase() || "";
      const surahNameAr = bookmark.surahNameAr?.toLowerCase() || "";
      const pageNum = bookmark.pageNumber?.toString() || "";
      return (
        surahNameEn.includes(query) ||
        surahNameAr.includes(query) ||
        pageNum === query
      );
    });
  }, [searchQuery, savedBookmarks]);

  const filteredAudioSurahs = useMemo<AudioRowItem[]>(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return SURAH_START_PAGES;
    return SURAH_START_PAGES.filter(
      (surah: AudioRowItem) =>
        surah.nameTransliterated.toLowerCase().includes(query) ||
        surah.number.toString() === query ||
        surah.nameArabic.includes(query)
    );
  }, [searchQuery]);

  // --- Navigation handlers ---
  const handleSurahPress = useCallback((surahId: number) => {
    triggerHaptic();
    navigation.navigate("QuranReader", { mode: "surah", targetId: surahId });
  }, [navigation, triggerHaptic]);

  const handleJuzPress = useCallback((juzId: number) => {
    triggerHaptic();
    navigation.navigate("QuranReader", { mode: "juz", targetId: juzId });
  }, [navigation, triggerHaptic]);

  const handleAudioPress = useCallback((item: AudioRowItem) => {
    triggerHaptic();
    setCurrentlyPlayingSurah(item);
    navigation.navigate("AudioPlayer", {
      surah: item,
      reciter: selectedReciter,
    });
  }, [navigation, selectedReciter, setCurrentlyPlayingSurah, triggerHaptic]);

  const handleUnsave = useCallback((item: BookmarkItem) => {
    toggleBookmark(item);
    setSavedBookmarks(getBookmarks());
  }, []);

  const handleBookmarkItemPress = useCallback((item: BookmarkItem) => {
    triggerHaptic();
    navigation.navigate("QuranReader", {
      mode: "page",
      targetId: item.pageNumber || 1,
    });
  }, [navigation, triggerHaptic]);

  // --- Tab switch handler (simplified) ---
  const handleTabSwitch = useCallback((tab: TabType) => {
    if (activeTab === tab) return;
    const tabIndex = TAB_ORDER[tab];
    triggerHaptic();
    setActiveTab(tab); // optimistic update

    // Cancel any ongoing scroll animation by jumping to the current position
    horizontalPagerRef.current?.scrollToOffset({
      offset: currentScrollXRef.current,
      animated: false,
    });

    // Start new smooth animation to the target tab
    horizontalPagerRef.current?.scrollToOffset({
      offset: tabIndex * SCREEN_WIDTH,
      animated: true,
    });
    currentTabIndexRef.current = TAB_ORDER[tab];
  }, [activeTab, triggerHaptic]);

  // --- Row renderers ---
  const renderSurahRow = useCallback(
    ({ item }: { item: SurahItem }) => <SurahRow item={item} onPress={handleSurahPress} />,
    [handleSurahPress]
  );

  const renderJuzRow = useCallback(
    ({ item }: { item: JuzListItem }) => <JuzRow item={item} onPress={handleJuzPress} />,
    [handleJuzPress]
  );

  const renderAudioRow = useCallback(
    ({ item }: { item: AudioRowItem }) => <AudioRow item={item} onPress={handleAudioPress} />,
    [handleAudioPress]
  );

  const renderEmptyTabState = (title: string, iconName: string) => (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 }}>
      <View style={{ backgroundColor: "#ECFDF5", padding: 16, borderRadius: 999, marginBottom: 12 }}>
        <Icon name={iconName} size={32} color="#059669" />
      </View>
      <Text style={{ color: "#374151", fontSize: 16, marginBottom: 4, fontWeight: "500" }}>
        {title}
      </Text>
      <Text style={{ color: "#9CA3AF", fontSize: 13 }}>Bookmark pages to access here</Text>
    </View>
  );

  return (
    <View className="flex-1 bg-[#121212]">
      {/* Background Gradient */}
      <LinearGradient
        colors={["#90c292", "#1B5E20", "#132C1D", "#121212"]}
        locations={[0, 0.3, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.2, y: 0.5 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.6 }}
      />

      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        {/* Top Header */}
        <View className="flex-row justify-between items-center px-6 mb-6 mt-4">
          <TouchableOpacity
            onPress={() => {
              triggerHaptic();
              requestAnimationFrame(() => {
                navigation.goBack();
              });
            }}
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center border border-white/10"
          >
            <Icon name="arrow-left" size={20} color="white" />
          </TouchableOpacity>

          <Image
            source={QURAN_HEADER_ICON}
            style={{ width: 200, height: 70, tintColor: "#FFFFFF" }}
            resizeMode="contain"
          />
          <View className="w-10" />
        </View>

        {/* Main Content Container */}
        <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden shadow-2xl">
          <ImageBackground source={BG_IMAGE} resizeMode="cover" className="flex-1 w-full">
            <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
              {/* Search Bar & Tabs Container Card */}
              <View
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 24,
                  padding: 12,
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
                {/* Search Bar */}
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingBottom: 12 }}>
                  <View style={{ backgroundColor: "#ECFDF5", padding: 8, borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="magnify" size={20} color="#059669" />
                  </View>
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder={PLACEHOLDERS[activeTab]}
                    placeholderTextColor="#9CA3AF"
                    style={{ flex: 1, marginLeft: 14, padding: 0, fontSize: 13, fontWeight: "500", color: "#1F2937" }}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={() => {
                        triggerHaptic();
                        setSearchQuery("");
                      }}
                      style={{ padding: 6 }}
                    >
                      <Icon name="close-circle" size={18} color="#9CA3AF" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={{ height: 1, backgroundColor: "#F3F4F6", marginHorizontal: 6, marginBottom: 12 }} />

                {/* Tabs Indicator Bar */}
                <View
                  onLayout={(e) => {
                      const measuredWidth = e.nativeEvent.layout.width;
                      if (measuredWidth > 0) {
                        setContainerWidth(measuredWidth);
                        setIsMeasured(true);
                      }
                    }}
                  style={{
                    flexDirection: "row",
                    backgroundColor: "#F3F4F6",
                    borderRadius: 16,
                    padding: 4,
                    position: "relative",
                    alignItems: "center",
                    width: "100%",
                    height: 44,
                  }}
                >
                  {/* Static tabs */}
                  {TABS.map((tab) => (
                    <Pressable
                      key={tab}
                      onPress={() => handleTabSwitch(tab)}
                      style={{
                        flex: 1,
                        height: "100%",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        variant="medium"
                        style={{
                          color: "#6B7280",
                          fontSize: 12,
                          textAlign: "center",
                          includeFontPadding: false,
                        }}
                      >
                        {tab}
                      </Text>
                    </Pressable>
                  ))}

                  {/* Moving green capsule with white text overlay */}
                  {tabWidth > 0 && (
                    <Animated.View
                      pointerEvents="none"
                      style={{
                        position: "absolute",
                        top: 4,
                        bottom: 4,
                        left: 4,
                        width: tabWidth,
                        backgroundColor: "#047857",
                        borderRadius: 12,
                        transform: [{ translateX: scrollTabPositionX }], // Only one animated value
                        shadowColor: "#047857",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.25,
                        shadowRadius: 6,
                        elevation: 3,
                        overflow: "hidden",
                        zIndex: 2,
                        opacity: isMeasured ? 1 : 0,
                      }}
                    >
                      <Animated.View
                        style={{
                          flexDirection: "row",
                          width: tabWidth * TABS.length,
                          height: "100%",
                          alignItems: "center",
                          transform: [{ translateX: Animated.multiply(scrollTabPositionX, -1) }],
                        }}
                      >
                        {TABS.map((tab) => (
                          <View
                            key={`overlay-${tab}`}
                            style={{
                              width: tabWidth,
                              height: "100%",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Text
                              numberOfLines={1}
                              variant="semibold"
                              style={{
                                color: "#FFFFFF",
                                fontSize: 12,
                                textAlign: "center",
                                includeFontPadding: false,
                              }}
                            >
                              {tab}
                            </Text>
                          </View>
                        ))}
                      </Animated.View>
                    </Animated.View>
                  )}
                </View>
              </View>
            </View>

            {/* Now Playing Mini Player Bar */}
            <NowPlayingBanner navigation={navigation} triggerHaptic={triggerHaptic} />

            {/* Horizontal Paging View */}
            <View style={{ flex: 1 }}>
              {!isReady ? (
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                  <ActivityIndicator size="large" color="#059669" />
                </View>
              ) : (
                <AnimatedFlatList
                  ref={horizontalPagerRef as any}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={TABS}
                  keyExtractor={(item) => item as string}
                  getItemLayout={(_, index) => ({
                    length: SCREEN_WIDTH,
                    offset: SCREEN_WIDTH * index,
                    index,
                  })}
                  onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                    {
                      useNativeDriver: true,
                      listener: (event: any) => {
                        currentScrollXRef.current = event.nativeEvent.contentOffset.x;
                      },
                    }
                  )}
                  onMomentumScrollEnd={(e: any) => {
                    const targetIndex = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                    currentTabIndexRef.current = targetIndex;
                    setActiveTab(TABS[targetIndex]);
                  }}
                  scrollEventThrottle={16}
                  style={{ flex: 1 }}
                  renderItem={({ item: currentTabTrack }) => {
                    let trackData: any[] = [];
                    let trackRenderRow: ({ item }: { item: any }) => any = () => null;

                    if (currentTabTrack === "Surah") {
                      trackData = filteredSurahs;
                      trackRenderRow = renderSurahRow;
                    } else if (currentTabTrack === "Juz") {
                      trackData = filteredJuzs;
                      trackRenderRow = renderJuzRow;
                    } else if (currentTabTrack === "Audio") {
                      trackData = filteredAudioSurahs;
                      trackRenderRow = renderAudioRow;
                    }

                    return (
                      <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                        {currentTabTrack === "Saved" ? (
                          filteredBookmarks && filteredBookmarks.length > 0 ? (
                            <FlatList
                              data={filteredBookmarks}
                              keyExtractor={(item) => item.id}
                              renderItem={({ item }) => (
                                <SavedRowItem
                                  item={item}
                                  onPress={handleBookmarkItemPress}
                                  onUnsave={handleUnsave}
                                />
                              )}
                              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
                              showsVerticalScrollIndicator={false}
                            />
                          ) : (
                            renderEmptyTabState(
                              searchQuery ? "No Matching Bookmarks" : "Saved Pages",
                              "bookmark-outline"
                            )
                          )
                        ) : (
                          <FlatList
                            data={trackData}
                            keyExtractor={(item, index) => String(item?.number ?? item?.id ?? index)}
                            renderItem={trackRenderRow}
                            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
                            showsVerticalScrollIndicator={false}
                            removeClippedSubviews={true}
                            initialNumToRender={6}
                            maxToRenderPerBatch={4}
                            windowSize={3}
                            updateCellsBatchingPeriod={40}
                            ListHeaderComponent={
                              currentTabTrack === "Surah" && searchQuery === "" ? (
                                <View className="mb-3">
                                  <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled>
                                    {quickAccessSurahs.map((surah) => {
                                      const surahNum = surah.number || surah.id;
                                      return (
                                        <QuickAccessFrame
                                          key={`quick-${surah.id}`}
                                          surahNum={surahNum}
                                          englishName={surah.name_en}
                                          arabicName={surah.name_ar}
                                          onPress={() => handleSurahPress(surah.id)}
                                        />
                                      );
                                    })}
                                  </ScrollView>
                                </View>
                              ) : null
                            }
                          />
                        )}
                      </View>
                    );
                  }}
                />
              )}
            </View>
          </ImageBackground>
        </View>
      </SafeAreaView>
    </View>
  );
}
