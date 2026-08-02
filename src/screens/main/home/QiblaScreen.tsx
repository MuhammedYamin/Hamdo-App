import {
    View,
    Dimensions,
    Animated,
    Modal,
    Easing,
    Image,
    TouchableOpacity,
    Alert,
    Linking,
    Platform,
    ImageBackground,
    Button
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
import Text from '../../../components/TextWrapper';
import { SafeAreaView } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function QiblaScreen() {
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
    const [locationInfo, setLocationInfo] = useState<string>("Location permission required...");
    const [accuracy, setAccuracy] = useState<number | null>(null);
    const isLowAccuracy = accuracy !== null && accuracy > 50;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const [bgImage, setBgImage] = useState(require("../../../../assets/images/ziker_bg.webp"));
    const lastHeading = useRef(0);
    const IS_ALIGNED_STATE = useRef(false);
    const isAlignedUI = heading === 1;
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [permissionBlocked, setPermissionBlocked] = useState(false);
    const [showPermissionModal, setShowPermissionModal] = useState(false);

    useEffect(() => {
        initLocation();
    }, []);

    const initLocation = async () => {
        setLoading(true);

        const granted = await requestLocationPermission();

        if (!granted) {
            setPermissionDenied(true);
            setShowPermissionModal(true);
            setLoading(false);
            return;
        }

        setPermissionDenied(false);
        setShowPermissionModal(false);

        Geolocation.getCurrentPosition(
            (pos) => {
                const { latitude, longitude, accuracy } = pos.coords;

                setAccuracy(accuracy);

                const direction = getQiblaDirection(latitude, longitude);
                setQibla(direction);

                setLocationInfo(`Lat ${latitude.toFixed(2)}, Lon ${longitude.toFixed(2)}`);

                setLoading(false);
            },
            () => {
                setPermissionDenied(true);
                setShowPermissionModal(true);
                setLoading(false);
            }
        );
    };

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
        const shouldShow = isLowAccuracy && !showCalibration;
        Animated.timing(fadeAnim, {
            toValue: shouldShow ? 1 : 0,
            duration: 300,
            useNativeDriver: true
        }).start();
    }, [isLowAccuracy, showCalibration]);

    const requestLocationPermission = async (): Promise<boolean> => {
        try {
            const permission = Platform.OS === "android" ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
            const result = await request(permission);
            if (result === RESULTS.GRANTED) return true;
            return false;
        } catch (err) { return false; }
    };

    const handleDoneCalibration = () => {
        setShowCalibration(false);
        setLoading(true);

        Geolocation.getCurrentPosition(
            (pos) => {
                setAccuracy(pos.coords.accuracy);
                const direction = getQiblaDirection(pos.coords.latitude, pos.coords.longitude);
                setQibla(direction);
                setLoading(false);

                ReactNativeHapticFeedback.trigger("notificationSuccess");
            },
            (err) => setLoading(false),
            { enableHighAccuracy: true, timeout: 5000 }
        );
    };

    return (
        <View className="flex-1 bg-[#121212]">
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

            {/* Header */}
            <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>

                <View className="flex-row justify-between items-center px-6  mb-9 mt-8">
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



                    <ImageBackground
                        source={bgImage}
                        resizeMode="cover"
                        className="flex-1 w-full px-6 pt-8"
                        imageStyle={{ opacity: 1 }}
                    >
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
                                        speed={1.2}
                                    />
                                    <Text className="mt-2 text-gray-400 font-bold tracking-[5px] text-[10px] uppercase">
                                        Finding Qibla...
                                    </Text>
                                </View>
                            ) : (
                                <View className="items-center w-full">
                                    <View className="px-5 py-2 top-[-30] bg-gray-50 border border-gray-100 rounded-full mb-10 shadow-sm">
                                        <Text className="text-gray-400 text-[10px] font-bold tracking-widest uppercase text-center">
                                            {locationInfo}{' '}
                                            {permissionDenied && (
                                                <Text
                                                    onPress={initLocation}
                                                    className="text-blue-500 underline ml-1"
                                                >
                                                    Try again
                                                </Text>
                                            )}
                                        </Text>
                                    </View>
                                    <View className="w-[300px] h-[300px] items-center justify-center">

                                        {/* FIXED LUBBER LINE  */}
                                        <View className="absolute z-50 top-[-40] items-center">
                                            <View className="w-1.5 h-10 bg-[#1B5E20] rounded-full shadow-lg shadow-green-900" />
                                            <View className="w-3 h-3 bg-[#1B5E20] rounded-full mt-[-6] border-2 border-white" />
                                        </View>

                                        <Animated.View
                                            renderToHardwareTextureAndroid={true}
                                            shouldRasterizeIOS={true}
                                            style={{
                                                transform: [{ rotate: rotateDial }],
                                                width: 380,
                                                height: 380,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {/* THE COMPASS IMAGE  */}
                                            <Image
                                                source={require('../../../../assets/images/compass.webp')}
                                                style={{ width: 280, height: 280, opacity: 0.95 }}
                                                resizeMode="contain"
                                            />

                                            {/* QIBLA MARKER (The Kaaba) */}
                                            <View style={{
                                                position: 'absolute',
                                                transform: [{ rotate: `${qibla}deg` }],
                                                height: 350,
                                                width: 60,
                                                alignItems: 'center',
                                                justifyContent: 'flex-start',
                                                zIndex: 10,
                                            }}>
                                                {/* THE KAABA BADGE */}
                                                <View
                                                    className="bg-white rounded-full items-center justify-center shadow-xl"
                                                    style={{
                                                        width: 46,
                                                        height: 46,
                                                        borderWidth: 1,
                                                        borderColor: '#f0f0f0',
                                                        elevation: 6,
                                                    }}
                                                >
                                                    <Image
                                                        source={require('../../../../assets/images/kaba.webp')}
                                                        style={{ width: 24, height: 24 }}
                                                        resizeMode="contain"
                                                    />
                                                </View>

                                                {/* THE BEAM */}
                                                <LinearGradient
                                                    colors={['#1B5E20', 'rgba(27, 94, 32, 0.1)', 'transparent']}
                                                    style={{
                                                        width: 3,
                                                        height: 140,
                                                        marginTop: 0,
                                                        borderRadius: 2,
                                                    }}
                                                />
                                            </View>
                                        </Animated.View>
                                    </View>

                                    <View className="mt-12 items-center">
                                        <View className="flex-row items-start">
                                            <Text className="text-6xl font-light text-gray-900 tracking-tighter">
                                                {Math.round(qibla)}
                                            </Text>

                                            <Text className="text-2xl font-medium text-[#1B5E20] ml-1 mt-2">
                                                °
                                            </Text>
                                        </View>
                                        <Text className="text-gray-400 font-bold tracking-[4px] uppercase text-[10px] mt-2">
                                            Qibla Direction
                                        </Text>

                                        <View className="mt-6 flex-row items-center bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100 shadow-sm">
                                            <Icon
                                                name={accuracy && accuracy < 20 ? "transmission-tower" : "transmission-tower"}
                                                size={13}
                                                color={accuracy && accuracy < 20 ? "#16A34A" : "#CA8A04"}
                                            />

                                            <Text className="text-[10px] font-bold text-gray-500 ml-2 uppercase tracking-[2px]">
                                                {accuracy ? `Signal: ${Math.round(accuracy)}m` : "Locating..."}
                                            </Text>

                                            <View
                                                className={`ml-3 w-1.5 h-1.5 rounded-full ${accuracy && accuracy < 20 ? 'bg-green-500' : 'bg-yellow-500'
                                                    }`}
                                                style={{ elevation: 2 }}
                                            />
                                        </View>
                                    </View>
                                </View>
                            )}
                        </View>

                    </ImageBackground>


                    <Modal visible={showCalibration} transparent animationType="fade" statusBarTranslucent>
                        <View className="flex-1 bg-black/40 items-center justify-center px-8">
                            {/* Main Card */}
                            <View className="w-full bg-white rounded-[40px] p-8 items-center shadow-2xl">

                                <View className="w-full flex-row justify-end absolute top-6 right-6 z-10">
                                    <TouchableOpacity
                                        onPress={() => setShowCalibration(false)}
                                        className="p-2 bg-gray-50 rounded-full"
                                    >
                                        <Icon name="close" size={20} color="#9CA3AF" />
                                    </TouchableOpacity>
                                </View>

                                <View className="mt-4 mb-8 items-center justify-center">
                                    <View className="w-24 h-24 bg-green-50 rounded-full items-center justify-center">
                                        <Animated.View style={{
                                            transform: [
                                                {
                                                    rotate: calibrationAnim.interpolate({
                                                        inputRange: [0, 1],
                                                        outputRange: ['0deg', '360deg']
                                                    })
                                                },
                                                { scale: 1.1 }
                                            ]
                                        }}>
                                            <Icon name="compass-rose" size={48} color="#1B5E20" />
                                        </Animated.View>
                                    </View>

                                    <View className="absolute -bottom-2">
                                        <View className="bg-white px-4 py-1 rounded-full border border-green-100 shadow-sm">
                                            <Icon name="all-inclusive" size={24} color="#1B5E20" />
                                        </View>
                                    </View>
                                </View>

                                <Text className="text-xl font-bold text-gray-900 tracking-tight text-center">
                                    Improve Accuracy
                                </Text>

                                <View className="mt-4 space-y-3">
                                    <Text className="text-gray-500 text-center text-sm leading-6 px-4">
                                        To ensure the most precise Qibla direction, please move your phone in a
                                        <Text className="text-[#1B5E20] font-bold"> Figure 8 </Text>
                                        motion.
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={handleDoneCalibration}
                                    className="mt-10 w-full bg-[#1B5E20] py-4 rounded-2xl items-center shadow-lg"
                                >
                                    <Text className="text-white font-bold tracking-widest text-xs uppercase">
                                        Done Calibration
                                    </Text>
                                </TouchableOpacity>

                                <View className="mt-6 flex-row items-center">
                                    <Icon name="information-outline" size={14} color="#9CA3AF" />
                                    <Text className="text-[10px] text-gray-400 font-medium ml-1 uppercase tracking-widest">
                                        Avoid magnetic covers or devices
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </Modal>
                    <Modal visible={showPermissionModal} transparent animationType="fade" statusBarTranslucent>
                        <View className="flex-1 bg-black/50 items-center justify-center px-8">
                            <View className="w-full bg-white rounded-[40px] p-8 items-center shadow-2xl">

                                <View className="w-24 h-24 bg-green-50 rounded-full items-center justify-center mb-6">
                                    <Animated.View style={{
                                        transform: [{ scale: 1.1 }]
                                    }}>
                                        <Icon name="crosshairs-gps" size={48} color="#1B5E20" />
                                    </Animated.View>
                                </View>

                                <Text className="text-xl font-bold text-gray-900 tracking-tight text-center">
                                    Precise Qibla Requires
                                    {"\n"}Location Access
                                </Text>

                                <Text className="mt-4 text-gray-500 text-center text-sm leading-6 px-4">
                                    To calculate the exact angle from your current position to Makkah, we need your precise location.
                                </Text>

                                {!permissionBlocked ? (
                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        onPress={initLocation}
                                        className="mt-10 w-full bg-[#1B5E20] py-4 rounded-2xl flex-row items-center justify-center shadow-lg shadow-green-900"
                                    >
                                        <Icon name="map-marker-check" size={18} color="white" />
                                        <Text className="text-white font-bold tracking-widest text-xs uppercase ml-2">
                                            Allow Location
                                        </Text>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        onPress={() => Linking.openSettings()}
                                        className="mt-10 w-full bg-gray-900 py-4 rounded-2xl flex-row items-center justify-center shadow-lg"
                                    >
                                        <Icon name="cog-outline" size={18} color="white" />
                                        <Text className="text-white font-bold tracking-widest text-xs uppercase ml-2">
                                            Open Settings
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                <TouchableOpacity
                                    onPress={() => setShowPermissionModal(false)}
                                    className="mt-6 p-2"
                                >
                                    <Text className="text-gray-400 font-medium text-xs tracking-wide uppercase">
                                        Continue without Qibla
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {!loading && isLowAccuracy && !showCalibration && (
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
                                <TouchableOpacity
                                    onPress={() => setShowCalibration(true)}
                                    className="bg-[#1B5E20] px-3 py-1.5 rounded-full"
                                >
                                    <Text className="text-white text-xs font-semibold">Calibrate</Text>
                                </TouchableOpacity>
                            </View>
                        </Animated.View>
                    )}
                </View>
            </SafeAreaView>
        </View>
    );
}
