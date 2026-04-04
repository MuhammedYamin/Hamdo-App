import React, { useRef, useEffect, useState } from 'react';
import { View, TouchableOpacity, Image, Animated, Dimensions, ImageBackground, Easing } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import Svg, { Path, Defs, Stop, LinearGradient as SvgLinearGradient, G } from "react-native-svg";
import ViewShot from "react-native-view-shot";
import Share from 'react-native-share';
import Text from '../../../components/TextWrapper'
import { SafeAreaView } from 'react-native-safe-area-context';


const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MIN_CARD_HEIGHT = SCREEN_HEIGHT - 120;

const PrayerScreen = () => {
    const navigation = useNavigation();
    const scrollY = useRef(new Animated.Value(0)).current;


    const prayerTimes = [
        { name: 'Fajr', Arabic: 'فجر', time: '04:07', isNext: false },
        { name: 'Sunrise', Arabic: 'الشروق', time: '05:30', isNext: true },
        { name: 'Duhr', Arabic: 'ظهر', time: '12:18', isNext: false },
        { name: 'Asar', Arabic: 'عصر', time: '03:42', isNext: false },
        { name: 'Magrib', Arabic: 'مغرب', time: '07:01', isNext: false },
        { name: 'Isha', Arabic: 'عشاء', time: '08:24', isNext: false },
    ];

    // Dummy timer

    // Constants
    const SIZE = 280;
    const STROKE = 6;
    const GLOW_STROKE = STROKE + 40; // The thickness of the blue glow
    const RADIUS = (SIZE - STROKE) / 2;
    const CENTER = SIZE / 2;

    // Buffer to ensure thick strokes aren't clipped
    const BUFFER = 50;
    const SVG_W = SIZE + (BUFFER * 2);
    const SVG_H = (SIZE / 2) + BUFFER;

    const FAST_MODE = true;
    const TOTAL_SECONDS = FAST_MODE ? 60 : 14400;

    const [secondsRemaining, setSecondsRemaining] = useState(TOTAL_SECONDS);

    const progressAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {

        Animated.timing(progressAnim, {
            toValue: 1,
            duration: TOTAL_SECONDS * 1000,
            easing: Easing.linear,
            useNativeDriver: false,
        }).start();

        const timer = setInterval(() => {
            setSecondsRemaining(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);

    }, []);

    const formatNum = (num: number) => (num < 10 ? `0${num}` : num);

    const h = Math.floor(secondsRemaining / 3600);
    const m = Math.floor((secondsRemaining % 3600) / 60);
    const s = secondsRemaining % 60;

    // Logic for Path (Ensuring start/end matches your dots)
    const startX = STROKE / 2;
    const endX = SIZE - STROKE / 2;
    const centerY = SIZE / 2;

    const arcPath = `M ${startX} ${centerY} A ${RADIUS} ${RADIUS} 0 0 1 ${endX} ${centerY}`;

    const animatedDash = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [Math.PI * RADIUS, 0],
    });

    const ballRotation = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ["-90deg", "90deg"],
    });

    const CONTAINER_SIZE = SIZE + 60;

    const AnimatedPath = Animated.createAnimatedComponent(Path);

    const shareRef = useRef<ViewShot>(null);

    const handleShare = async () => {
        try {
            const uri = await shareRef.current?.capture?.();
            if (!uri) return;

            const options = {
                title: 'Prayer Times',
                url: uri, // The captured image path
                type: 'image/png',
                message: 'Check out today\'s prayer times!', // For text-based sharing apps
            };

            await Share.open(options);
        } catch (err) {
            // If user cancels, it often throws an error, so we catch it here
            console.log("Share Error:", err);
        }
    };

    return (
        <View className="flex-1 bg-[#121212] ">
            {/* 1. FIXED BACKGROUND */}
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1.2, y: 0.5 }}
                style={{
                    position: 'absolute',
                    left: 0, right: 0, top: 0,
                    height: SCREEN_HEIGHT * 0.8,
                }}
            />

            {/* 2. FIXED HEADER */}
            <SafeAreaView className="flex-1">
                <View className="flex-row justify-between items-center px-6 mb-9 mt-10">

                    <View className="flex-row items-center">
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                        >
                            <Icon name="arrow-left" size={24} color="white" />
                        </TouchableOpacity>


                    </View>

                    <View className="flex-row items-center">
                        <View className="items-end mr-2">
                            <Text className="text-white font-bold text-base leading-tight">Home</Text>
                            <Text className="text-white/70 text-[10px]">kota padukare</Text>
                        </View>
                        <Image
                            source={require("../../../../assets/images/icons/loc.webp")}
                            className="w-6 h-6"
                            resizeMode="contain"
                        />
                    </View>
                </View>

                <Animated.ScrollView
                    scrollEventThrottle={16}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    className={'bg-[#302f2f] rounded-t-[40px] rounded-b-[40px] '}
                >
                    
                    <View className="flex-1 bg-white rounded-t-[40px] rounded-b-[40px] overflow-hidden">

                        {/* 3. THE WHITE CONTENT CARD */}
                        <View
                            className="items-center rounded-t-[40px] overflow-hidden"
                        >
                            <View className="w-full rounded-b-[24px] overflow-hidden">
                                <ImageBackground
                                    source={require("../../../../assets/images/ziker_bg.webp")}
                                    resizeMode="cover"
                                    className="w-full items-center"
                                    imageStyle={{ borderTopLeftRadius: 40, borderTopRightRadius: 40, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, opacity: 2 }}
                                >



                                    {/* COUNTDOWN */}
                                    <View className="items-center w-full">

                                        <Text className="text-gray-400 mt-4 text-xs uppercase tracking-[3px]">
                                            Next Prayer
                                        </Text>

                                        <Text className="text-4xl font-light text-[#333] mt-1">
                                            {formatNum(h)} : {formatNum(m)} : {formatNum(s)}
                                        </Text>
                                        {/* ARC CONTAINER */}
                                        <View style={{ height: SVG_H, width: SVG_W, marginTop: -5, alignItems: 'center', justifyContent: 'center' }}>

                                            {/* 1. THE IMAGE BOX (Centered inside the Arc) */}
                                            <View style={{
                                                position: 'absolute',
                                                top: 53 - BUFFER + (CENTER / 2),
                                                width: SIZE - (STROKE * 8),
                                                height: (SIZE / 2) - (STROKE * 4),
                                                borderTopLeftRadius: SIZE / 2,
                                                borderTopRightRadius: SIZE / 2,
                                                overflow: 'hidden',
                                                zIndex: 0, // Lower than everything else
                                            }}>
                                                <Image
                                                    source={require("../../../../assets/images/main.webp")}
                                                    style={{ width: '100%', height: '100%' }}
                                                    resizeMode="cover"
                                                />
                                            </View>

                                            <Svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`}>
                                                <Defs>
                                                    <SvgLinearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                                        <Stop offset="0%" stopColor="#2E7D32" stopOpacity="1" />
                                                        <Stop offset="100%" stopColor="#1a1a1a" stopOpacity="1" />
                                                    </SvgLinearGradient>
                                                </Defs>

                                                {/* Move everything into the center of the buffer zone */}
                                                <G translate={`${BUFFER}, ${BUFFER}`}>

                                                    {/* 1. THE LIGHT BLUE GLOW - Very Thick */}
                                                    <Path
                                                        d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                        stroke="#E3F2FD"
                                                        strokeWidth={GLOW_STROKE}
                                                        fill="none"
                                                        strokeLinecap="round"
                                                        opacity={0.6}
                                                    />

                                                    {/* 2. THE MAIN TRACK (Gradient) */}
                                                    <Path
                                                        d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                        stroke="url(#arcGradient)"
                                                        strokeWidth={STROKE}
                                                        fill="none"
                                                        strokeLinecap="round"
                                                    />

                                                    {/* 3. ANIMATED PROGRESS (White) */}
                                                    <AnimatedPath
                                                        d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                        stroke="#E3F2FD"
                                                        strokeWidth={STROKE}
                                                        fill="none"
                                                        strokeLinecap="round"
                                                        strokeDasharray={Math.PI * RADIUS}
                                                        strokeDashoffset={animatedDash}
                                                        opacity={5}

                                                    />
                                                </G>
                                            </Svg>

                                            {/* DOTS - Adjusted for the BUFFER offset */}


                                            {/* Right Dot */}
                                            <View style={{
                                                position: 'absolute',
                                                right: BUFFER - 9,
                                                top: BUFFER + CENTER - 18,
                                                width: 18, height: 18, borderRadius: 9,
                                                backgroundColor: 'white', borderWidth: 2, borderColor: '#1a1a1a', zIndex: 10
                                            }} />

                                            {/* MOVING BALL PIVOT */}
                                            <Animated.View
                                                pointerEvents="none"
                                                style={{
                                                    position: "absolute",
                                                    width: SIZE,
                                                    height: SIZE,
                                                    top: BUFFER + CENTER - (SIZE / 2),
                                                    alignItems: "center",
                                                    justifyContent: "flex-start",
                                                    transform: [{ rotate: ballRotation }],
                                                }}
                                            >
                                                <View style={{
                                                    width: 22, height: 22, borderRadius: 11,
                                                    backgroundColor: "white",
                                                    borderWidth: 3, borderColor: "#00C853",
                                                    marginTop: -12 + (STROKE / 2),
                                                    elevation: 5,
                                                }} />
                                            </Animated.View>
                                        </View>
                                    </View>




                                    <Text variant='semibold' className="text-gray-800  mb-3 mt-3 text-lg">27 June 2025, Friday</Text>

                                    {/* 4. PRAYER LIST */}
                                    <View className="w-full px-11">
                                        {prayerTimes.map((item, index) => (
                                            <View
                                                key={index}
                                                className={`flex-row items-center justify-between px-6 py-5 rounded-full border mb-2  ${item.isNext ? 'bg-[#31A55A] border-black' : 'bg-[#EFEFEF] border-black'
                                                    }`}
                                            >
                                                <Text variant='semibold' className={`text-xl w-20 ${item.isNext ? 'text-white' : 'text-black'}`}>{item.time}</Text>
                                                <Text variant='medium' className={`text-base  ${item.isNext ? 'text-white' : 'text-gray-900'}`}>{item.name}</Text>
                                                <Text variant='bold' className={`text-xl w-20 text-right ${item.isNext ? 'text-white' : 'text-gray-700'}`}>{item.Arabic}</Text>
                                            </View>
                                        ))}
                                    </View>

                                    {/* TODAY TEXT */}
                                    <Text variant='bold' className="text-black mt-2 mb-2  uppercase text-xs tracking-widest">Today</Text>


                                    {/* --- THE HIDDEN PREMIUM SHARE CARD --- */}
                                    <View className="absolute -left-[5000px] top-0" collapsable={false}>
                                        <ViewShot ref={shareRef} options={{ format: "png", quality: 1.0 }}>
                                            <View className="w-[450px] bg-white overflow-hidden" style={{ aspectRatio: 4 / 5 }}>

                                                {/* 1. BACKGROUND IMAGE (Full Card Background) */}
                                                <Image
                                                    source={require("../../../../assets/images/ziker_bg.webp")}
                                                    className="absolute w-full h-full"
                                                    resizeMode="cover"
                                                />

                                                {/* 2. TOP BRANDING (Right Aligned) */}
                                                <View className="flex-row items-center justify-end p-6 w-full">
                                                    <Text className="mr-3 text-2xl font-bold text-green-900 tracking-tighter">
                                                        Hamdo
                                                    </Text>
                                                    <View className="w-10 h-10 bg-green-800 rounded-xl items-center justify-center shadow-lg">
                                                        <Icon name="mosque" size={20} color="white" />
                                                    </View>
                                                </View>

                                                {/* 3. CENTER CONTENT: HADITH BOX */}
                                                <View className="px-8 mt-2">
                                                    <View className="bg-white/80 p-5 rounded-2xl border border-white/50 shadow-sm">
                                                        <Text className="text-green-900 italic text-center text-base font-medium leading-6 mt-2">
                                                            "The best of people are those that bring most benefit to the rest of mankind."
                                                        </Text>
                                                        <Text className="text-right text-green-700 font-bold mt-2 text-xs">
                                                            — Prophet Muhammad (ﷺ)
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* 4. PRAYER TIMES (Receipt Style with Premium Borders) */}
                                                <View className="px-8 mt-6">
                                                    <View className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100">
                                                        <Text className="text-center text-gray-400 font-bold tracking-widest text-[10px] mb-4 uppercase">
                                                            Today's Schedule • {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                                                        </Text>

                                                        {[
                                                            { name: 'Fajr', time: '05:12 AM' },
                                                            { name: 'Dhuhr', time: '12:34 PM' },
                                                            { name: 'Asr', time: '03:45 PM' },
                                                            { name: 'Maghrib', time: '06:12 PM' },
                                                            { name: 'Isha', time: '07:30 PM' },
                                                        ].map((item, index) => (
                                                            <View
                                                                key={index}
                                                                className={`flex-row justify-between py-3 ${index !== 4 ? 'border-b border-dashed border-gray-200' : ''}`}
                                                            >
                                                                <Text className="text-gray-500 font-semibold text-lg">{item.name}</Text>
                                                                <Text className="text-green-900 font-black text-lg">{item.time}</Text>
                                                            </View>
                                                        ))}
                                                    </View>
                                                </View>

                                                {/* 5. FOOTER: STORE LOGOS */}
                                                <View className="flex-row justify-between items-center px-10 mt-auto mb-8">
                                                    <View>
                                                        <Text className="text-[10px] font-bold text-green-900/60 uppercase tracking-widest">Available on</Text>
                                                        <View className="flex-row mt-1 opacity-80">
                                                            {/* Replace with your actual store PNGs or Icons */}
                                                            <Icon name="logo-apple" size={24} color="#064e3b" className="mr-4" />
                                                            <Icon name="logo-google-playstore" size={22} color="#064e3b" />
                                                        </View>
                                                    </View>
                                                    <Text className="text-green-900/40 text-[10px] font-medium">www.hamdoapp.com</Text>
                                                </View>

                                            </View>
                                        </ViewShot>
                                    </View>
                                </ImageBackground>
                            </View>


                        </View>


                    </View>
                    {/* 5. FOOTER SECTION */}
                    <View
                        className=" w-full bg-[#302f2f] flex-row justify-between items-center px-10 py-5 pb-10 " >
                        <TouchableOpacity className="flex-row items-center">
                            <Icon name="calendar" size={22} color="white" />
                            <Text variant='semibold' className="text-white ml-1  text-base">30 Days</Text>
                        </TouchableOpacity>

                        <TouchableOpacity className="flex-row items-center"
                            onPress={handleShare}
                        >
                            <Icon name="send" size={22} color="white" />
                            <Text variant='semibold' className="text-white ml-1 text-base">Share</Text>
                        </TouchableOpacity>
                    </View>

                </Animated.ScrollView>
            </SafeAreaView>
        </View>

    );
};

export default PrayerScreen;