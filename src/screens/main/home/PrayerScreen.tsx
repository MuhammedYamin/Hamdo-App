import React, { useRef, useEffect, useState } from 'react';
import {
    View,
    TouchableOpacity,
    Image,
    Animated,
    Dimensions,
    ImageBackground,
    Easing,
    Modal,
    ScrollView,
    Linking
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import Svg, { Path, Defs, Stop, LinearGradient as SvgLinearGradient, G } from "react-native-svg";
import ViewShot from "react-native-view-shot";
import Share from 'react-native-share';
import Text from '../../../components/TextWrapper'
import { SafeAreaView } from 'react-native-safe-area-context';
import RNPickerSelect from 'react-native-picker-select';

// Engine Custom Hooks and Constants
import { usePrayerEngine } from '../../../hooks/usePrayerEngine';
import { JuristicMethod, CalculationMethod } from '../../../utils/storage';
import { WORLD_TIMEZONES } from '../../../utils/timezones';
import { REGIONAL_LOCATION_DATA } from '../../../utils/regionalData';
import { MonthlyTimetableModal } from '../../../components/MonthlyPrayerTimeModal';
import { getPrayerCoordinates } from '../../../utils/storage';
import { PickerStyle } from 'react-native-picker-select';


const PrayerScreen = () => {
    const navigation = useNavigation();
    const scrollY = useRef(new Animated.Value(0)).current;
    const [isSettingsVisible, setIsSettingsVisible] = useState(false);
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');
    const SCREEN_WIDTH = Dimensions.get('window').width;
    const slideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
    const [isTimetableVisible, setIsTimetableVisible] = useState(false);
    const locationInfo = getPrayerCoordinates();

    //  Open Handler: Mount modal, wait a micro-frame, then slide from right
    const openSettings = () => {
        slideAnim.setValue(SCREEN_WIDTH);
        setIsSettingsVisible(true);
        requestAnimationFrame(() => {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }).start();
        });
    };

    //  Close Handler: Slide completely off-screen, then unmount modal container
    const closeModal = () => {
        Animated.timing(slideAnim, {
            toValue: SCREEN_WIDTH,
            duration: 250,
            useNativeDriver: true,
        }).start(() => {
            setIsSettingsVisible(false);
        });
    };

    //  Consume high-performance mathematical engine hook
    const {
        prayers,
        secondsRemaining,
        currentDateString,
        cityName,
        settings,
        actions
    } = usePrayerEngine();

    const activeNextPrayer = prayers.find(p => p.isNext) || prayers[0];
    const SIZE = 280;
    const STROKE = 6;
    const GLOW_STROKE = STROKE + 40;
    const RADIUS = (SIZE - STROKE) / 2;
    const CENTER = SIZE / 2;
    const BUFFER = 50;
    const SVG_W = SIZE + (BUFFER * 2);
    const SVG_H = (SIZE / 2) + BUFFER;
    const FAST_MODE = true;
    const progressAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const totalDurationWindow = 14400;
        const currentProgressPercentage = Math.min(1, Math.max(0, 1 - (secondsRemaining / totalDurationWindow)));

        Animated.timing(progressAnim, {
            toValue: currentProgressPercentage,
            duration: 500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: false,
        }).start();
    }, [secondsRemaining]);

    const formatNum = (num: number) => (num < 10 ? `0${num}` : num);
    const h = Math.floor(secondsRemaining / 3600);
    const m = Math.floor((secondsRemaining % 3600) / 60);
    const s = secondsRemaining % 60;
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
    const AnimatedPath = Animated.createAnimatedComponent(Path);
    const shareRef = useRef<ViewShot>(null);



    interface ShareCardProps {
        shareRef: React.RefObject<any>;
        locationName: string; // e.g., "Makkah", "Dubai", "Riyadh"
        prayerTimes: {
            fajr: string;
            dhuhr: string;
            asr: string;
            maghrib: string;
            isha: string;
        };
    }


    const formattedDate = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });


    // Safely look up prayer times regardless of whether your engine uses .id, .name, or .key
    const findPrayerTime = (identifier: string, fallback: string): string => {
        const found = prayers.find(p => {
            const prayerName = (p as any).id || (p as any).name || (p as any).key || '';
            return prayerName.toLowerCase() === identifier.toLowerCase();
        });
        return found ? found.time : fallback;
    };

    const dynamicPrayerTimes = {
        fajr: findPrayerTime('fajr', '05:12 AM'),
        sunrise: findPrayerTime('sunrise', '06:30 AM'),
        dhuhr: findPrayerTime('dhuhr', '12:34 PM'),
        asr: findPrayerTime('asr', '03:45 PM'),
        maghrib: findPrayerTime('maghrib', '06:12 PM'),
        isha: findPrayerTime('isha', '07:30 PM'),
    };

    const scheduleData = [
        { name: 'Fajr', time: dynamicPrayerTimes.fajr },
        {
            name: 'Sunrise',
            time: dynamicPrayerTimes.sunrise,
        },
        { name: 'Dhuhr', time: dynamicPrayerTimes.dhuhr },
        { name: 'Asr', time: dynamicPrayerTimes.asr },
        { name: 'Maghrib', time: dynamicPrayerTimes.maghrib },
        { name: 'Isha', time: dynamicPrayerTimes.isha },
    ];

    const handleShare = async () => {
        try {
            const viewShotInstance = shareRef.current;
            if (!viewShotInstance || typeof viewShotInstance.capture !== 'function') {
                return;
            }

            const uri = await viewShotInstance.capture();
            if (!uri) return;

            const options = {
                title: "Today's Prayer Schedule",
                url: uri,
                type: 'image/png',
                message: `Check out today's prayer times for ${cityName || 'my location'}!`,
            };

            await Share.open(options);
        } catch (err) {
            console.log("Share Sheet Dismissed or Errored:", err);
        }
    };

    // Data structures mapped cleanly for Picker selectors
    const madhabOptions = [
        { label: 'Shafi / Maliki / Hanbali', value: JuristicMethod.STANDARD },
        { label: 'Hanafi', value: JuristicMethod.HANAFI },
    ];
    const methodOptions = Object.keys(CalculationMethod).map(key => ({
        label: key.replace(/_/g, ' '),
        value: CalculationMethod[key as keyof typeof CalculationMethod],
    }));
    const timezoneOptions = WORLD_TIMEZONES.map(tz => ({
        label: `${tz.name} (${tz.offset})`,
        value: tz.id,
    }));


    const pickerStyles: PickerStyle = {
        inputAndroid: {
            color: '#111111',
            fontSize: 14,
            fontWeight: '500',
            paddingRight: 30,
        },
        inputIOS: {
            color: '#111111',
            fontSize: 14,
            fontWeight: '500',
            paddingVertical: 12,
            paddingRight: 30,
        },
        placeholder: {
            color: '#9ca3af',
        },
        iconContainer: {
            top: 14,
            right: 12,
        },
    };

    const PickerIcon = () => (
        <Icon name="chevron-down" size={18} color="#000" />
    );

    return (
        <>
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
          <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
            <View className="flex-row justify-between items-center px-6 mb-9 mt-10">

                        {/* LEFT */}
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                        >
                            <Icon name="arrow-left" size={24} color="white" />
                        </TouchableOpacity>

                        {/* RIGHT GROUP */}
                        <View className="flex-row items-center">

                            {/* LOCATION */}
                            <View className="flex-row items-center mr-3">
                                <View className="items-end mr-2">
                                    <Text className="text-white font-bold text-base leading-tight">
                                        Home
                                    </Text>

                                    <Text className="text-white/70 text-[10px]">
                                        kota padukare
                                    </Text>
                                </View>

                                <Image
                                    source={require("../../../../assets/images/icons/loc.webp")}
                                    className="w-6 h-6"
                                    resizeMode="contain"
                                />
                            </View>

                            {/* SETTINGS BUTTON */}
                            <TouchableOpacity
                                onPress={openSettings} // <-- Change this from setting state manually
                                className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                            >
                                <Icon name="settings" size={20} color="white" />
                            </TouchableOpacity>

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
                                                Next: {activeNextPrayer?.name || 'Prayer'}
                                            </Text>

                                            <Text className="text-4xl font-light text-[#333] mt-1">
                                                {formatNum(h)} : {formatNum(m)} : {formatNum(s)}
                                            </Text>

                                            {/* ARC GRAPHIC CONTAINER */}
                                            <View style={{ height: SVG_H, width: SVG_W, marginTop: -5, alignItems: 'center', justifyContent: 'center' }}>
                                                <View style={{
                                                    position: 'absolute',
                                                    top: 53 - BUFFER + (CENTER / 2),
                                                    width: SIZE - (STROKE * 8),
                                                    height: (SIZE / 2) - (STROKE * 4),
                                                    borderTopLeftRadius: SIZE / 2,
                                                    borderTopRightRadius: SIZE / 2,
                                                    overflow: 'hidden',
                                                    zIndex: 0,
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

                                                    <G translate={`${BUFFER}, ${BUFFER}`}>
                                                        <Path
                                                            d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                            stroke="#E3F2FD"
                                                            strokeWidth={GLOW_STROKE}
                                                            fill="none"
                                                            strokeLinecap="round"
                                                            opacity={0.6}
                                                        />

                                                        <Path
                                                            d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                            stroke="url(#arcGradient)"
                                                            strokeWidth={STROKE}
                                                            fill="none"
                                                            strokeLinecap="round"
                                                        />

                                                        <AnimatedPath
                                                            d={`M 0 ${CENTER} A ${RADIUS} ${RADIUS} 0 0 1 ${SIZE} ${CENTER}`}
                                                            stroke="#E3F2FD"
                                                            strokeWidth={STROKE}
                                                            fill="none"
                                                            strokeLinecap="round"
                                                            strokeDasharray={Math.PI * RADIUS}
                                                            strokeDashoffset={animatedDash}
                                                        />
                                                    </G>
                                                </Svg>

                                                <View style={{
                                                    position: 'absolute',
                                                    right: BUFFER - 9,
                                                    top: BUFFER + CENTER - 18,
                                                    width: 18, height: 18, borderRadius: 9,
                                                    backgroundColor: 'white', borderWidth: 2, borderColor: '#1a1a1a', zIndex: 10
                                                }} />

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

                                        <Text variant='semibold' className="text-gray-800 mb-3 mt-3 text-lg text-center">
                                            {currentDateString}
                                        </Text>


                                        {/* 4. DYNAMIC PRAYER LIST */}
                                        <View className="w-full px-11">
                                            {prayers.map((item, index) => (
                                                <View
                                                    key={index}
                                                    className={`flex-row items-center justify-between px-6 py-5 rounded-full border mb-2 ${item.isNext ? 'bg-[#31A55A] border-black' : 'bg-[#EFEFEF] border-black'
                                                        }`}
                                                >
                                                    <Text variant='semibold' className={`text-xl w-15 ${item.isNext ? 'text-white' : 'text-black'}`}>{item.time}</Text>
                                                    <Text variant='medium' className={`text-base ${item.isNext ? 'text-white' : 'text-gray-900'}`}>{item.name}</Text>
                                                    <Text variant='bold' className={`text-xl w-20 text-right ${item.isNext ? 'text-white' : 'text-gray-700'}`}>{item.Arabic}</Text>
                                                </View>
                                            ))}
                                        </View>

                                        <Text variant='bold' className="text-black mt-2 mb-2  uppercase text-xs tracking-widest">Today</Text>

                                        {/* PREMIUM GOLD SHARE CARD */}
                                        <View
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                zIndex: -50,
                                                opacity: 0,
                                            }}
                                            pointerEvents="none"
                                            collapsable={false}
                                        >
                                            <ViewShot ref={shareRef} options={{ format: 'png', quality: 1 }}>
                                                <View className="w-[450px] h-[600px] bg-[#f7f1e7] overflow-hidden relative">

                                                    {/* BACKGROUND */}
                                                    <Image
                                                        source={require('../../../../assets/images/ziker_bg.webp')}
                                                        className="absolute w-full h-full opacity-10"
                                                        resizeMode="cover"
                                                    />

                                                    <View className="absolute w-full h-full bg-[#f7f1e7]/95" />

                                                    {/* MAIN */}
                                                    <View className="flex-1 px-7 pt-5">

                                                        {/* HADITH */}
                                                        <View className="border-l-[3px] border-[#c9a56a] pl-4">
                                                            <Text className="text-[16px] leading-8 italic font-semibold text-[#5e4522]">
                                                                “The best of people are those who are most beneficial to people.”
                                                            </Text>

                                                            <Text className="text-[10px] uppercase tracking-[2px] text-[#b08a55] font-black mt-2">
                                                                Prophet Muhammad ﷺ — Al-Mu'jam al-Awsat 6192
                                                            </Text>
                                                        </View>

                                                        {/* DATE */}
                                                        <View className="mt-5">
                                                            <Text className="text-[34px] leading-[38px] font-black tracking-tight text-[#2f2417]">
                                                                {formattedDate}
                                                            </Text>

                                                            {/* LOCATION + BRAND */}
                                                            <View className="flex-row justify-between items-center mt-3">

                                                                {/* LOCATION */}
                                                                <View className="flex-row items-center">
                                                                    <Icon name="map-pin" size={12} color="#8b6b3e" />

                                                                    <Text className="ml-2 text-[11px] uppercase tracking-[2px] font-black text-[#8b6b3e]">
                                                                        {cityName || 'My Location'}
                                                                    </Text>
                                                                </View>


                                                            </View>
                                                        </View>

                                                        {/* PRAYER LIST */}
                                                        <View className="mt-5 border-t border-[#eadcc5]">

                                                            {scheduleData.map((item, index) => (
                                                                <View
                                                                    key={index}
                                                                    className="flex-row justify-between items-center py-4 border-b border-[#f0e5d3]"
                                                                >
                                                                    <Text className="text-[17px] font-bold text-[#6f4f28]">
                                                                        {item.name}
                                                                    </Text>

                                                                    <Text className="text-[20px] font-black tracking-tight text-[#2f2417]">
                                                                        {item.time}
                                                                    </Text>
                                                                </View>
                                                            ))}
                                                        </View>

                                                        {/* DOWNLOAD SECTION */}
                                                        <View className="mt-auto pt-2 border-t border-[#eadcc5]">

                                                            {/* TITLE */}
                                                            <Text className="text-center text-[10px] uppercase tracking-[3px] text-[#000000] font-black">
                                                                Hamdo App
                                                            </Text>

                                                            <View className="flex-row justify-center items-center">

                                                                {/* GOOGLE PLAY */}
                                                                <TouchableOpacity
                                                                    activeOpacity={0.8}
                                                                    onPress={() =>
                                                                        Linking.openURL(
                                                                            'https://play.google.com/store/apps/details?id=YOUR_APP_ID'
                                                                        )
                                                                    }
                                                                >
                                                                    <Image
                                                                        source={require('../../../../assets/images/playstore.png')}
                                                                        className="w-[135px] h-[43px]"
                                                                        resizeMode="contain"
                                                                    />
                                                                </TouchableOpacity>

                                                                {/* APP STORE */}
                                                                <TouchableOpacity
                                                                    activeOpacity={0.8}
                                                                    className="ml-1"
                                                                    onPress={() =>
                                                                        Linking.openURL(
                                                                            'https://apps.apple.com/app/idYOUR_APPLE_ID'
                                                                        )
                                                                    }
                                                                >
                                                                    <Image
                                                                        source={require('../../../../assets/images/appstore.png')}
                                                                        className="w-[110px] h-[30px]"
                                                                        resizeMode="contain"
                                                                    />
                                                                </TouchableOpacity>
                                                            </View>
                                                        </View>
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
                            <TouchableOpacity
                                onPress={() => setIsTimetableVisible(true)}
                                className="flex-row items-center active:opacity-80"
                            >
                                <Icon name="calendar" size={22} color="white" />
                                <Text variant='semibold' className="text-white ml-1 text-base">30 Days</Text>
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

                {/* MONTHLY TIMETABLE MODAL */}
                <MonthlyTimetableModal
                    isVisible={isTimetableVisible}
                    onClose={() => setIsTimetableVisible(false)}
                    settings={settings}
                    locationInfo={locationInfo}
                    cityName={cityName}
                />
            </View>

            {/* SETTINGS INTERACTIVE MODAL */}
            <Modal
                visible={isSettingsVisible}
                animationType="none"
                transparent
                onRequestClose={() => closeModal()}
            >
                <Animated.View
                    style={{
                        flex: 1,
                        transform: [{ translateX: slideAnim }],
                    }}
                >
                    <SafeAreaView className="flex-1 bg-white">
                        <View className="flex-row justify-between items-center px-6 py-5 border-b border-gray-100">
                            <View>
                                <Text variant="bold" className="text-black text-xl">Settings</Text>
                                <Text className="text-gray-500 text-xs mt-1">Prayer calculation preferences</Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => closeModal()}
                                className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
                            >
                                <Icon name="x" size={20} color="#111" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>

                            {/* MADHAB CHOICE PICKER */}
                            <View className="mb-6">
                                <Text variant="semibold" className="text-gray-700 text-sm mb-2">Madhab</Text>
                                <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                    <RNPickerSelect
                                        placeholder={{}}
                                        value={settings.madhab}
                                        onValueChange={(val) => actions.updateMadhab(val)}
                                        items={madhabOptions}
                                        useNativeAndroidPickerStyle={false}
                                        Icon={PickerIcon}
                                        style={pickerStyles}
                                    />
                                </View>
                            </View>

                            {/* METHOD CHOICE PICKER */}
                            <View className="mb-6">
                                <Text variant="semibold" className="text-gray-700 text-sm mb-2">Calculation Method</Text>
                                <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                    {/* METHOD */}
                                    <RNPickerSelect
                                        placeholder={{}}
                                        value={settings.method}
                                        onValueChange={(val) => actions.updateMethod(val)}
                                        items={methodOptions}
                                        useNativeAndroidPickerStyle={false}
                                        Icon={PickerIcon}
                                        style={pickerStyles}
                                    />
                                </View>
                            </View>

                            {/* TIMEZONE CHOICE PICKER */}
                            <View className="mb-6">
                                <Text variant="semibold" className="text-gray-700 text-sm mb-2">Timezone Override</Text>
                                <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                    <RNPickerSelect
                                        placeholder={{}}
                                        value={settings.timezone}
                                        onValueChange={(val) => actions.updateTimezone(val)}
                                        items={timezoneOptions}
                                        useNativeAndroidPickerStyle={false}
                                        Icon={PickerIcon}
                                        style={pickerStyles}
                                    />
                                </View>
                            </View>

                            {/* REGIONAL LOCAL SETTINGS MANAGER */}
                            <View className="mb-6 bg-gray-50/50 p-4 rounded-3xl border border-gray-100">
                                <View className="flex-row justify-between items-center mb-2">
                                    <View className="flex-1 pr-4">
                                        <Text variant="semibold" className="text-black text-sm">Enable Regional Timings</Text>
                                        <Text className="text-gray-500 text-xs mt-0.5">
                                            Overrides coordinates with local regional authorities and custom calculation methods.
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => actions.updateRegionalEnabled(!settings.regionalLocation.enabled)}
                                        className={`w-12 h-7 rounded-full p-1 ${settings.regionalLocation.enabled ? 'bg-black items-end' : 'bg-gray-300 items-start'}`}
                                    >
                                        <View className="w-5 h-5 bg-white rounded-full shadow-sm" />
                                    </TouchableOpacity>
                                </View>

                                {settings.regionalLocation.enabled && (
                                    <View className="mt-4 pt-4 border-t border-gray-200/60">
                                        {/* COUNTRY PICKER */}
                                        <View className="mb-4">
                                            <Text variant="semibold" className="text-gray-700 text-xs mb-2">Select Country</Text>
                                            <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                                <RNPickerSelect
                                                    placeholder={{ label: 'Choose Country...', value: null }}
                                                    value={settings.regionalLocation.country}
                                                    onValueChange={(val) => actions.updateRegionalCountry(val)}
                                                    items={Object.keys(REGIONAL_LOCATION_DATA).map(country => ({
                                                        label: country,
                                                        value: country
                                                    }))}
                                                    useNativeAndroidPickerStyle={false}
                                                    Icon={PickerIcon}
                                                    style={pickerStyles}
                                                />

                                            </View>
                                        </View>

                                        {/* STATE PICKER */}
                                        {settings.regionalLocation.country && REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.hasSubRegions && (
                                            <View className="mb-4">
                                                <Text variant="semibold" className="text-gray-700 text-xs mb-2">Select State / Province</Text>
                                                <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                                    <RNPickerSelect
                                                        placeholder={{ label: 'Choose State...', value: null }}
                                                        value={settings.regionalLocation.state}
                                                        onValueChange={(val) => actions.updateRegionalState(val)}
                                                        items={Object.keys(
                                                            REGIONAL_LOCATION_DATA[
                                                                settings.regionalLocation.country
                                                            ]?.states || {}
                                                        ).map(state => ({
                                                            label: state,
                                                            value: state
                                                        }))}
                                                        useNativeAndroidPickerStyle={false}
                                                        Icon={PickerIcon}
                                                        style={pickerStyles}
                                                    />

                                                </View>
                                            </View>
                                        )}

                                        {/* DISTRICT PICKER */}
                                        {settings.regionalLocation.country && settings.regionalLocation.state && REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.hasSubRegions && (
                                            <View className="mb-2">
                                                <Text variant="semibold" className="text-gray-700 text-xs mb-2">Select District / Zone</Text>
                                                <View className="bg-gray-100 rounded-2xl px-4 py-1">
                                                    <RNPickerSelect
                                                        placeholder={{ label: 'Choose District...', value: null }}
                                                        value={settings.regionalLocation.district}
                                                        onValueChange={(val) => actions.updateRegionalDistrict(val)}
                                                        items={Object.entries(
                                                            REGIONAL_LOCATION_DATA[
                                                                settings.regionalLocation.country
                                                            ]?.states?.[
                                                            settings.regionalLocation.state
                                                            ] || {}
                                                        ).map(([key, config]) => ({
                                                            label: config.label,
                                                            value: key
                                                        }))}
                                                        useNativeAndroidPickerStyle={false}
                                                        Icon={PickerIcon}
                                                        style={pickerStyles}
                                                    />
                                                </View>
                                            </View>
                                        )}
                                    </View>
                                )}
                            </View>

                            {/* INCREMENTAL MINUTE OFFSET CONFIGURATOR */}
                            <View className="mb-10">
                                <Text variant="semibold" className="text-gray-700 text-sm mb-1">Manual Prayer Offsets</Text>
                                <Text className="text-gray-500 text-xs mb-4">Adjust prayer timings manually in minutes</Text>

                                {(Object.keys(settings.offsets) as Array<keyof typeof settings.offsets>).map((prayerKey) => (
                                    <View key={prayerKey} className="flex-row justify-between items-center bg-gray-100 px-4 py-3 rounded-2xl mb-3">
                                        <Text variant="medium" className="text-black text-sm capitalize">{prayerKey}</Text>
                                        <View className="flex-row items-center">
                                            <TouchableOpacity
                                                onPress={() => actions.adjustSingleOffset(prayerKey, 'dec')}
                                                className="w-9 h-9 bg-white border border-gray-200 rounded-full items-center justify-center"
                                            >
                                                <Icon name="minus" size={16} color="#111" />
                                            </TouchableOpacity>

                                            <Text variant="bold" className="text-black text-base w-12 text-center">
                                                {settings.offsets[prayerKey] > 0 ? `+${settings.offsets[prayerKey]}` : settings.offsets[prayerKey]}
                                            </Text>

                                            <TouchableOpacity
                                                onPress={() => actions.adjustSingleOffset(prayerKey, 'inc')}
                                                className="w-9 h-9 bg-black rounded-full items-center justify-center"
                                            >
                                                <Icon name="plus" size={16} color="white" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        </ScrollView>
                    </SafeAreaView>
                </Animated.View>
            </Modal>
        </>


    );
};

export default PrayerScreen;
