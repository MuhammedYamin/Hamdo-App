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
  Platform,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from "../../../../components/TextWrapper";
import { SafeAreaView } from "react-native-safe-area-context";
import { quranDbService } from "../../../../services/quranDbService";
import { SurahRow, JuzRow, AudioRow, SurahItem, JuzListItem, SavedRowItem, AudioRowItem } from "./QuranRowRender";
import QuickAccessFrame from "../../../../components/QuickAccessSurahFrame";
import { getLastReadSurah } from "../../../../utils/storage";
import { useFocusEffect } from "@react-navigation/native";
import { getBookmarks, toggleBookmark } from "../../../../utils/storage";
import { BookmarkItem } from '../../../../utils/storage';
import { SURAH_START_PAGES, SurahPageInfo } from "../../../../services/surahPageMapping";
import { Reciter } from "../../../../utils/quranAudio";
import TrackPlayer, { useIsPlaying } from 'react-native-track-player';
import { useAudioContext } from "../../../../context/AudioContext";
import { NowPlayingBanner } from "./NowPlayingBanner";


const DEFAULT_RECITER: Reciter = {
  id: "mishary",
  name: "Mishary Rashid Alafasy",
  path: "Alafasy_128kbps",
  serverUrl: "https://server8.mp3quran.net/afs/",
};




const fontCss = Platform.select({
    android: `
        @font-face {
            font-family: 'surah_names';
            src: url('file:///android_asset/fonts/surah_names.ttf') format('truetype'),
                 url('file:///android_asset/surah_names.ttf') format('truetype');
        }
    `,
    ios: `
        @font-face {
            font-family: 'surah_names';
            src: url('surah_names.ttf') format('truetype');
        }
    `,
}) || '';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");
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

