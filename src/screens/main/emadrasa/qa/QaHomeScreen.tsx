import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import Text from "../../../../components/TextWrapper";
import {
  QA_GREEN,
  QaEmptyState,
  QaFeedCard,
  QaLoadingState,
  QaMyQuestionCard,
  QaSearchBar,
} from "../../../../components/qa";
import {
  useQaFeed,
  useQaMyQuestions,
  useQaSearch,
  useDebouncedValue,
} from "../../../../hooks/qa";
import type {
  QaMyQuestionItem,
  QaQuestionSummary,
} from "../../../../types/qa.types";
import type { QaStackParamList } from "../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

type Segment = "feed" | "mine";

const SEGMENTS: { key: Segment; label: string }[] = [
  { key: "feed", label: "Feed" },
  { key: "mine", label: "My Questions" },
];

const QaHomeScreen = () => {
  const navigation = useNavigation<Nav>();

  const [segment, setSegment] = useState<Segment>("feed");
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const trimmedSearch = debouncedSearch.trim();
  const isSearching = trimmedSearch.length >= 3;

  // ── Feed ──
  const feed = useQaFeed({ enabled: segment === "feed" && !isSearching });

  // ── Search (only when typing ≥3 chars) ──
  const search = useQaSearch(debouncedSearch, {});

  // ── My Questions ──
  const mine = useQaMyQuestions({ enabled: segment === "mine" });

  // Pick the active data source for the Feed segment
  const feedActive = isSearching ? search : feed;
  const [isRefreshing, setIsRefreshing] = useState(false);

  const triggerHaptic = useCallback((type: "light" | "medium" = "light") => {
    ReactNativeHapticFeedback.trigger(
      type === "light" ? "impactLight" : "impactMedium",
      { enableVibrateFallback: true, ignoreAndroidSystemSettings: false },
    );
  }, []);

  const handleBack = useCallback(() => {
    triggerHaptic("light");
    requestAnimationFrame(() => navigation.goBack());
  }, [navigation, triggerHaptic]);

  const handleAskPress = useCallback(() => {
    triggerHaptic("medium");
    navigation.navigate("QaAsk");
  }, [navigation, triggerHaptic]);

  const handleQuestionPress = useCallback(
    (id: string) => {
      triggerHaptic("light");
      navigation.navigate("QaQuestionDetail", { id });
    },
    [navigation, triggerHaptic],
  );

  const handleSegmentChange = useCallback(
    (next: Segment) => {
      if (next === segment) return;
      triggerHaptic("light");
      setSegment(next);
      // Clear search when leaving Feed so returning to Feed shows the
      // full list, not stale results.
      if (next === "mine") setSearchInput("");
    },
    [segment, triggerHaptic],
  );

  const clearSearch = useCallback(() => {
    triggerHaptic("light");
    setSearchInput("");
  }, [triggerHaptic]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      if (segment === "mine") {
        await mine.refetch();
      } else if (isSearching) {
        await search.refetch();
      } else {
        await feed.refetch();
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [segment, isSearching, feed, search, mine]);

  const handleEndReached = useCallback(() => {
    if (segment === "mine") {
      if (mine.hasNextPage && !mine.isFetchingNextPage) {
        mine.fetchNextPage();
      }
    } else if (isSearching) {
      if (search.hasNextPage && !search.isFetchingNextPage) {
        search.fetchNextPage();
      }
    } else {
      if (feed.hasNextPage && !feed.isFetchingNextPage) {
        feed.fetchNextPage();
      }
    }
  }, [segment, isSearching, feed, search, mine]);

  // ── Derived list + flags ──
  const data = useMemo(() => {
    if (segment === "mine") return mine.items;
    return feedActive.items;
  }, [segment, mine.items, feedActive.items]);

  const isLoading = useMemo(() => {
    if (segment === "mine") return mine.isLoading;
    if (isSearching) return search.isLoading;
    return feed.isLoading;
  }, [segment, isSearching, mine.isLoading, search.isLoading, feed.isLoading]);

  const isError = useMemo(() => {
    if (segment === "mine") return mine.isError;
    if (isSearching) return search.isError;
    return feed.isError;
  }, [segment, isSearching, mine.isError, search.isError, feed.isError]);

  const showFullSkeleton = isLoading && data.length === 0;

  // ── Render ──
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
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 18,
          }}
        >
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.85}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 6,
            }}
          >
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>

          <Text
            variant="semibold"
            style={{
              fontSize: 17,
              color: "#FFFFFF",
              letterSpacing: -0.2,
              includeFontPadding: false,
            }}
          >
            Ask Moulana
          </Text>

          <View style={{ width: 42 }} />
        </View>

        {/* Sheet */}
        <View
          style={{
            flex: 1,
            backgroundColor: "#F8FAFC",
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            overflow: "hidden",
          }}
        >
          {/* Segmented control */}
          <View
            style={{
              flexDirection: "row",
              paddingHorizontal: 20,
              paddingTop: 22,
              paddingBottom: 14,
              gap: 6,
            }}
          >
            {SEGMENTS.map((s) => {
              const active = segment === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => handleSegmentChange(s.key)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 999,
                    backgroundColor: active ? QA_GREEN : "#FFFFFF",
                    borderWidth: 1,
                    borderColor: active ? QA_GREEN : "#E5E7EB",
                    alignItems: "center",
                  }}
                >
                  <Text
                    variant="semibold"
                    style={{
                      fontSize: 13,
                      color: active ? "#FFFFFF" : "#374151",
                      includeFontPadding: false,
                      lineHeight: 16,
                    }}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Search (Feed only) */}
          {segment === "feed" ? (
            <View style={{ paddingHorizontal: 20, paddingBottom: 14 }}>
              <QaSearchBar
                value={searchInput}
                onChangeText={setSearchInput}
                onClear={clearSearch}
                placeholder="Search questions & answers…"
              />
            </View>
          ) : null}

          {/* List */}
          {showFullSkeleton ? (
            <QaLoadingState />
          ) : (
            <FlatList
              data={data as any}
              keyExtractor={(item: QaQuestionSummary | QaMyQuestionItem) =>
                item.id
              }
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 4,
                paddingBottom: 100,
                gap: 12,
              }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  tintColor={QA_GREEN}
                  colors={[QA_GREEN]}
                />
              }
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.4}
              ListEmptyComponent={
                isError ? (
                  <QaEmptyState
                    mode={segment === "mine" ? "mine" : isSearching ? "search" : "feed"}
                  />
                ) : (
                  <QaEmptyState
                    mode={segment === "mine" ? "mine" : isSearching ? "search" : "feed"}
                  />
                )
              }
              ListFooterComponent={
                (segment === "mine" ? mine.isFetchingNextPage : feedActive.isFetchingNextPage) ? (
                  <ActivityIndicator
                    color={QA_GREEN}
                    style={{ marginVertical: 16 }}
                  />
                ) : null
              }
              renderItem={({ item }) =>
                segment === "mine" ? (
                  <QaMyQuestionCard
                    question={item as QaMyQuestionItem}
                    onPress={() => handleQuestionPress(item.id)}
                  />
                ) : (
                  <QaFeedCard
                    question={item as QaQuestionSummary}
                    onPress={() => handleQuestionPress(item.id)}
                  />
                )
              }
            />
          )}

          {/* FAB — ask a question */}
          <TouchableOpacity
            onPress={handleAskPress}
            activeOpacity={0.9}
            style={{
              position: "absolute",
              right: 20,
              bottom: 24,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: QA_GREEN,
              paddingHorizontal: 20,
              paddingVertical: 14,
              borderRadius: 999,
              shadowColor: QA_GREEN,
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.3,
              shadowRadius: 18,
              elevation: 8,
            }}
          >
            <Icon name="edit-3" size={16} color="#FFFFFF" />
            <Text
              variant="semibold"
              style={{
                color: "#FFFFFF",
                fontSize: 13.5,
                includeFontPadding: false,
                lineHeight: 17,
              }}
            >
              Ask a question
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
};

export default QaHomeScreen;
