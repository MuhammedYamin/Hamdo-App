import {
  View,
  Dimensions,
  Animated,
  Modal,
  Image,
  TouchableOpacity,
  Linking,
  Platform,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useRef, useState, useEffect, useCallback } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import { request, PERMISSIONS, RESULTS } from "react-native-permissions";
import CompassHeading from "react-native-compass-heading";
import Geolocation from "react-native-geolocation-service";
import { getQiblaDirection } from "../../../utils/qibla";
import LottieView from "lottie-react-native";
import Text from "../../../components/TextWrapper";
import { SafeAreaView } from "react-native-safe-area-context";


const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function QiblaScreen() {
  const navigation = useNavigation<any>();

  const [heading, setHeading] = useState(0);
  const [qibla, setQibla] = useState(0);
  const [showCalibration, setShowCalibration] = useState(false);
  const calibrationAnim = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState(true);
  const [locationInfo, setLocationInfo] = useState<string>(
    "Location permission required..."
  );
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const isLowAccuracy = accuracy !== null && accuracy > 50;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [bgImage] = useState(
    require("../../../../assets/images/ziker_bg.webp")
  );

  const lastHeading = useRef(0);
  const IS_ALIGNED_STATE = useRef(false);
  const qiblaRef = useRef(0);
  const isAlignedUI = heading === 1;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const [permissionDenied, setPermissionDenied] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  // ── Lifecycle guards ────────────────────────────────────────
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // stop compass safely
      try {
        CompassHeading.stop();
      } catch {}
    };
  }, []);

  useEffect(() => {
    qiblaRef.current = qibla;
  }, [qibla]);

  useEffect(() => {
    initLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerHaptic = useCallback(() => {
    try {
      ReactNativeHapticFeedback.trigger("impactLight", {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    } catch {}
  }, []);

  // ── Safe wrappers ────────────────────────────────────────────

  const safeSetState = <T,>(setter: (v: T) => void, v: T) => {
    if (isMountedRef.current) setter(v);
  };

  /**
   * Geolocation fetch with a JS-level hard timeout so we NEVER hang.
   */
  const fetchPosition = (options: any): Promise<any> =>
    new Promise((resolve, reject) => {
      let settled = false;
      const hardMs = (options?.timeout || 15000) + 4000;
      const hardTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject({ code: 3, message: "Hard JS timeout" });
        }
      }, hardMs);

      try {
        Geolocation.getCurrentPosition(
          (pos) => {
            if (settled) return;
            settled = true;
            clearTimeout(hardTimer);
            resolve(pos);
          },
          (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(hardTimer);
            reject(err);
          },
          options
        );
      } catch (e) {
        if (!settled) {
          settled = true;
          clearTimeout(hardTimer);
          reject(e);
        }
      }
    });


  const getBestLocation = async (): Promise<any> => {
    // Attempt 1 — Fused
    try {
      const pos = await fetchPosition({
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60000,
        showLocationDialog: true,
        distanceFilter: 0,
      });
      console.log("📍 Fused OK:", pos?.coords, "provider:", pos?.provider);
      return pos;
    } catch (e1: any) {
      console.log("📍 Fused failed:", e1?.code, e1?.message);
    }

    // Attempt 2 — Raw GPS only
    try {
      const pos = await fetchPosition({
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
        forceLocationManager: true,
        forceRequestLocation: true,
        showLocationDialog: true,
        distanceFilter: 0,
      });
      console.log("📍 GPS-only OK:", pos?.coords, "provider:", pos?.provider);
      return pos;
    } catch (e2: any) {
      console.log("📍 GPS-only failed:", e2?.code, e2?.message);
      throw e2;
    }
  };

  const requestLocationPermission = async (): Promise<boolean> => {
    try {
      const permission =
        Platform.OS === "android"
          ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
          : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;

      const result = await request(permission);

      if (result === RESULTS.GRANTED) {
        safeSetState(setPermissionBlocked, false);
        safeSetState(setPermissionDenied, false);
        return true;
      }

      safeSetState(setPermissionBlocked, result === RESULTS.BLOCKED);
      safeSetState(setPermissionDenied, true);
      return false;
    } catch (err) {
      console.log("📍 permission request threw:", err);
      return false;
    }
  };

  const initLocation = async () => {
    safeSetState(setLoading, true);

    try {
      // 1. App permission
      const granted = await requestLocationPermission();
      if (!isMountedRef.current) return;
      if (!granted) {
        safeSetState(setShowPermissionModal, true);
        safeSetState(setLoading, false);
        return;
      }
      safeSetState(setShowPermissionModal, false);

      // 2. Fetch — the OS-level "Turn on location?" dialog fires
      //    automatically because showLocationDialog: true is set below.
      const pos = await getBestLocation();
      if (!isMountedRef.current) return;

      const lat = pos?.coords?.latitude;
      const lon = pos?.coords?.longitude;
      const acc = pos?.coords?.accuracy;

      if (
        typeof lat !== "number" ||
        typeof lon !== "number" ||
        Number.isNaN(lat) ||
        Number.isNaN(lon)
      ) {
        throw new Error("Invalid coordinates");
      }

      safeSetState(setAccuracy, acc ?? null);
      safeSetState(setQibla, getQiblaDirection(lat, lon));
      safeSetState(
        setLocationInfo,
        `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`
      );
      safeSetState(setPermissionDenied, false);
    } catch (err) {
      console.log("📍 initLocation failed:", err);
      if (!isMountedRef.current) return;
      safeSetState(setPermissionDenied, true);
      safeSetState(setShowPermissionModal, true);
    } finally {
      if (isMountedRef.current) safeSetState(setLoading, false);
    }
  };

  // ── Compass ────────────────────────────────────────────────
  useEffect(() => {
    let started = false;
    try {
      CompassHeading.start(
        0.1,
        ({ heading: rawHeading }: { heading: number }) => {
          if (!isMountedRef.current) return;
          let nextHeading = rawHeading;
          if (nextHeading - lastHeading.current > 180)
            lastHeading.current += 360;
          if (nextHeading - lastHeading.current < -180)
            lastHeading.current -= 360;

          const diff = Math.abs(nextHeading - lastHeading.current);
          const filter = diff > 3 ? 0.8 : 0.1;

          const smoothed =
            lastHeading.current +
            (nextHeading - lastHeading.current) * filter;
          lastHeading.current = smoothed;
          rotateAnim.setValue(smoothed);

          const qiblaDiff = Math.abs(rawHeading - qiblaRef.current);
          const isTargeted = qiblaDiff < 5 || qiblaDiff > 355;

          if (isTargeted !== IS_ALIGNED_STATE.current) {
            IS_ALIGNED_STATE.current = isTargeted;
            safeSetState(setHeading, isTargeted ? 1 : 0);
            if (isTargeted) {
              try {
                ReactNativeHapticFeedback.trigger("impactLight");
              } catch {}
            }
          }
        }
      );
      started = true;
    } catch (e) {
      console.log("📍 CompassHeading start failed:", e);
    }

    return () => {
      if (started) {
        try {
          CompassHeading.stop();
        } catch {}
      }
    };
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rotateDial = rotateAnim.interpolate({
    inputRange: [-3600, 3600],
    outputRange: ["3600deg", "-3600deg"],
  });

  useEffect(() => {
    if (showCalibration) {
      Animated.loop(
        Animated.timing(calibrationAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      calibrationAnim.setValue(0);
    }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCalibration]);

  useEffect(() => {
    const shouldShow = isLowAccuracy && !showCalibration;
    Animated.timing(fadeAnim, {
      toValue: shouldShow ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLowAccuracy, showCalibration]);

  const handleDoneCalibration = async () => {
    setShowCalibration(false);
    safeSetState(setLoading, true);

    try {
      const pos = await getBestLocation();
      if (!isMountedRef.current) return;

      const lat = pos?.coords?.latitude;
      const lon = pos?.coords?.longitude;
      if (
        typeof lat !== "number" ||
        typeof lon !== "number" ||
        Number.isNaN(lat) ||
        Number.isNaN(lon)
      ) {
        throw new Error("Invalid coordinates");
      }

      safeSetState(setAccuracy, pos.coords.accuracy ?? null);
      safeSetState(setQibla, getQiblaDirection(lat, lon));
      try {
        ReactNativeHapticFeedback.trigger("notificationSuccess");
      } catch {}
    } catch (err) {
      console.log("📍 calibration refresh failed:", err);
    } finally {
      if (isMountedRef.current) safeSetState(setLoading, false);
    }
  };
  // ── UI ─────────────────────────────────────────────────────
  return (
    <View className="flex-1 bg-[#121212]">
      <LinearGradient
        colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]}
        locations={[0, 0.2, 0.42, 0.66]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.1, y: 1 }}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: SCREEN_HEIGHT * 0.4,
        }}
      />

      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        {/* Header */}
        <View className="flex-row justify-between items-center px-6 mb-9 mt-8">
          <TouchableOpacity
            onPress={() => {
              triggerHaptic();
              requestAnimationFrame(() => {
                navigation?.goBack();
              });
            }}
            activeOpacity={0.55}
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
            <Icon name="arrow-left" size={22} color="#000000" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowCalibration(true)}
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
            <Icon name="compass-rose" size={24} color="#000000" />
          </TouchableOpacity>
        </View>

        {/* Content Container */}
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
                    <Text className="text-green-700 font-semibold text-sm">
                      Perfectly Aligned
                    </Text>
                    <Text className="text-green-600 text-xs">
                      You are facing Qibla
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <View className="flex-1 items-center justify-center px-6">
              {loading ? (
                <View className="items-center justify-center">
                  <LottieView
                    source={require("../../../../assets/lottie/loading.json")}
                    autoPlay
                    loop
                    style={{ width: 160, height: 160 }}
                    resizeMode="contain"
                    speed={1.2}
                  />
                  <Text className="mt-2 text-gray-400 font-bold tracking-[5px] text-[10px] uppercase">
                    Finding Qibla...
                  </Text>
                  <Text className="mt-4 text-[11px] text-gray-400 text-center px-8 leading-relaxed">
                    Tip: Works best with WiFi on or near a window.
                  </Text>
                </View>
              ) : (
                <View className="items-center w-full">
                  <View className="px-5 py-2 top-[-30] bg-gray-50 border border-gray-100 rounded-full mb-10 shadow-sm">
                    <Text className="text-gray-400 text-[10px] font-bold tracking-widest uppercase text-center">
                      {locationInfo}{" "}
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
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Image
                        source={require("../../../../assets/images/compass.webp")}
                        style={{ width: 280, height: 280, opacity: 0.95 }}
                        resizeMode="contain"
                      />

                      <View
                        style={{
                          position: "absolute",
                          transform: [{ rotate: `${qibla}deg` }],
                          height: 350,
                          width: 60,
                          alignItems: "center",
                          justifyContent: "flex-start",
                          zIndex: 10,
                        }}
                      >
                        <View
                          className="bg-white rounded-full items-center justify-center shadow-xl"
                          style={{
                            width: 46,
                            height: 46,
                            borderWidth: 1,
                            borderColor: "#f0f0f0",
                            elevation: 6,
                          }}
                        >
                          <Image
                            source={require("../../../../assets/images/kaba.webp")}
                            style={{ width: 24, height: 24 }}
                            resizeMode="contain"
                          />
                        </View>

                        <LinearGradient
                          colors={[
                            "#1B5E20",
                            "rgba(27, 94, 32, 0.1)",
                            "transparent",
                          ]}
                          style={{
                            width: 3,
                            height: 140,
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
                        name="transmission-tower"
                        size={13}
                        color={
                          accuracy && accuracy < 20 ? "#16A34A" : "#CA8A04"
                        }
                      />
                      <Text className="text-[10px] font-bold text-gray-500 ml-2 uppercase tracking-[2px]">
                        {accuracy
                          ? `Signal: ${Math.round(accuracy)}m`
                          : "Locating..."}
                      </Text>
                      <View
                        className={`ml-3 w-1.5 h-1.5 rounded-full ${
                          accuracy && accuracy < 20
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                        style={{ elevation: 2 }}
                      />
                    </View>
                  </View>
                </View>
              )}
            </View>
          </ImageBackground>

          {/* Calibration Modal */}
          <Modal
            visible={showCalibration}
            transparent
            animationType="fade"
            statusBarTranslucent
          >
            <View className="flex-1 bg-black/40 items-center justify-center px-8">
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
                    <Animated.View
                      style={{
                        transform: [
                          {
                            rotate: calibrationAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ["0deg", "360deg"],
                            }),
                          },
                          { scale: 1.1 },
                        ],
                      }}
                    >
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

                <Text className="mt-4 text-gray-500 text-center text-sm leading-6 px-4">
                  To ensure the most precise Qibla direction, please move your
                  phone in a{" "}
                  <Text className="text-[#1B5E20] font-bold">Figure 8</Text>{" "}
                  motion.
                </Text>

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

          {/* Location Permission Modal */}
          <Modal
            visible={showPermissionModal}
            transparent
            animationType="fade"
            statusBarTranslucent
          >
            <View className="flex-1 bg-black/50 items-center justify-center px-8">
              <View className="w-full bg-white rounded-[40px] p-8 items-center shadow-2xl">
                <View className="w-24 h-24 bg-green-50 rounded-full items-center justify-center mb-6">
                  <Icon name="crosshairs-gps" size={48} color="#1B5E20" />
                </View>

                <Text className="text-xl font-bold text-gray-900 tracking-tight text-center">
                  Precise Qibla Requires{"\n"}Location Access
                </Text>

                <Text className="mt-4 text-gray-500 text-center text-sm leading-6 px-4">
                  To calculate the exact angle from your position to Qibla, allow
                  location access. For best accuracy, keep WiFi on — your phone
                  will use it together with GPS.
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

          {/* Low Accuracy Warning Banner */}
          {!loading && isLowAccuracy && !showCalibration && (
            <Animated.View
              style={{ opacity: fadeAnim }}
              className="absolute bottom-6 left-6 right-6"
            >
              <View className="bg-yellow-50 border border-yellow-200 rounded-2xl px-4 py-3 flex-row items-center justify-between shadow-md">
                <View className="flex-row items-center flex-1 pr-3">
                  <View className="w-8 h-8 rounded-full bg-yellow-100 items-center justify-center mr-3">
                    <Icon name="alert" size={16} color="#CA8A04" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-yellow-700 font-semibold text-sm">
                      Low Accuracy
                    </Text>
                    <Text className="text-yellow-600 text-xs">
                      Please calibrate
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setShowCalibration(true)}
                  className="bg-yellow-500 px-3 py-1.5 rounded-xl"
                >
                  <Text className="text-white font-bold text-xs uppercase">
                    Calibrate
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