export default function QuranHomeScreen() {
    const navigation = useNavigation<any>();
    const [bgImage] = useState(require("../../../../../assets/images/ziker_bg.webp"));
    const [activeTab, setActiveTab] = useState<TabType>("Surah");
    const [searchQuery, setSearchQuery] = useState("");
    const [allSurahs, setAllSurahs] = useState<SurahItem[]>([]);
    const [quickAccessSurahs, setQuickAccessSurahs] = useState<SurahItem[]>([]);
    const [juzs, setJuzs] = useState<JuzListItem[]>([]);
    const horizontalPagerRef = useRef<FlatList>(null);
    const [tabContainerWidthState, setTabContainerWidthState] = useState(0);
    const tabPositionX = useRef(new Animated.Value(0)).current;
    const tabScaleX = useRef(new Animated.Value(1)).current;
    const [showPager, setShowPager] = useState(false);
    const isAnimating = useRef(false);
    const isUserDragging = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
    const { playing: isPlaying } = useIsPlaying();
  const [savedBookmarks, setSavedBookmarks] = useState<BookmarkItem[]>([]);
  const {
      currentlyPlayingSurah,
      setCurrentlyPlayingSurah,
      selectedReciter,
    } = useAudioContext();



    const triggerHaptic = () => {
        ReactNativeHapticFeedback.trigger("impactLight", {
            enableVibrateFallback: true,
            ignoreAndroidSystemSettings: false,
        });
    };



    const togglePlayPause = useCallback(async () => {
      triggerHaptic();
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        await TrackPlayer.play();
      }
    }, [isPlaying]);

    const handleStopAudio = useCallback(async () => {
      triggerHaptic();
      await TrackPlayer.reset();
      setCurrentlyPlayingSurah(null);
    }, []);

  const tabProgress = useRef(new Animated.Value(0)).current;

    const fetchSurahData = useCallback(async () => {
        try {
            let surahList = allSurahs;

            if (surahList.length === 0) {
                const db = quranDbService.connectToDatabase();
                const result = await db.execute(`
                    SELECT sora AS id, sora AS number, sora_name_ar AS name_ar, sora_name_en AS name_en, COUNT(id) AS total_verses
                    FROM quran GROUP BY sora ORDER BY sora ASC;
                `);

                if (result?.rows) {
                    surahList = result.rows as unknown as SurahItem[];
                    setAllSurahs(surahList);
                }
            }

            if (surahList.length > 0) {
                const defaultQuickIds = [36, 67, 56, 44, 32];
                const lastReadId = getLastReadSurah();

                let combinedIds: number[] = [];
                if (lastReadId && surahList.some((s) => s.id === lastReadId)) {
                    combinedIds = [lastReadId, ...defaultQuickIds.filter((id) => id !== lastReadId)];
                } else {
                    combinedIds = defaultQuickIds;
                }

                const quickSurahsOrdered = combinedIds
                    .map((id) => surahList.find((s) => s.id === id))
                    .filter((s): s is SurahItem => s !== undefined);

                setQuickAccessSurahs(quickSurahsOrdered);
            }
        } catch (error) {
            console.error("[Quran Home Surah Fetch Error]", error);
        }
    }, [allSurahs]);

    const fetchJuzData = useCallback(async () => {
        if (juzs.length > 0) return;
        try {
            const db = quranDbService.connectToDatabase();
            const result = await db.execute(`
                SELECT jozz AS id, jozz AS juz_number, MIN(page) AS start_page, MAX(page) AS end_page, GROUP_CONCAT(DISTINCT sora_name_en) AS surah_names_raw
                FROM quran GROUP BY jozz ORDER BY jozz ASC;
            `);
            if (result?.rows) {
                const parsedJuzs = (result.rows as unknown as any[]).map((juz) => ({
                    id: juz.id,
                    juz_number: juz.juz_number,
                    start_page: juz.start_page,
                    end_page: juz.end_page,
                    surah_names: juz.surah_names_raw ? juz.surah_names_raw.split(",").map((s: string) => s.trim()) : [],
                    name_ar: `الجزء ${juz.juz_number}`,
                }));
                setJuzs(parsedJuzs);
            }
        } catch (error) {
            console.error("[Quran Home Juz Fetch Error]", error);
        }
    }, [juzs.length]);

    const filteredSurahs = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        if (query === "") return allSurahs;
        return allSurahs.filter(
            (surah) =>
            surah.name_en.toLowerCase().includes(query) ||
            surah.number.toString() === query
        );
    }, [searchQuery, allSurahs]);

    const filteredJuzs = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        if (query === "") return juzs;
        return juzs.filter(
            (juz) =>
                juz.juz_number.toString() === query ||
                juz.surah_names.some((name) => name.toLowerCase().includes(query))
        );
    }, [searchQuery, juzs]);

    const filteredBookmarks = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        if (query === "") return savedBookmarks;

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
      if (!searchQuery || !searchQuery.trim()) {
        return SURAH_START_PAGES;
      }
      const query = searchQuery.toLowerCase().trim();
      return SURAH_START_PAGES.filter(
        (surah: AudioRowItem) =>
          surah.nameTransliterated.toLowerCase().includes(query) ||
          surah.number.toString() === query ||
          surah.nameArabic.includes(query)
      );
    }, [searchQuery]);





    const handleSurahPress = useCallback(
      (surahId: number) => {
        triggerHaptic();
            navigation.navigate("QuranReader", { mode: "surah", targetId: surahId });
        },
        [navigation]
    );

    const handleJuzPress = useCallback(
        (juzId: number) => {
            triggerHaptic();
            navigation.navigate("QuranReader", { mode: "juz", targetId: juzId });
        },
        [navigation]
    );


    const handleAudioPress = useCallback(
      (item: AudioRowItem) => {
        triggerHaptic();
        setCurrentlyPlayingSurah(item);
        navigation.navigate("AudioPlayer", {
          surah: item,
          reciter: selectedReciter
        });
      },
      [navigation, selectedReciter]
    );

    const handleUnsave = useCallback((item: BookmarkItem) => {
      toggleBookmark(item);
      setSavedBookmarks(getBookmarks());
    }, []);

    const handleBookmarkItemPress = useCallback(
      (item: BookmarkItem) => {
        triggerHaptic();
        navigation.navigate("QuranReader", {
          mode: "page",
          targetId: item.pageNumber || 1,
        });
      },
      [navigation]
    );

    const renderSurahRow = useCallback(
        ({ item }: { item: SurahItem }) => <SurahRow item={item} onPress={handleSurahPress} />,
        [handleSurahPress]
    );

    const renderJuzRow = useCallback(
        ({ item }: { item: JuzListItem }) => <JuzRow item={item} onPress={handleJuzPress} />,
        [handleJuzPress]
    );


    const renderAudioRow = useCallback(
      ({ item }: { item: AudioRowItem }) => (
        <AudioRow item={item} onPress={handleAudioPress} />
      ),
      [handleAudioPress]
    );

    const prevTabIndexRef = useRef(0);

    const handleTabSwitch = (tab: TabType) => {
        if (isAnimating.current || activeTab === tab) return;

        isAnimating.current = true;
        setActiveTab(tab);
        triggerHaptic();

        horizontalPagerRef.current?.scrollToOffset({
            offset: TAB_ORDER[tab] * SCREEN_WIDTH,
            animated: true,
        });
    };

    const handleScrollUpdate = (e: any) => {
        const offsetX = e.nativeEvent.contentOffset.x;
        if (!isUserDragging.current && isAnimating.current) return;

        const prospectiveIndex = Math.round(offsetX / SCREEN_WIDTH);
        const targetTab = TABS[prospectiveIndex];

        if (targetTab && activeTab !== targetTab) {
            setActiveTab(targetTab);
        }
    };

    const renderEmptyTabState = (title: string, iconName: string) => (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: "center", paddingTop: 80 }}>
            <View style={{ backgroundColor: "#ECFDF5", padding: 16, borderRadius: 999, marginBottom: 12 }}>
                <Icon name={iconName} size={32} color="#059669" />
            </View>
            <Text variant="medium" style={{ color: "#374151", fontSize: 16, marginBottom: 4 }}>
                {title}
            </Text>
            <Text style={{ color: "#9CA3AF", fontSize: 13 }}>Coming Soon</Text>
        </View>
    );

    useEffect(() => {
        const targetValue = activeTab === "Surah" ? 0 : 1;
        Animated.spring(tabProgress, {
            toValue: targetValue,
            friction: 8,
            tension: 45,
            useNativeDriver: true,
        }).start();
    }, [activeTab, tabProgress]);

    useFocusEffect(
        useCallback(() => {
          fetchSurahData();
          setSavedBookmarks(getBookmarks());
        }, [fetchSurahData])
    );

    useEffect(() => {
        if (tabContainerWidthState === 0) return;

        const tabWidth = tabContainerWidthState / 4;
        const currentValidIndex = TAB_ORDER[activeTab];
        const targetPosition = currentValidIndex * tabWidth + 1;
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
    }, [activeTab, tabContainerWidthState, tabPositionX, tabScaleX]);

    useEffect(() => {
        const unsubscribe = navigation.addListener("transitionEnd", async () => {
           setIsLoading(true);
          await Promise.all([fetchSurahData(), fetchJuzData()]);
          setShowPager(true);
          setIsLoading(false);
        });
        return unsubscribe;
    }, [navigation, fetchSurahData, fetchJuzData]);

    return (
        <View className="flex-1 bg-[#121212]">
            <LinearGradient
                colors={["#90c292", "#1B5E20", "#132C1D", "#121212"]}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1.2, y: 0.5 }}
                style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.6 }}
            />

            <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>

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
                        source={require("../../../../../assets/images/icons/quran-kareem.webp")}
                        style={{ width: 200, height: 70, tintColor: "#FFFFFF" }}
                        resizeMode="contain"
                    />
                    <View className="w-10" />
                </View>


                <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden shadow-2xl">
                    <ImageBackground source={bgImage} resizeMode="cover" className="flex-1 w-full">

                        <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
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

                                {/* MAIN TABS CONTAINER */}
                                <View
                                    onLayout={(e) => setTabContainerWidthState(e.nativeEvent.layout.width)}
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
                                    {tabContainerWidthState > 0 && (
                                        <Animated.View
                                            style={{
                                                position: "absolute",
                                                top: 4,
                                                bottom: 4,
                                                width: tabContainerWidthState / 4 - 2,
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


              <NowPlayingBanner
                currentlyPlayingSurah={currentlyPlayingSurah}
                selectedReciter={selectedReciter}
                isPlaying={Boolean(isPlaying)}
                triggerHaptic={triggerHaptic}
                togglePlayPause={togglePlayPause}
                handleStopAudio={handleStopAudio}
                navigation={navigation}
              />


                        <View style={{ flex: 1 }}>
                        {isLoading ? (
                               <View
                                   style={{
                                       flex: 1,
                                       justifyContent: "center",
                                       alignItems: "center",
                                   }}
                               >
                                   <ActivityIndicator
                                       size="large"
                                       color="#047857"
                                   />

                                   <Text
                                       className="mt-4 text-gray-500"
                                   >
                                       Loading Quran...
                                   </Text>
                               </View>
                           ) : (
                showPager && (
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
                                                { currentTabTrack === "Saved" ? (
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
                                                                searchQuery ? "No Matching Bookmarks" : "Saved Verses",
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
                                                                  const surahFontCode = `surah${String(surahNum).padStart(3, '0')}`;

                                                                  const quickAccessHtml = `
                                                                    <!DOCTYPE html>
                                                                    <html>
                                                                    <head>
                                                                      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
                                                                      <style>
                                                                        ${fontCss}
                                                                        * { box-sizing: border-box; margin: 0; padding: 0; }
                                                                        body {
                                                                          display: flex;
                                                                          justify-content: center;
                                                                          align-items: center;
                                                                          height: 100vh;
                                                                          background: transparent;
                                                                          overflow: hidden;
                                                                        }
                                                                        .quick-surah-icon {
                                                                          font-family: 'surah_names' !important;
                                                                          font-size: 50px;
                                                                          color: #065f46;
                                                                          line-height: 1;
                                                                          font-feature-settings: "liga" 1, "dlig" 1;
                                                                          -webkit-font-feature-settings: "liga" 1, "dlig" 1;
                                                                          text-rendering: optimizeLegibility;
                                                                        }
                                                                      </style>
                                                                    </head>
                                                                    <body>
                                                                      <span class="quick-surah-icon">${surahFontCode}</span>
                                                                    </body>
                                                                    </html>
                                                                  `;

                                                                  return (
                                                                    <QuickAccessFrame
                                                                      key={`quick-${surah.id}`}
                                                                      englishName={surah.name_en}
                                                                      html={quickAccessHtml}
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
                                )
                              )}
                        </View>
                    </ImageBackground>
                </View>
            </SafeAreaView>
        </View>
    );
}
