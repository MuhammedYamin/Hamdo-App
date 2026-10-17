import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { QaEmptyState, QaQueueCard, QA_GREEN } from "../../../../../components/qa";
import { useQaScholarQueue } from "../../../../../hooks/qa";
import type { QaScholarQueueItem } from "../../../../../types/qa.types";
import type { QaStackParamList } from "../../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;

export const QaQueueTab = () => {
  const navigation = useNavigation<Nav>();
  const queue = useQaScholarQueue();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // We explicitly filter OUT drafts here. This tab is strictly for unclaimed questions.
  const availableQuestions = queue.items.filter((q) => !q.claimedByMe);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await queue.refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [queue]);

  if (queue.isLoading && queue.items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={QA_GREEN} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: 14 }}>
      <FlatList
        data={availableQuestions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={QA_GREEN} />}
        onEndReached={() => queue.hasNextPage && queue.fetchNextPage()}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={<QaEmptyState mode="feed" />}
        ListFooterComponent={queue.isFetchingNextPage ? <ActivityIndicator color={QA_GREEN} style={{ marginVertical: 16 }} /> : null}
        renderItem={({ item }) => (
          <QaQueueCard
            question={item as QaScholarQueueItem}
            onPress={() => navigation.navigate("QaQuestionDetail", { id: item.id, claimedByMe: false })}
          />
        )}
      />
    </View>
  );
};
