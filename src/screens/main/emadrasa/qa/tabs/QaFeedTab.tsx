import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { QaEmptyState, QaFeedCard, QaSearchBar, QA_GREEN } from "../../../../../components/qa";
import { useQaFeed, useQaSearch, useDebouncedValue } from "../../../../../hooks/qa";
import type { QaQuestionSummary } from "../../../../../types/qa.types";
import type { QaStackParamList } from "../../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;

export const QaFeedTab = () => {
  const navigation = useNavigation<Nav>();
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const isSearching = debouncedSearch.trim().length >= 3;

  const feed = useQaFeed({ enabled: !isSearching });
  const search = useQaSearch(debouncedSearch, {});
  const active = isSearching ? search : feed;
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await active.refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [active]);

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 }}>
        <QaSearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          onClear={() => setSearchInput("")}
          placeholder="Search questions & answers…"
        />
      </View>

      {active.isLoading && active.items.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={QA_GREEN} />
        </View>
      ) : (
        <FlatList
          data={active.items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, gap: 12 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={QA_GREEN} />}
          onEndReached={() => active.hasNextPage && active.fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<QaEmptyState mode={isSearching ? "search" : "feed"} />}
          ListFooterComponent={active.isFetchingNextPage ? <ActivityIndicator color={QA_GREEN} style={{ marginVertical: 16 }} /> : null}
          renderItem={({ item }) => (
            <QaFeedCard
              question={item as QaQuestionSummary}
              onPress={() => navigation.navigate("QaQuestionDetail", { id: item.id })}
            />
          )}
        />
      )}
    </View>
  );
};
