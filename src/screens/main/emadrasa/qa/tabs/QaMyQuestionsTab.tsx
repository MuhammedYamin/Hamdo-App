import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { QaEmptyState, QaMyQuestionCard, QA_GREEN } from "../../../../../components/qa";
import { useQaMyQuestions } from "../../../../../hooks/qa";
import type { QaMyQuestionItem } from "../../../../../types/qa.types";
import type { QaStackParamList } from "../../../../../navigation/types";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;

export const QaMyQuestionsTab = () => {
  const navigation = useNavigation<Nav>();
  const mine = useQaMyQuestions();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await mine.refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [mine]);

  if (mine.isLoading && mine.items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={QA_GREEN} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: 14 }}>
      <FlatList
        data={mine.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={QA_GREEN} />}
        onEndReached={() => mine.hasNextPage && mine.fetchNextPage()}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={<QaEmptyState mode="mine" />}
        ListFooterComponent={mine.isFetchingNextPage ? <ActivityIndicator color={QA_GREEN} style={{ marginVertical: 16 }} /> : null}
        renderItem={({ item }) => (
          <QaMyQuestionCard
            question={item as QaMyQuestionItem}
            onPress={() => navigation.navigate("QaQuestionDetail", { id: item.id })}
          />
        )}
      />
    </View>
  );
};
