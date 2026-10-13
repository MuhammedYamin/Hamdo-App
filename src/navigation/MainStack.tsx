import React, { useEffect } from "react";
import { View, TouchableOpacity, Image, StyleSheet, Platform } from "react-native";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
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

const ICON_LAYOUT: Record<string, { padding: number; size: number }> = {
  Home: { padding: 10, size: 26 },
  eMadrasa: { padding: 8, size: 32 },
  Shop: { padding: 10, size: 26 },
  Profile: { padding: 10, size: 26 },
};

const ACTIVE_WIDTH: Record<string, number> = {
  Home: 102,
  eMadrasa: 156,
  Shop: 102,
  Profile: 112,
};

const DEFAULT_WIDTH = 46;
const PILL_HEIGHT = 45;
const GAP_ICON_TEXT = 6;
const TEXT_RIGHT_PAD = 10;

const TAB_BAR_HEIGHT = 65;
const TAB_BAR_RADIUS = TAB_BAR_HEIGHT / 2;

const HIDE_TAB_SCREENS = [
  "Prayer",
  "Counter",
  "Settings",
  "Calender",
  "Qibla",
  "Quran",
  "QuranReader",
  "Kitab",
  "KitabReader",
  "Ilm",
  "OtpVerification",
  "Khatam"
];

function TabButton({ route, focused, navigation }: any) {
  const progress = useSharedValue(focused ? 1 : 0);
  const layout = ICON_LAYOUT[route.name] ?? { padding: 10, size: 26 };

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, {
      duration: 300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const targetWidth = ACTIVE_WIDTH[route.name] ?? 100;

  const pillStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 1], [DEFAULT_WIDTH, targetWidth]),
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.25, 0.9], [0, 1]),
  }));

  const textLeft = layout.padding + layout.size + GAP_ICON_TEXT;

  return (
    <AnimatedTouchable
      onPress={() => navigation.navigate(route.name)}
      activeOpacity={0.9}
      style={[
        styles.pillBase,
        { paddingLeft: layout.padding },
        focused ? styles.pillActive : styles.pillInactive,
        pillStyle,
      ]}
    >
      <Image
        source={icons[route.name]}
        style={[
          {
            width: layout.size,
            height: layout.size,
          },
          focused ? styles.iconActive : styles.iconInactive,
        ]}
        resizeMode="contain"
      />

      <Animated.View
        pointerEvents="none"
        style={[styles.textWrap, { left: textLeft }, textStyle]}
      >
        <Text
          variant="medium"
          numberOfLines={1}
          style={styles.tabLabel}
        >
          {route.name}
        </Text>
      </Animated.View>
    </AnimatedTouchable>
  );
}


// CustomTabBar
const CustomTabBar = ({ state, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const isButtonNav = insets.bottom > 35;
  const bottomMargin = isButtonNav
    ? 10
    : insets.bottom > 0
      ? insets.bottom
      : 12;

  return (
    <View style={[styles.tabBarOuter, { bottom: bottomMargin }]}>
      <View style={styles.tabBarClipper}>
        {Platform.OS === 'ios' ? (
          <BlurView
            style={styles.blurFill}
            blurType="light"
            blurAmount={2}
          />
        ) : (
          <View style={styles.androidTabBg} />
        )}

        <View style={styles.tintOverlay} />

        <View style={styles.tabRow}>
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

        <View pointerEvents="none" style={styles.borderOverlay} />
      </View>
    </View>
  );
};


// TabBar renderer — extracted to module scope (no unstable nested components)

const renderTabBar = (props: any) => {
  const route = props.state.routes[props.state.index];
  const routeName = getFocusedRouteNameFromRoute(route) ?? "Home";

  if (HIDE_TAB_SCREENS.includes(routeName)) {
    return null;
  }

  return <CustomTabBar {...props} />;
};


// Screen options
const screenOptions = ({ route }: any) => {
  const routeName = getFocusedRouteNameFromRoute(route);
  const mainScreens = ["HomeMain", "eMadrasaMain", "ShopMain", "ProfileMain"];
  const isOnMainTab = !routeName || mainScreens.includes(routeName);
  return {
    swipeEnabled: isOnMainTab,
    animationEnabled: false,
  };
};

export default function MainStack() {
  return (
    <Tab.Navigator
      tabBarPosition="bottom"
      screenOptions={screenOptions}
      tabBar={renderTabBar}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="eMadrasa" component={EmadrasaScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Profile" component={ProfileStack} />
    </Tab.Navigator>
  );
}


const styles = StyleSheet.create({

  pillBase: {
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
  },
  pillActive: { backgroundColor: '#34A853' },
  pillInactive: { backgroundColor: '#FFFFFF' },
  iconActive: { tintColor: '#FFFFFF' },
  iconInactive: { tintColor: '#111111' },


  textWrap: {
    position: 'absolute',
    right: TEXT_RIGHT_PAD,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  tabLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 18,
    letterSpacing: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'left',
    padding: 0,
    margin: 0,
  },


  tabBarOuter: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_RADIUS,
    zIndex: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  tabBarClipper: {
    flex: 1,
    borderRadius: TAB_BAR_RADIUS,
    overflow: 'hidden',
  },
  blurFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: TAB_BAR_RADIUS,
  },
  androidTabBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  tintOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  tabRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  borderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: TAB_BAR_RADIUS,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
});
