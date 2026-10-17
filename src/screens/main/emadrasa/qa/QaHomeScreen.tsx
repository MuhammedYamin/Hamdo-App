import React, { useRef, useState, useCallback } from "react";
import { Dimensions, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Feather";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createMaterialTopTabNavigator, type MaterialTopTabBarProps } from "@react-navigation/material-top-tabs";

import Text from "../../../../components/TextWrapper";
import { QA_GREEN } from "../../../../components/qa";
import { useAuth } from "../../../../hooks/useAuth";
import type { QaStackParamList } from "../../../../navigation/types";

import { QaFeedTab } from "./tabs/QaFeedTab";
import { QaMyQuestionsTab } from "./tabs/QaMyQuestionsTab";
import { QaQueueTab } from "./tabs/QaQueueTab";
import { QaMyAnswersTab } from "./tabs/QaMyAnswersTab";

type Nav = NativeStackNavigationProp<QaStackParamList, "QaHome">;
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const Tab = createMaterialTopTabNavigator();

const QaHomeScreen = () => {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const isApprovedScholar = user?.role === "SCHOLAR" && user?.scholarStatus === "APPROVED";

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]}
        locations={[0, 0.1, 0.4, 0.6]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.4 }}
      />

      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        {/* Header */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 }}>
            <Icon name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text variant="semibold" style={{ fontSize: 17, color: "#FFFFFF", letterSpacing: -0.2 }}>Ask Moulana</Text>
          <View style={{ width: 42 }} />
        </View>

        {/* Sheet */}
        <View style={{ flex: 1, backgroundColor: "#F8FAFC", borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: "hidden" }}>

          <Tab.Navigator
            tabBar={(props) => <CustomTabBar {...props} isScholar={isApprovedScholar} />}
            screenOptions={{ swipeEnabled: true, lazy: true }}
            initialRouteName={isApprovedScholar ? "Queue" : "Feed"}
          >
            {isApprovedScholar ? (
              <>
                <Tab.Screen name="Queue" component={QaQueueTab} options={{ title: "Questions" }} />
                <Tab.Screen name="Feed" component={QaFeedTab} options={{ title: "Feed" }} />
                <Tab.Screen name="MyAnswers" component={QaMyAnswersTab} options={{ title: "My Answers" }} />
              </>
            ) : (
              <>
                <Tab.Screen name="Feed" component={QaFeedTab} options={{ title: "Feed" }} />
                <Tab.Screen name="MyQuestions" component={QaMyQuestionsTab} options={{ title: "My Questions" }} />
              </>
            )}
          </Tab.Navigator>

          {/* FAB — ask a question (Users only) */}
          {!isApprovedScholar && (
            <TouchableOpacity
              onPress={() => navigation.navigate("QaAsk")}
              activeOpacity={0.9}
              style={{ position: "absolute", right: 20, bottom: 24, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: QA_GREEN, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 999, shadowColor: QA_GREEN, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 18, elevation: 8 }}
            >
              <Icon name="edit-3" size={16} color="#FFFFFF" />
              <Text variant="semibold" style={{ color: "#FFFFFF", fontSize: 13.5 }}>Ask a question</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
};

// Custom Tab Bar that matches your segmented control style
const CustomTabBar = ({ state, descriptors, navigation, isScholar }: MaterialTopTabBarProps & { isScholar: boolean }) => {
  return (
    <View style={{ flexDirection: "row", paddingHorizontal: 20, paddingTop: 22, paddingBottom: 14, gap: 6 }}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title !== undefined ? options.title : route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            activeOpacity={0.85}
            style={{ flex: 1, paddingVertical: 10, borderRadius: 999, backgroundColor: isFocused ? QA_GREEN : "#FFFFFF", borderWidth: 1, borderColor: isFocused ? QA_GREEN : "#E5E7EB", alignItems: "center" }}
          >
            <Text variant="semibold" style={{ fontSize: 13, color: isFocused ? "#FFFFFF" : "#374151" }}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default QaHomeScreen;
