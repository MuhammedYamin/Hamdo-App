import React, { useEffect } from "react";
import { View, TouchableOpacity, Image } from "react-native";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import { BlurView } from "@react-native-community/blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getFocusedRouteNameFromRoute } from "@react-navigation/native";

import EmadrasaScreen from "../screens/main/emadrasa/EmadrasaScreen";
import ShopScreen from "../screens/main/shop/ShopScreen";
import HomeStack from "./HomeStack";
import ProfileStack from "./ProfileStack";
import Text from "../components/TextWrapper";

const icons: Record<string, any> = {
  Home: require("../../assets/images/icons/home.webp"),
  eMadrasa: require("../../assets/images/icons/madrasa.webp"),
  Shop: require("../../assets/images/icons/shop.webp"),
  Profile: require("../../assets/images/icons/profile.webp"),
};

const Tab = createMaterialTopTabNavigator();

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedText = Animated.createAnimatedComponent(Text);

function TabButton({ route, focused, navigation }: any) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 260 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const pillStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 1], [46, 120]),
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.6, 1], [0, 1]),
  }));

  return (
    <AnimatedTouchable
      onPress={() => navigation.navigate(route.name)}
      activeOpacity={0.9}
      style={pillStyle}
      className={`h-[45px] flex-row items-center justify-center rounded-full ${
        focused ? "bg-[#34A853]" : "bg-white"
      }`}
    >
      <Image
        source={icons[route.name]}
        style={{
          width: focused ? 28 : 30,
          height: focused ? 28 : 24,
          tintColor: focused ? "#fff" : "#111",
        }}
        resizeMode="contain"
      />

      {focused && (
        <AnimatedText
          style={textStyle}
          variant={"medium"}
          className="text-white ml-1 text-[15px] mt-1"
        >
          {route.name}
        </AnimatedText>
      )}
    </AnimatedTouchable>
  );
}

const CustomTabBar = ({ state, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const isButtonNav = insets.bottom > 35;
  const bottomMargin = isButtonNav ? 10 : insets.bottom > 0 ? insets.bottom : 12;

  return (
    <View
      style={{ bottom: bottomMargin }}
      className="absolute left-5 right-5 h-[65px] rounded-full overflow-hidden border border-white/40 z-50"
    >
      <BlurView
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        blurType="light"
        blurAmount={2}
      />
      <View className="absolute inset-0 bg-white/15" />

      <View className="flex-1 flex-row items-center justify-between px-2">
        {state.routes.map((route: any, index: number) => {
          const focused = state.index === index;
          return (
            <TabButton
              key={route.key}
              route={route}
              focused={focused}
              navigation={navigation}
            />
          );
        })}
      </View>
    </View>
  );
};

export default function MainStack() {
  return (
    <Tab.Navigator
      tabBarPosition="bottom"
      screenOptions={({ route }) => {
        const routeName = getFocusedRouteNameFromRoute(route);
        const mainScreens = ["HomeMain", "eMadrasaMain", "ShopMain", "ProfileMain"];
        const isOnMainTab = !routeName || mainScreens.includes(routeName);
        return {
          swipeEnabled: isOnMainTab,
        };
      }}
      tabBar={(props) => {
        const route = props.state.routes[props.state.index];
        const routeName = getFocusedRouteNameFromRoute(route) ?? "Home";

        const hideTabScreens = [
          "Prayer",
          "Counter",
          "Settings",
          "Calender",
          "Qibla",
          "Quran",
          "Kitab",
          "Ilm"
        ];

        if (hideTabScreens.includes(routeName)) {
          return null;
        }

        return <CustomTabBar {...props} />;
      }}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="eMadrasa" component={EmadrasaScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Profile" component={ProfileStack} />
    </Tab.Navigator>
  );
}
