import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, Image, ScrollView, Dimensions, Animated, ImageBackground, StatusBar } from 'react-native';
import Text from '../../../components/TextWrapper';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const scale = (size: number): number => (SCREEN_WIDTH / 375) * size;

const ASSETS = {
  MAULANA_BANNER: require('../../../../assets/images/emadrasa/moulana_banner.webp'),
  EXPLORE_BANNER: require('../../../../assets/images/emadrasa/explore_banner.webp'),
  STORY_BANNER: require('../../../../assets/images/emadrasa/story_banner.webp'),
  BOOK_1: require('../../../../assets/images/emadrasa/book1.webp'),
  BOOK_2: require('../../../../assets/images/emadrasa/book2.webp'),
  BOOK_3: require('../../../../assets/images/emadrasa/book3.webp'),
  BOOK_4: require('../../../../assets/images/emadrasa/book4.webp'),
  ICON_KITHAB: require('../../../../assets/images/emadrasa/icon_kithab.webp'),
  ICON_DAWA: require('../../../../assets/images/emadrasa/icon_dawa.webp'),
  ICON_STORY: require('../../../../assets/images/emadrasa/icon_story.webp'),
};


const EmadrasaContent = () => {
  const navigation = useNavigation();

  // header text animation
 const fadeAnim = useRef(new Animated.Value(1)).current;
  const [showEnglish, setShowEnglish] = useState(true);
  const { top } = useSafeAreaInsets();



  useEffect(() => {
    let isMounted = true;

    const loop = () => {
      Animated.delay(2000).start(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          if (!isMounted) return;

          setShowEnglish(prev => !prev);

          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }).start(() => {
            if (!isMounted) return;
            loop();
          });
        });
      });
    };

    loop();

    return () => {
      isMounted = false;
      fadeAnim.stopAnimation();
    };
  }, []);


  return (
    <View className="flex-1 bg-white">

      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />




      {/* FIXED HEADER */}
      <View className="flex-row justify-between items-center px-6 pt-3 pb-5 mt-10">
        {/* Background Header Gradient */}
        <LinearGradient
          colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
          locations={[0, 0.05, 0.15, 0.30]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.9 }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 450 + top,
          }}
        />
        <Animated.View
          style={{ opacity: fadeAnim }}
          className=" h-12 min-w-[200px] items-center justify-center"
        >
          <Text
            variant="semibold"
            className={`text-black text-center ${
              showEnglish ? 'text-base' : 'text-xl'
            }`}
            style={{ writingDirection: showEnglish ? 'ltr' : 'rtl' }}
          >
            {showEnglish
              ? 'FAITH. GUIDANCE. PEACE'
              : 'الإيمان. الهداية. السلام'}
          </Text>
        </Animated.View>

        <View className="flex-row items-center">
          <View className="items-end mr-2">
            <Text variant="bold" className="text-white text-base leading-tight">Yamin</Text>
            <Text variant="light" className="text-white/70 text-[10px]">Student</Text>
          </View>
          <Image
            source={require("../../../../assets/images/avatar.webp")}
            className="w-12 h-12 rounded-full border-2 border-white/20"
          />
        </View>
      </View>


      <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden">
        <View className="h-1 bg-white"/>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ borderTopLeftRadius: 43, borderTopRightRadius: 43,   overflow: 'hidden' }}
          contentContainerStyle={{  paddingBottom: 100 }}
        >
          {/* --- ASK MAULANA SECTION --- */}
          <View className="px-5 mt-6">
            <View
              style={{ height: SCREEN_HEIGHT * 0.18 }}
              className="rounded-[30px]  overflow-hidden border border-[#3E2723]"
            >
              <ImageBackground
                source={ASSETS.MAULANA_BANNER}
                className="w-full h-full"
                resizeMode="cover"
              >
                <View className="mt-4 ml-2">
                  <Text variant='semibold' className="text-white text-[30px] ml-3 mt-3" >Ask Moulana.</Text>
                  <Text variant='regular' className="text-white text-[10px] ml-3 -mt-3" >Seek authentic guidance for your concerns {"\n"}with 100% anonymity from your {"\n"} favorite Maulana, anytime.</Text>
                </View>
              </ImageBackground>

            </View>

            {/* Overlapping Action Buttons */}
            <View className="flex-row items-center -mt-9 px-2">
              <TouchableOpacity
                activeOpacity={0.9}
                className="bg-white border border-[#3E2723] rounded-[30px] py-4 px-2 shadow-xl flex-[2] items-center justify-center mr-3"
              >
                <Text variant='semibold' style={{ fontSize: scale(13) }} className="text-[#2E7D32]">Connect with Scholar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.9}
                className="bg-white border border-[#3E2723] rounded-[30px] py-4 px-2 shadow-xl flex-[1.2] items-center justify-center"
              >
                <Text style={{ fontSize: scale(10) }} className="text-gray-500 text-center">
                  Scholar's <Text variant='semibold' style={{ fontSize: scale(13) }} className="text-[#2E7D32]">Login</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* --- MADRASA KITHAB SECTION --- */}
          <View className="mt-8 px-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Image source={ASSETS.ICON_KITHAB} style={{ width: scale(50), height: scale(50) }} className="mr-1" />
                <View>
                  <Text variant='medium' style={{ fontSize: scale(18) }} className="text-[#3E2723] -mb-2 mt-3 ">Madrasa Kithab</Text>
                  <Text style={{ fontSize: scale(10) }} className="text-gray-400">Select Board to find your kithabs</Text>
                </View>
              </View>
            </View>

            <View className="mt-4 relative">
              <View
                style={{ height: SCREEN_HEIGHT * 0.22 }}
                className="rounded-[20px] overflow-hidden border border-black"
              >
                <Image
                  source={ASSETS.EXPLORE_BANNER}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </View>

              <View className="absolute -bottom-6 left-6">
                <TouchableOpacity
                  activeOpacity={0.9}
                  className="bg-white border border-black rounded-[30px] py-4 px-8 shadow-xl items-center self-start"
                  style={{ minWidth: SCREEN_WIDTH * 0.45 }}
                >
                  <Text variant='semibold' style={{ fontSize: scale(13) }} className="text-[#2E7D32]">Explore Classes</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* --- DA'WA KITHAB SECTION --- */}
          <View style={{ marginTop: scale(45) }}>
            <View className="px-5 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Image source={ASSETS.ICON_DAWA} style={{ width: scale(50), height: scale(50) }} className="mr-1" />
                <View>
                  <Text variant='medium' style={{ fontSize: scale(18) }} className="text-gray-800 -mb-2 mt-3">Da'wa Kithab</Text>
                  <Text style={{ fontSize: scale(10) }} className="text-gray-400">Discover Classical Islamic Literature</Text>
                </View>
              </View>
              <TouchableOpacity><Text style={{ fontSize: scale(12) }} className="text-gray-500">See more</Text></TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4 pl-5">
              {[ASSETS.BOOK_1, ASSETS.BOOK_2, ASSETS.BOOK_3, ASSETS.BOOK_4].map((book, index) => (
                <TouchableOpacity key={index} className="mr-4 shadow-lg">
                  <Image
                    source={book}
                    style={{ width: SCREEN_WIDTH * 0.35, height: SCREEN_WIDTH * 0.48 }}
                    className="border border-black rounded-[20px]"
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
              <View style={{ width: 20 }} />
            </ScrollView>
          </View>

          {/* --- STORY BOOKS SECTION --- */}
          <View className="mt-6 px-5">
            <View className="flex-row items-center mb-4">
              <Image source={ASSETS.ICON_STORY} style={{ width: scale(50), height: scale(50) }} className="mr-1" />
              <View>
                <Text variant='medium' style={{ fontSize: scale(18) }} className="text-gray-800 -mb-2 mt-3">Story Books</Text>
                <Text style={{ fontSize: scale(10) }} className="text-gray-400">Islamic legends histories of the heroes</Text>
              </View>
            </View>

            <TouchableOpacity
              style={{ height: SCREEN_HEIGHT * 0.18 }}
              className="border border-black rounded-[20px] overflow-hidden shadow-sm"
            >
              <Image source={ASSETS.STORY_BANNER} className="w-full h-full" resizeMode="cover" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

export default EmadrasaContent;
