import {
  View,
  Dimensions,
  ImageBackground,
  Animated,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  PanResponder,
  TouchableOpacity,
  Text as RNText,
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useRef, useState, useEffect } from 'react';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Sound from 'react-native-sound';
import Text from '../../../components/TextWrapper';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getCounter,
  saveCounter,
  getTheme,
  saveTheme,
  getAdhkar,
  saveAdhkar,
  getSoundEnabled,
  saveSoundEnabled,
  getMaxCounter,
  saveMaxCounter,
} from '../../../utils/storage';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 700;

interface AdhkarItem {
  id: number;
  english: string;
  arabic: string;
}

export default function CounterScreen() {
  const navigation = useNavigation();

  const themes = [
    { id: 1, img: require('../../../../assets/images/ball1.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 2, img: require('../../../../assets/images/ball2.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 3, img: require('../../../../assets/images/ball3.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 4, img: require('../../../../assets/images/ball4.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 5, img: require('../../../../assets/images/ball5.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 6, img: require('../../../../assets/images/ball6.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    { id: 7, img: require('../../../../assets/images/ball7.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
  ];

  const adhkarList: AdhkarItem[] = [
    { id: 1, english: "Sallallahu Ala Muhammad\nSallallahu Alaihi Wasallam", arabic: "صلى الله على محمد صلى الله عليه وسلم" },
    { id: 2, english: "Subhanallahi Wa Bihamdihi", arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" },
    { id: 3, english: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ" },
    { id: 4, english: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ" },
    { id: 5, english: "Allahu Akbar", arabic: "اللَّهُ أَكْبَرُ" },
    { id: 6, english: "La ilaha illallah", arabic: "لَا إِلَٰهَ إِلَّا ٱللَّٰهُ" },
    { id: 7, english: "Subhanallah", arabic: "سُبْحَانَ ٱللَّٰهِ" },
    { id: 8, english: "La hawla wa la quwwata illa بالله", arabic: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ" },
    { id: 9, english: "Subhanallahi Wa Bihamdihi\nSubhanallahil Azeem", arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ" },
    { id: 10, english: "Allahumma Salli Ala Muhammad", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ" },
    { id: 11, english: "Allahumma Innaka Afuwwun Tuhibbul Afwa Fa'fu Anni", arabic: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي" },
    { id: 12, english: "Hasbiyallahu La Ilaha Illa Huwa", arabic: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ" },
  ];

  // Direct MMKV synchronous lazy initialization
  const [count, setCount] = useState<number>(() => getCounter());
  const [maxCount, setMaxCount] = useState<string>(() => getMaxCounter() || "100");
  const [selectedTheme, setSelectedTheme] = useState<any>(() => getTheme() || themes[0]);
  const [selectedAdhkar, setSelectedAdhkar] = useState<AdhkarItem>(() => getAdhkar() || adhkarList[0]);
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => getSoundEnabled());

  const [bgImage] = useState(require('../../../../assets/images/ziker_bg.webp'));
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Handlers with synchronous MMKV saving
  const handleMaxCountChange = (val: string) => {
    setMaxCount(val);
    saveMaxCounter(val);
  };

  const handleSelectTheme = (theme: any) => {
    setSelectedTheme(theme);
    saveTheme(theme);
  };

  const handleToggleSound = () => {
    const nextState = !isSoundEnabled;
    setIsSoundEnabled(nextState);
    saveSoundEnabled(nextState);
  };

  const decrement = () => {
    const newCount = Math.max(0, count - 1);
    setCount(newCount);
    saveCounter(newCount);
  };

  const reset = () => {
    setCount(0);
    saveCounter(0);
  };

  const [modalVisible, setModalVisible] = useState(false);

  const handleSelect = (item: AdhkarItem) => {
    setSelectedAdhkar(item);
    saveAdhkar(item);
    setModalVisible(false);
  };

  // Audio and vibration
  const options = {
    enableVibrateFallback: true,
    ignoreAndroidSystemSettings: false,
  };
  const [isVibrateEnabled, setIsVibrateEnabled] = useState(true);

  Sound.setCategory('Playback');
  const [clickSound, setClickSound] = useState<Sound | null>(null);

  useEffect(() => {
    const sound = new Sound('click', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('failed to load the sound', error);
        return;
      }
      setClickSound(sound);
    });

    return () => {
      if (sound) sound.release();
    };
  }, []);

  const pulseValue = useRef(new Animated.Value(1)).current;
  const swirlValue = useRef(new Animated.Value(0)).current;

  // Incrementor
  const handleIncrement = () => {
    const newCount = count + 1;
    setCount(newCount);
    saveCounter(newCount);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(pulseValue, { toValue: 1.1, duration: 50, useNativeDriver: true }),
        Animated.spring(pulseValue, { toValue: 1, friction: 3, useNativeDriver: true }),
      ]),
      Animated.timing(swirlValue, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start(() => swirlValue.setValue(0));

    if (isVibrateEnabled) {
      ReactNativeHapticFeedback.trigger('impactLight', options);
    }

    if (isSoundEnabled && clickSound) {
      clickSound.stop(() => {
        clickSound.play();
      });
    }
  };

  const panY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (modalVisible) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(panY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 50,
          stiffness: 250,
          mass: 1,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(panY, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalVisible]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          panY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 0.5) {
          setModalVisible(false);
        } else {
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 5,
          }).start();
        }
      },
    })
  ).current;

  const triggerGoalReached = () => {
    const hapticOptions = { enableVibrateFallback: true, ignoreAndroidSystemSettings: false };

    ReactNativeHapticFeedback.trigger('notificationSuccess', hapticOptions);
    setTimeout(() => {
      ReactNativeHapticFeedback.trigger('notificationSuccess', hapticOptions);
    }, 400);

    Animated.sequence([
      Animated.timing(topNotifyY, {
        toValue: 50,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(topNotifyY, {
        toValue: -100,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Goal Reached
  const topNotifyY = useRef(new Animated.Value(-100)).current;
  useEffect(() => {
    const goal = parseInt(maxCount);
    if (count > 0 && count === goal) {
      triggerGoalReached();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, maxCount]);


  const bounceBall = () => {
    scaleAnim.stopAnimation();
    scaleAnim.setValue(1);

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.88,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };
    return (
        <View className="flex-1 bg-[#121212] ">
        {/* Top Notification */}
        <Animated.View
          style={{
            transform: [{ translateY: topNotifyY }],
            position: "absolute",
            top: 20,
            left: "6%",
            right: "6%",
            zIndex: 9999,
          }}
        >
          <View
            className="rounded-[24px] px-5 py-4 flex-row items-center border"
            style={{
              backgroundColor: "#F2F7F4",
              borderColor: "#CDE2D6",
              shadowColor: "#0A291C",
              shadowOpacity: 0.12,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 6 },
              elevation: 8,
            }}
          >
            {/* Premium Badge Container */}
            <View
              className="w-11 h-11 rounded-full items-center justify-center mr-3.5 border"
              style={{
                backgroundColor: "#E1EFE7",
                borderColor: "#BDD9C8",
              }}
            >
              <Text className="text-xl">✨</Text>
            </View>

            {/* Text Stack */}
            <View className="flex-1 items-start">
              {/* Arabic Title */}
              <Text className="text-[#0F3822] text-base font-bold tracking-wide">
                ما شاء الله! تم بلوغ الهدف
              </Text>

              {/* English Subtitle */}
              <Text className="text-[#2D5E43] text-xs font-medium mt-0.5">
                Goal Reached: <Text className="text-[#0F3822] font-extrabold">{maxCount}</Text> 🎉
              </Text>
            </View>
          </View>
        </Animated.View>

            {/* 1. FIXED BACKGROUND */}
            <LinearGradient
            colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
            locations={[0, 0.2, 0.42, 0.66]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.1, y: 1 }}
                style={{
                    position: 'absolute',
                    left: 0, right: 0, top: 0,
                    height: SCREEN_HEIGHT * 0.4,
                }}
            />


            {/* 2. FIXED HEADER */}
        <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>

            <View className="flex-row justify-between items-center px-6  mb-9 mt-8">
                <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "rgba(255, 255, 255, 0.65)",
                  shadowColor: "#000000",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.55,
                  shadowRadius: 15,
                  elevation: 7,
                }}
              >
                <Icon name="arrow-left" size={22} color="black" />
              </TouchableOpacity>
                </View>

                {/* Vibration and Sound Icons */}
                <View className="flex-row items-center">

                  {/* Vibrate Toggle */}
                  <TouchableOpacity
                    onPress={() => setIsVibrateEnabled(!isVibrateEnabled)}
                    activeOpacity={0.75}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: "center",
                      justifyContent: "center",

                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderColor: "rgba(255, 255, 255, 0.65)",

                      shadowColor: "#000000",
                      shadowOffset: {
                        width: 0,
                        height: 4,
                      },
                      shadowOpacity: 0.55,
                      shadowRadius: 15,
                      elevation: 7,

                      marginRight: 12,
                    }}
                  >
                    <Icon
                      name={isVibrateEnabled ? "vibrate" : "vibrate-off"}
                      size={22}
                      color={isVibrateEnabled ? "#173B1A" : "#9E9E9E"}
                    />
                  </TouchableOpacity>


                  {/* Sound Toggle */}
                  <TouchableOpacity
                    onPress={handleToggleSound}
                    activeOpacity={0.75}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: "center",
                      justifyContent: "center",

                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderColor: "rgba(255, 255, 255, 0.65)",

                      shadowColor: "#000000",
                      shadowOffset: {
                        width: 0,
                        height: 4,
                      },
                      shadowOpacity: 0.55,
                      shadowRadius: 15,
                      elevation: 7,
                    }}
                  >
                    <Icon
                      name={isSoundEnabled ? "volume-high" : "volume-off"}
                      size={22}
                      color={isSoundEnabled ? "#173B1A" : "#9E9E9E"}
                    />
                  </TouchableOpacity>

                </View>
            </View>

            <View className="bg-white flex-1 rounded-t-[40px] overflow-hidden">
                <Pressable onPress={handleIncrement} className="flex-1">
                    <ImageBackground
                        source={bgImage}
                        resizeMode="cover"
                        className={`flex-1 w-full px-6 ${isSmallScreen ? 'pt-4 pb-4' : 'pt-6 pb-6'} justify-between`}
                        imageStyle={{ opacity: 1 }}
                    >
                        {/* 1. TOP CONTROLS SECTION */}
                        <View className={isSmallScreen ? "gap-2" : "gap-3"}>
                            {/* Set Value & Reset Box */}
                            <Pressable
                                onPress={(e) => e.stopPropagation()}
                                className="bg-gray-50/50 rounded-2xl p-3 flex-row items-center justify-between border border-gray-100"
                            >
                                <View className="flex-row items-center">
                                    <Text className="text-gray-600 text-sm font-medium">Set value: </Text>
                                    <TextInput
                                        className="text-black text-lg font-bold p-0 min-w-[50px]"
                                        keyboardType="numeric"
                                        value={maxCount}
                                        onChangeText={handleMaxCountChange}
                                    />
                                </View>

                                <View className="flex-row gap-6">
                                    <TouchableOpacity onPress={(e) => { e.stopPropagation(); decrement(); }}>
                                        <Icon name="minus" size={22} color="black" />
                                    </TouchableOpacity>

                                    <TouchableOpacity onPress={reset}>
                                        <Icon name="reload" size={22} color="black" />
                                    </TouchableOpacity>
                                </View>
                            </Pressable>

                            {/* 2. PRAYER BOX */}
                            <Pressable
                                onPress={(e) => e.stopPropagation()}
                                className="bg-gray-50/50 rounded-2xl p-3.5 flex-row justify-between items-center border border-gray-100"
                            >
                                <View className="flex-1 mr-3">
                                    <RNText className={`text-gray-800 font-medium ${isSmallScreen ? 'text-xl' : 'text-2xl'}`}>
                                        {selectedAdhkar.arabic}
                                    </RNText>
                                    <Text className="text-gray-800 text-xs font-medium mt-0.5">
                                        {selectedAdhkar.english}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setModalVisible(true)}
                                    className="bg-[#34A853] px-4 py-1.5 rounded-full"
                                >
                                    <Text className="text-white text-xs font-bold">Adhkar</Text>
                                </TouchableOpacity>
                            </Pressable>
                        </View>

                        {/* 2. MIDDLE INTERACTIVE COUNTER AREA */}
                        <View className="flex-1 justify-center items-center my-2">
                            <Text
                                className="font-black text-gray-800 interpretation-none"
                                style={{
                                    fontSize: isSmallScreen ? 85 : 110,
                                    includeFontPadding: false,
                                    lineHeight: isSmallScreen ? 95 : 120
                                }}
                            >
                                {count}
                            </Text>

                            <Pressable
                                onPress={() => {
                                    bounceBall();
                                    handleIncrement();
                                }}
                                className="items-center justify-center"
                            >
                                <Animated.View
                                    style={{
                                        transform: [{ scale: scaleAnim }],
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <View
                                        style={{
                                            width: isSmallScreen ? 180 : 220,
                                            height: isSmallScreen ? 180 : 220,
                                            borderRadius: isSmallScreen ? 90 : 110,
                                            overflow: "hidden",
                                            backgroundColor: "white",
                                            elevation: 4,
                                            shadowColor: '#000',
                                            shadowOffset: { width: 0, height: 2 },
                                            shadowOpacity: 0.15,
                                            shadowRadius: 3,
                                        }}
                                    >
                                        <ImageBackground
                                            source={selectedTheme.img}
                                            style={{ width: "100%", height: "100%" }}
                                            resizeMode="cover"
                                        />
                                    </View>
                                </Animated.View>
                            </Pressable>
                        </View>

                        {/* 3. BOTTOM SECTION: Theme Selector */}
                        <View className="w-full">
                            <Pressable
                                onPress={(e) => e.stopPropagation()}
                                className="bg-gray-50/80 rounded-[30px] px-4 py-2.5 border border-gray-100 shadow-sm"
                            >
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{ gap: 10, alignItems: 'center' }}
                                >
                                    {themes.map((item, index) => (
                                        <TouchableOpacity
                                            key={index}
                                            onPress={() => handleSelectTheme(item)}
                                            style={{
                                                borderColor: selectedTheme.id === item.id ? item.glow1 : 'transparent',
                                                borderWidth: 2,
                                                padding: 2
                                            }}
                                            className="w-12 h-12 rounded-full overflow-hidden"
                                        >
                                            <ImageBackground
                                                source={item.img}
                                                className="flex-1 rounded-full overflow-hidden"
                                            />
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </Pressable>
                        </View>

                    </ImageBackground>
                </Pressable>
            </View>

            {/* ADHKAR MODAL */}
            <Modal
                transparent={true}
                visible={modalVisible}
                animationType="none"
                onRequestClose={() => setModalVisible(false)}
            >
                <View className="flex-1 justify-end">
                    <Animated.View
                        style={{ opacity: backdropOpacity }}
                        className="absolute inset-0 bg-black/50"
                    >
                        <Pressable className="flex-1" onPress={() => setModalVisible(false)} />
                    </Animated.View>

                    <Animated.View
                        style={{
                            transform: [{ translateY: panY }],
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: -4 },
                            shadowOpacity: 0.1,
                            shadowRadius: 10,
                            elevation: 20,
                        }}
                        className="bg-white rounded-t-[40px] p-6 pb-10 max-h-[80%] w-full"
                    >
                        <View
                            {...panResponder.panHandlers}
                            className="w-full items-center py-4 -mt-2"
                        >
                            <View className="w-12 h-1.5 bg-gray-300 rounded-full" />
                        </View>

                        <Text className="text-xl font-bold mb-4 text-center">Select Adhkar</Text>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            overScrollMode="never"
                            bounces={false}
                        >
                            {adhkarList.map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    onPress={() => handleSelect(item)}
                                    activeOpacity={0.7}
                                    className={`p-4 mb-3 rounded-2xl border ${
                                        selectedAdhkar.id === item.id
                                            ? 'bg-green-50 border-green-500'
                                            : 'bg-gray-50 border-gray-100'
                                    }`}
                                >
                                    <RNText className="text-right text-lg text-green-800 mb-1">{item.arabic}</RNText>
                                    <Text className="text-left text-gray-600 text-sm font-medium">{item.english}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </Animated.View>
                </View>
            </Modal>

        </SafeAreaView>
        </View>
    );
}
