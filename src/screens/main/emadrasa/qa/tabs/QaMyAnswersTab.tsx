import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { QaEmptyState, QaQueueCard, QaFeedCard, QA_GREEN } from "../../../../../components/qa";
import { useQaScholarQueue, useQaFeed } from "../../../../../hooks/qa";
import { useAuth } from "../../../../../hooks/useAuth";
import type { QaScholarQueueItem, QaQuestionSummary } from "../../../../../types/qa.types";
import type { QaStackParamList } from "../../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;

export const QaMyAnswersTab = () => {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const queue = useQaScholarQueue();
  const feed = useQaFeed();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 1. Get Drafts (Claimed by me)
  const drafts = queue.items.filter((q) => q.claimedByMe);

  // 2. Get Published Answers (Filter feed by my scholar ID)
  const myAnswers = useMemo(() => {
    return feed.items.filter((q) => q.answer?.scholar.id === user?.id);
  }, [feed.items, user?.id]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([queue.refetch(), feed.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [queue, feed]);

  const isEverythingEmpty = drafts.length === 0 && myAnswers.length === 0;

  if (queue.isLoading && feed.isLoading && isEverythingEmpty) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={QA_GREEN} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: 14 }}>
      <FlatList
        data={myAnswers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={QA_GREEN} />}
        onEndReached={() => feed.hasNextPage && feed.fetchNextPage()}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          drafts.length > 0 ? (
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: "#047857", marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                My Drafts
              </Text>
              {drafts.map((draft) => (
                <View key={draft.id} style={{ marginBottom: 12 }}>
                  <QaQueueCard
                    question={draft}
                    onPress={() => navigation.navigate("QaQuestionDetail", { id: draft.id, claimedByMe: true })}
                  />
                </View>
              ))}
              <Text style={{ fontSize: 12, fontWeight: "600", color: "#6B7280", marginTop: 12, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Published Answers
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          isEverythingEmpty ? <QaEmptyState mode="mine" /> : drafts.length > 0 ? null : <QaEmptyState mode="mine" />
        }
        ListFooterComponent={feed.isFetchingNextPage ? <ActivityIndicator color={QA_GREEN} style={{ marginVertical: 16 }} /> : null}
        renderItem={({ item }) => (
          <QaFeedCard
            question={item as QaQuestionSummary}
            onPress={() => navigation.navigate("QaQuestionDetail", { id: item.id })}
          />
        )}
      />
    </View>
  );
};
