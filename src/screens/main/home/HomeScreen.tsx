import React, { useRef, useEffect, useState } from "react";
import {
  View,
  ScrollView,
  Image,
  ImageBackground,
  TouchableOpacity,
  Dimensions,
  Animated,
  ImageSourcePropType,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from '@react-navigation/native';
import { HomeStackParamList } from "../../../navigation/types";
import { MainTabParamList } from "../../../navigation/types";
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import Text from '../../../components/TextWrapper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTodayHijri } from '../../../hooks/useTodayHijri'; // Adjust path



const { width } = Dimensions.get("window");
const CARD_WIDTH = width - 60; // Slightly smaller to show the next/prev cards
const SPACING = 12; // The gap between cards

// --- Types ---
interface QuickLinkProps {
  title: string;
  img: ImageSourcePropType;
  size?: "large" | "small";
  isBottom?: boolean;
  onPress?: () => void;
}


type HomeScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>,
  BottomTabNavigationProp<MainTabParamList>
>;

const banners: ImageSourcePropType[] = [
  require("../../../../assets/images/banner_bg.webp"),
  require("../../../../assets/images/banner_bg.webp"),
  require("../../../../assets/images/banner_bg.webp"),
];

const wallpaperData = [
  { id: 1, name: 'Kaaba', img: require("../../../../assets/images/wallpaper_1.webp") },
  { id: 2, name: 'White Mosque', img: require("../../../../assets/images/wallpaper_2.webp") },
  { id: 3, name: 'Architecture', img: require("../../../../assets/images/wallpaper_3.webp") },
  { id: 4, name: 'Lantern', img: require("../../../../assets/images/wallpaper_4.webp") },
  { id: 5, name: 'Prayer Mat', img: require("../../../../assets/images/wallpaper_5.webp") },
];

const offers = [
  { img: require("../../../../assets/images/just_born.webp"), title: "Just Born" },
  { img: require("../../../../assets/images/abaya.webp"), title: "Abaya" },
  { img: require("../../../../assets/images/musalla.webp"), title: "Musalla" },
  { img: require("../../../../assets/images/printing.webp"), title: "Printing" },
  { img: require("../../../../assets/images/caligraphy.webp"), title: "Caligraphy" },
]

const HomeScreen: React.FC = () => {
  const scrollY = useRef(new Animated.Value(0)).current;
  const bannerScrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState<number>(0);
  const [topOffersIndex, setTopOffersIndex] = useState<number>(0);
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const insets = useSafeAreaInsets();




  // --- Interpolations ---
  const bannerOpacity = scrollY.interpolate({
    inputRange: [0, 150],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const bannerTranslate = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [0, -50],
    extrapolate: "clamp",
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const next = (index + 1) % banners.length;
      setIndex(next);
      bannerScrollRef.current?.scrollTo({
        x: next * (CARD_WIDTH + SPACING),
        animated: true,
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [index]);

  // Fetch today's Hijri date using the custom hook
  const { day, monthName, year } = useTodayHijri();

  return (
    <View className="flex-1 bg-white">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />

      <Animated.ScrollView
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
      >
        <LinearGradient
          colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
          locations={[0, 0.3, 0.6, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1.2, y: 0.5 }}
          style={{
            position: 'absolute',
            left: 0, right: 0, top: 0,
            height: 450
          }}
        />
        {/* INDEX 0: HEADER + BANNER SECTION */}
        <View>


          {/* HEADER  */}
          <View className="px-6 mt-12 flex-row justify-between items-center">
            <TouchableOpacity onPress={() => navigation.navigate("Profile")}>
              <Image
                source={require("../../../../assets/images/avatar.webp")}
                className="w-12 h-12 rounded-full border-2 border-white/20"
              />
            </TouchableOpacity>
            <View className="flex-row items-center">
              <View className="items-end mr-3">
                <Text variant="semibold" className="text-white text-xl tracking-tight">Home</Text>
                <Text variant="light" className="text-white/80 text-sm font-light">kota padukare</Text>
              </View>
              <Image
                source={require("../../../../assets/images/icons/loc.webp")}
                className="w-8 h-8"
                resizeMode="contain"
              />
            </View>
          </View>

          {/* BANNER */}
          <Animated.View
            style={{ opacity: bannerOpacity, transform: [{ translateY: bannerTranslate }] }}
          >
            <ScrollView
              ref={bannerScrollRef}
              horizontal
              pagingEnabled={false}
              showsHorizontalScrollIndicator={false}
              snapToInterval={CARD_WIDTH + SPACING}
              decelerationRate="fast"
              snapToAlignment="center"
              contentContainerStyle={{ paddingHorizontal: (width - CARD_WIDTH) / 2 }}
              onMomentumScrollEnd={(event) => {
                const scrollOffset = event.nativeEvent.contentOffset.x;
                const currentIndex = Math.round(scrollOffset / (CARD_WIDTH + SPACING));
                setIndex(currentIndex);
              }}
            >
              {banners.map((img, i) => (
                <TouchableOpacity key={i} style={{ width: CARD_WIDTH, marginRight: SPACING }} className="bottom-[-5px]" >
                  <Image source={img} resizeMode="contain" className="h-44 rounded-[40px]" style={{ width: "100%" }} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View className="flex-row justify-center items-center mb-3">
              {banners.map((_, i) => (
                <View key={i} className={`h-2 rounded-full mx-1 ${i === index ? "w-6 bg-[#00B761]" : "w-2 bg-gray-300"}`} />
              ))}
            </View>
          </Animated.View>
        </View>

        {/* INDEX 1:  LINKS SECTION */}
        <View className="bg-white rounded-t-[40px]">
          <View className="pt-6 px-3 pb-3">

            <View className="flex-row">

              {/* LEFT GRID */}
              <View className="w-[60%] flex-row flex-wrap">

                <View className="w-1/2 p-1">
                  <QuickLinkItem title="Prayer" img={require("../../../../assets/images/icons/hand.webp")}
                    onPress={() => navigation.navigate('Prayer')}
                  />
                </View>

                <View className="w-1/2 p-1">
                  <QuickLinkItem title="Counter" img={require("../../../../assets/images/icons/tasbeeh.webp")}
                    onPress={() => navigation.navigate('Counter')}

                  />
                </View>

                <View className="w-1/2 p-1">
                  <QuickLinkItem title="Qibla" img={require("../../../../assets/images/icons/qibla.webp")}
                    onPress={() => navigation.navigate('Qibla')}
                  />
                </View>

                <View className="w-1/2 p-1">
                  <QuickLinkItem title="Kithab" img={require("../../../../assets/images/icons/kithab.webp")} />
                </View>

              </View>

              {/* RIGHT BIG CARD */}
              <View className="w-[40%] p-1">
                <QuickLinkItem
                  title="Quran"
                  img={require("../../../../assets/images/icons/quran.webp")}
                  size="large"

                  onPress={() => {
                   console.log(`[NAV] Quran button pressed at ${Date.now()}`);
                    navigation.navigate('Quran')
                  }}
                />
              </View>

            </View>

          </View>
        </View>

        {/* SCROLLABLE CONTENT */}
        <View className="px-5 bg-white">

          {/* CALENDAR */}
          <View className="mb-6">
            <TouchableOpacity onPress={() => navigation.navigate('Calender')}>
              <ImageBackground
                source={require("../../../../assets/images/calender_bg.webp")}
                className="w-full h-52 rounded-3xl overflow-hidden p-6 justify-center"
                imageStyle={{ borderRadius: 24 }}
              >
                <Text className="text-white/80 text-sm font-medium tracking-wide">
                  Islamic Calendar
                </Text>

                {day && (
                  <View className="flex-row items-baseline mt-2">
                    <Text
                      variant="bold"
                      className="text-white text-7xl font-black tracking-tighter"
                    >
                      {day}
                    </Text>

                    <View className="ml-4 justify-center">
                      <Text
                        variant="semibold"
                        className="text-white/90 text-sm font-bold uppercase tracking-wider"
                      >
                        {year}
                      </Text>

                      <Text
                        variant="semibold"
                        className="text-white text-2xl font-bold leading-tight mt-0.5"
                      >
                        {monthName}
                      </Text>
                    </View>
                  </View>
                )}
              </ImageBackground>
            </TouchableOpacity>
          </View>


          {/* STORIES */}
          <ImageBackground
            source={require("../../../../assets/images/stories_banner.webp")}
            className="w-full h-24 rounded-2xl overflow-hidden justify-center px-6 mb-6"
            imageStyle={{ borderRadius: 16 }}
          >
            <Text className="text-white text-lg font-bold">
              Islamic Stories
            </Text>

            <Text className="text-white/60 text-xs">
              more..
            </Text>
          </ImageBackground>


          {/* PROMOTION */}
          <View className="mb-4">

            <Text variant="medium" className="text-xl text-gray-800 mb-2">
              Promotions
            </Text>

            <Image
              source={require("../../../../assets/images/promo.webp")}
              className="w-full h-64 rounded-3xl mb-8"
              resizeMode="cover"
            />

          </View>


          {/* TOP OFFERS */}
          <View className="mb-8">
            <View className="flex-row justify-between items-center mb-4">

              <Text variant="medium" className="text-xl text-gray-800">
                Top Offers
              </Text>

              <TouchableOpacity>
                <Text className="text-gray-400">
                  view all
                </Text>
              </TouchableOpacity>

            </View>

            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              snapToInterval={167}
              decelerationRate="fast"
            >
              {offers.map((item, i) => (

                <TouchableOpacity key={i} className="mr-3 overflow-hidden rounded-2xl shadow-sm">
                  <ImageBackground
                    source={item.img}
                    style={{ width: 155, height: 200 }}
                    className="rounded-2xl justify-end"
                    resizeMode="cover"
                  >
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.7)']}
                      className="p-4 rounded-b-2xl"
                    >
                      <Text className="text-white font-semibold text-lg" numberOfLines={2}>
                        {item.title}
                      </Text>
                    </LinearGradient>
                  </ImageBackground>
                </TouchableOpacity>

              ))}
            </ScrollView>

          </View>


          {/* WALLPAPER */}
          <View className="mb-10">

            <View className="flex-row justify-between items-center mb-4">

              <Text variant="medium" className="text-xl text-gray-800">
                Wallpaper
              </Text>

              <TouchableOpacity>
                <Text className="text-gray-400">
                  view all
                </Text>
              </TouchableOpacity>

            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={140}
              decelerationRate="fast"
            >
              {wallpaperData.map((item) => (

                <TouchableOpacity key={item.id} className="mr-3">

                  <Image
                    source={item.img}
                    className="w-32 h-48 rounded-2xl"
                    resizeMode="cover"
                  />

                </TouchableOpacity>

              ))}
            </ScrollView>

          </View>


          {/* DONATION SECTION */}
          <LinearGradient
            colors={['rgba(255, 255, 255, 0)', '#C1F2D0', '#74D695']} // Fades from transparent white to green
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              marginBottom: 40,
              padding: 3, // This creates the "border" space around the inner button
              paddingLeft: 24,
              borderRadius: 50,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View className="flex-1 py-4">
              <Text className="text-gray-600 text-[10px] tracking-tight">
                support our work
              </Text>
              <Text variant="medium" className="text-gray-800 text-[16px] leading-6">
                Help us make an impact
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.9}
              className="bg-[#34A853] px-8 right-2 items-center justify-center rounded-full"
              style={{
                paddingVertical: 13,
                // Optional: Add a subtle inner shadow/glow
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
              }}
            >
              <Text variant="semibold" className="text-white text-xl">Donate</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Animated.ScrollView>
    </View>
  );
};

// --- Sub-component with Proper Typing ---
const QuickLinkItem: React.FC<QuickLinkProps> = ({
  title,
  img,
  size,
  onPress,
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    className="rounded-[18px] overflow-hidden"
    style={{
      aspectRatio: size === "large" ? 0.65 : 1,
    }}
  >
    <LinearGradient
      colors={['#FFFFFF', '#F8F8F8']}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      className="flex-1 justify-center items-center relative"
    >
      <Image
        source={img}
        style={{
          width: size === "large" ? 110 : 60,
          height: size === "large" ? 110 : 60,
        }}
        resizeMode="contain"
        className="mb-3"
      />

      <View className="absolute bottom-1">
        <Text
          className="text-[#3D2C24] text-[12px]"
          style={{ fontFamily: 'Poppins-Regular' }}
        >
          {title}
        </Text>
      </View>
    </LinearGradient>
  </TouchableOpacity>
);
export default HomeScreen;
