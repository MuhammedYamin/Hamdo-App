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
import { useState, useEffect, useMemo, useRef, useCallback, startTransition } from "react";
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
const TAB_CONTAINER_WIDTH = SCREEN_WIDTH - 48;
const TAB_WIDTH = TAB_CONTAINER_WIDTH / 4; // Use this everywhere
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




// Outside the component (Evaluated once when app loads)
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

  // --- Local UI States ---
  const [isReady, setIsReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("Surah");
  const [searchQuery, setSearchQuery] = useState("");

  // Dynamic User Data States
  const [savedBookmarks, setSavedBookmarks] = useState<BookmarkItem[]>([]);
  const [quickAccessSurahs, setQuickAccessSurahs] = useState<SurahItem[]>([]);

  // --- Animation & Scrolling Refs ---
  const horizontalPagerRef = useRef<FlatList>(null);
  const isAnimating = useRef(false);
  const isUserDragging = useRef(false);
  const prevTabIndexRef = useRef(0);

  const initialTabIndex = TAB_ORDER[activeTab] || 0;
  const tabPositionX = useRef(new Animated.Value(initialTabIndex * TAB_WIDTH + 1)).current;
  const tabScaleX = useRef(new Animated.Value(1)).current;

  const [containerWidth, setContainerWidth] = useState(0);
  const tabWidth = containerWidth > 0 ? (containerWidth - 8) / TABS.length : 0; // 8 = left padding (4) + right padding (4)

  // Deferred initial render to keep navigation transition smooth
  useEffect(() => {
    startTransition(() => {
      setIsReady(true);
    });
  }, []);

  // Sync bookmarks and quick access whenever screen comes back into focus
  useFocusEffect(
    useCallback(() => {
      setSavedBookmarks(getBookmarks());
      setQuickAccessSurahs(getQuickAccessList());
    }, [])
  );

  // Trigger haptic feedback safely
  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight", {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  // --- Animated Indicator Controller ---
  useEffect(() => {
    if (tabWidth === 0) return;

    const currentValidIndex = TAB_ORDER[activeTab];
    const targetPosition = currentValidIndex * tabWidth;
    const indexDistance = Math.abs(currentValidIndex - prevTabIndexRef.current);

    prevTabIndexRef.current = currentValidIndex;
    const peakStretch = indexDistance === 0 ? 1 : 1 + Math.min(indexDistance * 0.12, 0.35);

    Animated.parallel([
      Animated.spring(tabPositionX, {
        toValue: targetPosition,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }),
      Animated.sequence([
        Animated.timing(tabScaleX, {
          toValue: peakStretch,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.spring(tabScaleX, {
          toValue: 1,
          useNativeDriver: true,
          friction: 6,
          tension: 45,
        }),
      ]),
    ]).start();
  }, [activeTab, tabWidth, tabPositionX, tabScaleX]);
  // --- Memoized Search Filters ---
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
      const verseText = bookmark.verseText?.toLowerCase() || "";
      const pageNum = bookmark.pageNumber?.toString() || "";
      const surahNum = bookmark.surahNumber?.toString() || "";
      const verseNum = bookmark.verseNumber?.toString() || "";

      return (
        surahNameEn.includes(query) ||
        surahNameAr.includes(query) ||
        verseText.includes(query) ||
        pageNum === query ||
        surahNum === query ||
        verseNum === query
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

  // --- Navigation & Action Handlers ---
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

  // --- Tab Switch & Pager Logic ---
  // 1. Updated Tab Switch Handler
  const handleTabSwitch = useCallback((tab: TabType) => {
    if (activeTab === tab) return;

    // Explicitly mark that this is a button tap, NOT a manual swipe drag
    isUserDragging.current = false;
    setActiveTab(tab);
    triggerHaptic();

    horizontalPagerRef.current?.scrollToOffset({
      offset: TAB_ORDER[tab] * SCREEN_WIDTH,
      animated: true,
    });
  }, [activeTab, triggerHaptic]);

  // 2. Updated Scroll Listener
  const handleScrollUpdate = useCallback((e: any) => {
    // ONLY sync activeTab if the user is physically dragging/swiping the screen
    if (!isUserDragging.current) return;

    const offsetX = e.nativeEvent.contentOffset.x;
    const prospectiveIndex = Math.max(
      0,
      Math.min(Math.round(offsetX / SCREEN_WIDTH), TABS.length - 1)
    );
    const targetTab = TABS[prospectiveIndex];

    if (targetTab && activeTab !== targetTab) {
      setActiveTab(targetTab);
    }
  }, [activeTab]);

  // --- Row Renderers ---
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
              navigation.goBack();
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
                  onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
                  style={{
                    flexDirection: "row",
                    backgroundColor: "#F9FAFB",
                    borderRadius: 16,
                    padding: 4,
                    position: "relative",
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  {tabWidth > 0 && (
                  <Animated.View
                    style={{
                      position: "absolute",
                      top: 4,
                      bottom: 4,
                      width: TAB_WIDTH - 2,
                      backgroundColor: "#047857",
                      borderRadius: 12,
                      transform: [{ translateX: tabPositionX }, { scaleX: tabScaleX }],
                      shadowColor: "#047857",
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.2,
                      shadowRadius: 6,
                      elevation: 2,
                    }}
                  />
)}
                  {TABS.map((tab) => {
                    const isActive = activeTab === tab;
                    return (
                      <Pressable
                        key={tab}
                        onPress={() => handleTabSwitch(tab)}
                        style={{ flex: 1, paddingVertical: 10, alignItems: "center", justifyContent: "center", zIndex: 10 }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            color: isActive ? "#FFFFFF" : "#6B7280",
                            fontSize: 11,
                            fontWeight: "600",
                            textAlign: "center",
                            width: "100%",
                          }}
                        >
                          {tab}
                        </Text>
                      </Pressable>
                    );
                  })}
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
                <FlatList
                  ref={horizontalPagerRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={TABS}
                  keyExtractor={(item) => item}
                  getItemLayout={(_, index) => ({
                    length: SCREEN_WIDTH,
                    offset: SCREEN_WIDTH * index,
                    index,
                  })}
                  onScrollBeginDrag={() => {
                    isUserDragging.current = true;
                  }}
                  onScroll={handleScrollUpdate}
                  onScrollAnimationEnd={() => {
                    isAnimating.current = false;
                    isUserDragging.current = false;
                  }}
                  onMomentumScrollEnd={() => {
                    isUserDragging.current = false;
                    isAnimating.current = false;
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
