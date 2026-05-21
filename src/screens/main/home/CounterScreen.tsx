import {
    View,
    Dimensions,
    ImageBackground,
    Animated,
    TextInput,
    Pressable,
    ScrollView,
    Modal,
    PanResponder
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Image, TouchableOpacity } from "react-native";
import { useRef, useState, useEffect } from "react";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Sound from 'react-native-sound';
import Text from '../../../components/TextWrapper';
import Svg, { Defs, RadialGradient, Stop, Circle } from "react-native-svg";
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettings } from "../../../hooks/useSettings";



const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 700;

interface AdhkarItem {
    id: number;
    english: string;
    arabic: string;
}


export default function CounterScreen() {
    const navigation = useNavigation();
    const scrollY = useRef(new Animated.Value(0)).current;
    const [maxCount, setMaxCount] = useState("100");
    const [bgImage, setBgImage] = useState(require("../../../../assets/images/ziker_bg.webp"));
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const themes = [
        { id: 1, img: require('../../../../assets/images/ball1.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 2, img: require('../../../../assets/images/ball2.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 3, img: require('../../../../assets/images/ball3.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 4, img: require('../../../../assets/images/ball4.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 5, img: require('../../../../assets/images/ball5.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 6, img: require('../../../../assets/images/ball6.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
        { id: 7, img: require('../../../../assets/images/ball7.webp'), glow1: '#FF4D4D', glow2: '#34A853' },
    ];
    // adhkar menu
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
    const {
        count,
        setCount,
        theme: selectedTheme,
        setTheme: setSelectedTheme,
        adhkar: selectedAdhkar,
        setAdhkar: setSelectedAdhkar,
        soundEnabled: isSoundEnabled,
        setSoundEnabled: setIsSoundEnabled,
    } = useSettings(themes, adhkarList);

    const decrement = () => {
        const newCount = Math.max(0, count - 1);
        setCount(newCount);
    };
    const reset = () => {
        setCount(0);
    };

    const [modalVisible, setModalVisible] = useState(false);

    const handleSelect = (item: AdhkarItem) => {
        setSelectedAdhkar(item);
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
        // Android: android/app/src/main/res/raw/click.mp3
        // iOS: Just add the file to the project in Xcode
        const sound = new Sound('click', Sound.MAIN_BUNDLE, (error) => {
            if (error) {
                console.log('failed to load the sound', error);
                return;
            }
            console.log("sound loaded");
            setClickSound(sound);
        });

        return () => {
            if (sound) sound.release();
        };
    }, []);

    const pulseValue = useRef(new Animated.Value(1)).current;
    const swirlValue = useRef(new Animated.Value(0)).current;


    // The Trigger Function
    const handleIncrement = () => {
        setCount(prev => prev + 1);

        Animated.parallel([
            Animated.sequence([
                Animated.timing(pulseValue, { toValue: 1.1, duration: 50, useNativeDriver: true }),
                Animated.spring(pulseValue, { toValue: 1, friction: 3, useNativeDriver: true }),
            ]),
            Animated.timing(swirlValue, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            })
        ]).start(() => swirlValue.setValue(0));

        // 2. Handle Haptics
        if (isVibrateEnabled) {
            ReactNativeHapticFeedback.trigger("impactLight", options);
        }

        // 3. Handle Sound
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
                    damping: 50,      // Control bounciness 
                    stiffness: 250,    // Control speed 
                    mass: 1,
                })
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
                })
            ]).start();
        }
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


    // Set Count reached logic
    const topNotifyY = useRef(new Animated.Value(-100)).current;
    useEffect(() => {
        const goal = parseInt(maxCount);
        if (count > 0 && count === goal) {
            triggerGoalReached();
        }
    }, [count, maxCount]);

    const triggerGoalReached = () => {
        const options = { enableVibrateFallback: true, ignoreAndroidSystemSettings: false };

        // 1. Double Vibration Pulse
        ReactNativeHapticFeedback.trigger("notificationSuccess", options);
        setTimeout(() => {
            ReactNativeHapticFeedback.trigger("notificationSuccess", options);
        }, 400);

        // 2. Slide Notification Down
        Animated.sequence([
            Animated.timing(topNotifyY, {
                toValue: 50, // Distance from top
                duration: 500,
                useNativeDriver: true,
            }),
            Animated.delay(2000), // Show for 3 seconds
            Animated.timing(topNotifyY, {
                toValue: -100,
                duration: 500,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const bounceBall = () => {
        scaleAnim.stopAnimation(); // stop previous animation
        scaleAnim.setValue(1);     // reset immediately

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
            {/*  Top Notification */}
            <Animated.View
                style={{
                    transform: [{ translateY: topNotifyY }],
                    position: "absolute",
                    top: 20,
                    left: "8%",
                    right: "8%",
                    zIndex: 9999,
                }}
            >
                <View
                    className="rounded-[30px] px-6 py-4 flex-row items-center justify-center"
                    style={{
                        backgroundColor: "rgba(52,168,83,0.95)",
                        shadowColor: "#000",
                        shadowOpacity: 0.25,
                        shadowRadius: 12,
                        shadowOffset: { width: 0, height: 6 },
                        elevation: 12,
                    }}
                >
                    {/* Icon */}
                    <Text className="text-white text-xl mr-2">✨</Text>

                    <View className="items-center">
                        {/* Arabic Title */}
                        <Text className="text-white text-lg font-bold">
                            ما شاء الله! تم بلوغ الهدف
                        </Text>

                        {/* English Subtitle */}
                        <Text className="text-white/90 text-sm mt-1">
                            Goal Reached: {maxCount} 🎉
                        </Text>
                    </View>
                </View>
            </Animated.View>


            {/* 1. FIXED BACKGROUND */}
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1.2, y: 0.5 }}
                style={{
                    position: 'absolute',
                    left: 0, right: 0, top: 0,
                    height: SCREEN_HEIGHT * 0.6,
                }}
            />


            {/* 2. FIXED HEADER */}
            <SafeAreaView className="flex-1">
            <View className="flex-row justify-between items-center px-6  mb-9 mt-8">
                <View className="flex-row items-center">
                    <TouchableOpacity onPress={() => navigation.goBack()} className="w-10 h-10 bg-white/20 rounded-full items-center justify-center">
                        <Icon name="arrow-left" size={20} color="white" />
                    </TouchableOpacity>
                </View>

                {/* Vibration and Sound Icons */}
                <View className="flex-row items-center">

                    {/* Vibrate Toggle */}
                    <TouchableOpacity
                        onPress={() => setIsVibrateEnabled(!isVibrateEnabled)}
                        className={`mr-4 w-10 h-10 items-center justify-center rounded-full ${isVibrateEnabled ? 'bg-white/20' : 'bg-transparent'}`}
                    >
                        <Icon
                            name={isVibrateEnabled ? "vibrate" : "vibrate-off"}
                            size={22}
                            color={isVibrateEnabled ? "white" : "rgba(255,255,255,0.4)"}
                        />
                    </TouchableOpacity>

                    {/* Sound Toggle */}
                    <TouchableOpacity
                        onPress={() => setIsSoundEnabled(!isSoundEnabled)}
                        className={`w-10 h-10 items-center justify-center rounded-full ${isSoundEnabled ? 'bg-white/20' : 'bg-transparent'}`}
                    >
                        <Icon
                            name={isSoundEnabled ? "volume-high" : "volume-off"}
                            size={22}
                            color={isSoundEnabled ? "white" : "rgba(255,255,255,0.4)"}
                        />
                    </TouchableOpacity>
                </View>
            </View>


           <View className="flex-1">
            <View className="bg-white flex-1 rounded-t-[40px] overflow-hidden">
                <Pressable onPress={handleIncrement} className="flex-1">
                    <ImageBackground
                        source={bgImage}
                        resizeMode="cover"
                        // Using dynamic padding based on screen size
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
                                        onChangeText={setMaxCount}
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
                                    <Text className={`text-gray-800 font-medium ${isSmallScreen ? 'text-xl' : 'text-2xl'}`}>
                                        {selectedAdhkar.arabic}
                                    </Text>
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
                        {/* flex-1 distribution scales space dynamically between top controls and theme bar */}
                        <View className="flex-1 justify-center items-center my-2">
                            {/* Dynamic text size scaling */}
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

                            {/* Main Animated Counter Ball */}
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
                                    {/* Decreased sizes structurally to yield maximum container clearance */}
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
                                            onPress={() => setSelectedTheme(item)}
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
                                    <Text className="text-right text-lg text-green-800 mb-1">{item.arabic}</Text>
                                    <Text className="text-left text-gray-600 text-sm font-medium">{item.english}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </Animated.View>
                </View>
            </Modal>
        </View>
            </SafeAreaView>
        </View>
    );
}