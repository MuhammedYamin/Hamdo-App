import {
    View,
    Text,
    Dimensions,
    Animated,
    Modal,
    Easing,
    Image,
    TouchableOpacity,
    Alert,
    Linking,
    Platform
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useRef, useState, useEffect } from "react";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import { request, PERMISSIONS, RESULTS } from "react-native-permissions";
import CompassHeading from 'react-native-compass-heading';
import Geolocation from 'react-native-geolocation-service';
import { getQiblaDirection } from "../../../utils/qibla";
import LottieView from 'lottie-react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function QiblaScreen() {
    // --- FIX 1: Safe Navigation Guard ---
    let navigation;
    try {
        navigation = useNavigation();
    } catch (e) {
        navigation = null;
    }

    const [heading, setHeading] = useState(0);
    const [qibla, setQibla] = useState(0);
    const [showCalibration, setShowCalibration] = useState(false);
    const calibrationAnim = useRef(new Animated.Value(0)).current;
    const [loading, setLoading] = useState(true);
    const [locationInfo, setLocationInfo] = useState<string>("Getting location...");
    const [accuracy, setAccuracy] = useState<number | null>(null);
    const isLowAccuracy = accuracy !== null && accuracy > 50;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const lastHeading = useRef(0);
    const IS_ALIGNED_STATE = useRef(false);
    const isAlignedUI = heading === 1;
    const rotateAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const initLocation = async () => {
            setLoading(true);
            const granted = await requestLocationPermission();
            if (!granted) {
                setLocationInfo("Location permission denied");
                setLoading(false);
                return;
            }

            Geolocation.getCurrentPosition(
                (pos) => {
                    const { latitude, longitude, accuracy } = pos.coords;
                    setAccuracy(accuracy);
                    const direction = getQiblaDirection(latitude, longitude);
                    setQibla(direction);
                    setLocationInfo(`Lat ${latitude.toFixed(2)}, Lon ${longitude.toFixed(2)}`);
                    setLoading(false);
                },
                (err) => {
                    const direction = getQiblaDirection(12.9716, 77.5946);
                    setQibla(direction);
                    setLocationInfo("Using approximate location");
                    setLoading(false);
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
            );
        };
        initLocation();
    }, []);

    useEffect(() => {
        CompassHeading.start(0.1, ({ heading: rawHeading }: { heading: number }) => {
            let nextHeading = rawHeading;
            if (nextHeading - lastHeading.current > 180) lastHeading.current += 360;
            if (nextHeading - lastHeading.current < -180) lastHeading.current -= 360;

            const diff = Math.abs(nextHeading - lastHeading.current);
            const filter = diff > 3 ? 0.8 : 0.1;

            const smoothed = lastHeading.current + (nextHeading - lastHeading.current) * filter;
            lastHeading.current = smoothed;
            rotateAnim.setValue(smoothed);

            const qiblaDiff = Math.abs(rawHeading - qibla);
            const isTargeted = qiblaDiff < 5 || qiblaDiff > 355;

            if (isTargeted !== IS_ALIGNED_STATE.current) {
                IS_ALIGNED_STATE.current = isTargeted;
                setHeading(isTargeted ? 1 : 0);
                if (isTargeted) {
                    ReactNativeHapticFeedback.trigger("impactLight");
                }
            }
        });

        return () => CompassHeading.stop();
    }, [qibla]);

    const rotateDial = rotateAnim.interpolate({
        inputRange: [-3600, 3600],
        outputRange: ['3600deg', '-3600deg'],
    });

    useEffect(() => {
        if (showCalibration) {
            Animated.loop(Animated.timing(calibrationAnim, { toValue: 1, duration: 2000, useNativeDriver: true })).start();
        } else {
            calibrationAnim.setValue(0);
        }
    }, [showCalibration]);

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: isLowAccuracy ? 1 : 0, duration: 300, useNativeDriver: true }).start();
    }, [isLowAccuracy]);

    const requestLocationPermission = async (): Promise<boolean> => {
        try {
            const permission = Platform.OS === "android" ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
            const result = await request(permission);
            if (result === RESULTS.GRANTED) return true;
            return false;
        } catch (err) { return false; }
    };

    return (
        <View className="flex-1 bg-[#121212]">
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.6 }}
            />

            {/* Header */}
            <View className="flex-row justify-between items-center px-6 pt-3 pb-5 mt-10">
                <TouchableOpacity
                    onPress={() => navigation?.canGoBack() && navigation.goBack()}
                    className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                >
                    <Icon name="arrow-left" size={20} color="white" />
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => setShowCalibration(true)}
                    className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                >
                    <Icon name="compass-outline" size={20} color="white" />
                </TouchableOpacity>
            </View>

            {/* White Container */}
            <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden">
                {!loading && isAlignedUI && (
                    <View className="absolute top-6 left-6 right-6 z-10">
                        <View className="bg-green-50 border border-green-200 rounded-2xl px-4 py-3 flex-row items-center shadow-sm">
                            <View className="w-8 h-8 rounded-full bg-green-100 items-center justify-center mr-3">
                                <Icon name="check" size={16} color="#16A34A" />
                            </View>
                            <View>
                                <Text className="text-green-700 font-semibold text-sm">Perfectly Aligned</Text>
                                <Text className="text-green-600 text-xs">You are facing Qibla</Text>
                            </View>
                        </View>
                    </View>
                )}

                <View className="flex-1 items-center justify-center px-6">
                    {loading ? (
                        <View className="items-center justify-center">
                            <LottieView
                                source={require('../../../../assets/lottie/loading.json')}
                                autoPlay
                                loop
                                style={{ width: 160, height: 160 }}
                                resizeMode="contain"
                                speed={1.2} // Makes the animation feel snappier
                            />
                            <Text className="mt-2 text-gray-400 font-bold tracking-[5px] text-[10px] uppercase">
                                Finding Qibla...
                            </Text>
                        </View>
                    ) : (
                        <View className="items-center w-full">
                            <View className="px-5 py-2 bg-gray-50 border border-gray-100 rounded-full mb-10 shadow-sm">
                                <Text className="text-gray-400 text-[10px] font-bold tracking-widest uppercase">
                                    {locationInfo}
                                </Text>
                            </View>

                            <View className="w-80 h-80 items-center justify-center">
                                <View className="absolute w-[310px] h-[310px] rounded-full border-[0.5px] border-amber opacity-50" />
                                <View className="absolute w-[305px] h-[305px] rounded-full border border-black opacity-80" />

                                <View className="absolute top-[-10] z-50 items-center">
                                    <View className="w-1.5 h-10 bg-[#1B5E20] rounded-full shadow-lg shadow-green-900" />
                                    <View className="w-3 h-3 bg-[#1B5E20] rounded-full mt-[-6] border-2 border-white" />
                                </View>

                                <Animated.View
                                    renderToHardwareTextureAndroid={true}
                                    shouldRasterizeIOS={true}
                                    style={{
                                        transform: [{ rotate: rotateDial }],
                                        width: 280,
                                        height: 280,
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                >
                                    <Image
                                        source={require('../../../../assets/images/compass.webp')}
                                        className="w-full h-full"
                                        resizeMode="contain"
                                        style={{ opacity: 0.95 }}
                                    />

                                    {/* QIBLA MARKER: Premium Needle Assembly */}
                                    <View style={{
                                        position: 'absolute',
                                        transform: [{ rotate: `${qibla}deg` }],
                                        height: '105%',
                                        width: 44,
                                        alignItems: 'center',
                                        zIndex: 10
                                    }}>
                                        {/* The Icon Badge */}
                                        <View className="bg-white p-2 rounded-full shadow-lg border items-center justify-center">
                                            {/* Choice 1: 'mosque' - Very clear what it represents */}
                                            <Icon name="mosque" size={20} color="#1B5E20" />

                                            {/* Alternative Choice: 'star-crescent' - Very traditional */}
                                            {/* <Icon name="star-crescent" size={20} color="#1B5E20" /> */}
                                        </View>

                                        {/* The stylized connecting line with Gradient */}
                                        <LinearGradient
                                            colors={['#1B5E20', 'rgba(27, 94, 32, 0.1)', 'transparent']}
                                            style={{
                                                width: 3,
                                                height: '42%',
                                                marginTop: 4,
                                                borderRadius: 2,
                                                shadowColor: '#1B5E20',
                                                shadowOffset: { width: 0, height: 2 },
                                                shadowOpacity: 0.3,
                                                shadowRadius: 4
                                            }}
                                        />
                                    </View>
                                </Animated.View>
                            </View>

                            <View className="mt-12 items-center">
                                <View className="flex-row items-baseline">
                                    <Text className="text-6xl font-light text-gray-900 tracking-tighter">
                                        {Math.round(qibla)}
                                    </Text>
                                    <Text className="text-2xl font-light text-[#1B5E20] ml-1">°</Text>
                                </View>
                                <Text className="text-gray-400 font-bold tracking-[4px] uppercase text-[10px] mt-2">
                                    Qibla Direction
                                </Text>

                                <View className="mt-6 flex-row items-center bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100">
                                    <Icon name="satellite-variant" size={14} color={accuracy && accuracy < 20 ? "#16A34A" : "#CA8A04"} />
                                    <Text className="text-[10px] font-bold text-gray-500 ml-2 uppercase tracking-widest">
                                        Accuracy: {accuracy ? `${Math.round(accuracy)}m` : "Checking..."}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}
                </View>

                {/* Calibration Modal */}
                <Modal visible={showCalibration} transparent animationType="fade">
                    <View className="flex-1 bg-black/60 items-center justify-center px-6">
                        <View className="w-full bg-white rounded-3xl p-6 items-center">
                            <View className="w-full flex-row justify-between items-center mb-4">
                                <Text className="text-lg font-semibold text-gray-800">Calibrate Compass</Text>
                                <TouchableOpacity onPress={() => setShowCalibration(false)}><Icon name="close" size={22} color="#666" /></TouchableOpacity>
                            </View>
                            <Text className="text-gray-600 text-center text-sm leading-5">Move your phone in a smooth figure 8 motion.</Text>
                            <TouchableOpacity onPress={() => setShowCalibration(false)} className="mt-6 w-full bg-[#1B5E20] py-3 rounded-full items-center">
                                <Text className="text-white font-semibold">Done Calibration</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>

                {!loading && isLowAccuracy && (
                    <Animated.View style={{ opacity: fadeAnim }} className="absolute bottom-6 left-6 right-6">
                        <View className="bg-yellow-50 border border-yellow-200 rounded-2xl px-4 py-3 flex-row items-center justify-between shadow-md">
                            <View className="flex-row items-center flex-1 pr-3">
                                <View className="w-8 h-8 rounded-full bg-yellow-100 items-center justify-center mr-3">
                                    <Icon name="alert" size={16} color="#CA8A04" />
                                </View>
                                <View className="flex-1">
                                    <Text className="text-yellow-700 font-semibold text-sm">Low Accuracy</Text>
                                    <Text className="text-yellow-600 text-xs">Please calibrate</Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={() => setShowCalibration(true)} className="bg-[#1B5E20] px-3 py-1.5 rounded-full">
                                <Text className="text-white text-xs font-semibold">Calibrate</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                )}                     
            </View>
        </View>
    );
}