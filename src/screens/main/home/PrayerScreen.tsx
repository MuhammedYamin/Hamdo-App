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
  ActivityIndicator,
  TouchableWithoutFeedback
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import Svg, { Path, Defs, Stop, LinearGradient as SvgLinearGradient, G } from "react-native-svg";
import ViewShot from "react-native-view-shot";
import Share from 'react-native-share';
import Text from '../../../components/TextWrapper';
import { SafeAreaView } from 'react-native-safe-area-context';


import { usePrayer } from '../../../context/PrayerContext';
import { JuristicMethod, CalculationMethod } from '../../../utils/storage';
import { WORLD_TIMEZONES } from '../../../utils/timezones';
import { REGIONAL_LOCATION_DATA } from '../../../utils/regionalData';
import { MonthlyTimetableModal } from '../../../components/MonthlyPrayerTimeModal';
import { getPrayerCoordinates } from '../../../utils/storage';
import { playAzan } from '../../../services/azanPlayer'; // adjust path
import { PrayerNotificationSettingsPanel } from '../../../components/PrayerNotificationSettings';

const CustomDropdown = ({
  value,
  options,
  onSelect,
  placeholder,
}: {
  value: any;
  options: Array<{ label: string; value: any }>;
  onSelect: (val: any) => void;
  placeholder: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownTop, setDropdownTop] = useState(0);
  const [dropdownLeft, setDropdownLeft] = useState(0);
  const [dropdownWidth, setDropdownWidth] = useState(0);
  const buttonRef = useRef<View>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  const toggleDropdown = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      // Calculate exact screen coordinates of the button
      buttonRef.current?.measureInWindow((x, y, width) => {
        setDropdownLeft(x);
        setDropdownTop(y);
        setDropdownWidth(width);
        setIsOpen(true);
      });
    }
  };

  return (
    <View ref={buttonRef} collapsable={false}>
      {/* TRIGGER BUTTON */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={toggleDropdown}
        className="bg-gray-100 rounded-2xl px-4 py-3.5 flex-row justify-between items-center"
      >
        <Text className={`text-sm ${value ? 'text-black font-medium' : 'text-gray-400'}`}>
          {selectedLabel}
        </Text>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#666" />
      </TouchableOpacity>

      {/* DROPDOWN OVERLAY VIA MODAL */}
      <Modal
        visible={isOpen}
        transparent={true}
        animationType="none"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsOpen(false)}>
          <View className="flex-1 bg-transparent">
            <View
              style={{
                position: 'absolute',
                top: dropdownTop,
                left: dropdownLeft,
                width: dropdownWidth,
                maxHeight: 200,
                elevation: Platform.OS === 'android' ? 10 : 0,
              }}
              className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xl"
            >
              {/* Plain ScrollView works seamlessly here because it's detached from the main screen */}
              <ScrollView
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
                bounces={false}
                showsVerticalScrollIndicator={false}
              >
                {options.map((item, index) => {
                  const isSelected = item.value === value;
                  return (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.7}
                      onPress={() => {
                        onSelect(item.value);
                        setIsOpen(false);
                      }}
                      className={`px-4 py-3 border-b border-gray-100 last:border-b-0 flex-row justify-between items-center ${
                        isSelected ? 'bg-gray-100' : 'active:bg-gray-50'
                      }`}
                    >
                      <Text
                        className={`text-sm ${
                          isSelected ? 'text-black font-semibold' : 'text-gray-700'
                        }`}
                      >
                        {item.label}
                      </Text>
                      {isSelected && <Icon name="check" size={16} color="#000" />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const AnimatedPath = Animated.createAnimatedComponent(Path);



const PrayerScreen = () => {
  const navigation = useNavigation();
  const [isSettingsVisible, setIsSettingsVisible] = useState(false);
  const { height: SCREEN_HEIGHT } = Dimensions.get('window');
  const SCREEN_WIDTH = Dimensions.get('window').width;
  const slideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isTimetableVisible, setIsTimetableVisible] = useState(false);
  const locationInfo = getPrayerCoordinates();
  const [isPreparingShare, setIsPreparingShare] = useState(false);
  const [alarmPermissionGranted, setAlarmPermissionGranted] = useState<boolean | null>(null);
  const [showTester, setShowTester] = useState(false);
  const { prayers, secondsRemaining, totalIntervalSeconds, currentDateString, cityName, settings, actions } = usePrayer();

const tapCountRef = useRef(0);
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

  const closeModal = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setIsSettingsVisible(false);
    });
  };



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
      if (!totalIntervalSeconds || totalIntervalSeconds <= 0) return;

      // Safely clamp progress between 0 and 1
      const safeRemaining = Math.max(0, secondsRemaining || 0);
      const elapsed = totalIntervalSeconds - safeRemaining;
      const rawProgress = elapsed / totalIntervalSeconds;
      const progress = Math.max(0, Math.min(1, isNaN(rawProgress) ? 0 : rawProgress));

      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 300,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
    }, [secondsRemaining, totalIntervalSeconds]);

  useEffect(() => {
    if (!isSettingsVisible) return;
    (async () => {
      try {
        const s = await notifee.getNotificationSettings();
        setAlarmPermissionGranted(s.android?.alarm === AndroidNotificationSetting.ENABLED);
      } catch {
        setAlarmPermissionGranted(null);
      }
    })();
  }, [isSettingsVisible]);

  const handleRequestAlarmPermission = async () => {
    try {
      await notifee.openAlarmPermissionSettings();
    } catch (err) {
      console.error('Failed to open alarm settings:', err);
    }
  };




  const formatNum = (num: number) => (num < 10 ? `0${num}` : num);
  const safeSeconds = Math.max(0, secondsRemaining);
  const h = Math.floor(safeSeconds / 3600);
  const m = Math.floor((safeSeconds % 3600) / 60);
  const s = Math.floor(safeSeconds % 60);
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

  const formattedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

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
    { name: 'Sunrise', time: dynamicPrayerTimes.sunrise },
    { name: 'Dhuhr', time: dynamicPrayerTimes.dhuhr },
    { name: 'Asr', time: dynamicPrayerTimes.asr },
    { name: 'Maghrib', time: dynamicPrayerTimes.maghrib },
    { name: 'Isha', time: dynamicPrayerTimes.isha },
  ];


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


  const handleSharePress = async () => {
    if (isPreparingShare) return;
    setIsPreparingShare(true);

    // Allow the ShareCard component time to mount and layout off-screen
    setTimeout(async () => {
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
      } finally {
        setIsPreparingShare(false);
      }
    }, 150);
  };

  return (
  <View className="flex-1 bg-black">
        {/* 1. FIXED BACKGROUND GRADIENT */}
        <LinearGradient
          colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
          locations={[0, 0.2, 0.42, 0.66]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.1, y: 1 }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: SCREEN_HEIGHT * 0.4,
          }}
      />

        {/* 2. ISOLATED HEADER WITH SAFEAREA */}
        <SafeAreaView edges={['top', 'left', 'right']} style={{ zIndex: 10 }}>
          <View className="flex-row justify-between items-center px-6 py-3">
            {/* LEFT BUTTON */}
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.65)',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.55,
                shadowRadius: 15,
                elevation: 7,
              }}
            >
              <Icon name="arrow-left" size={22} color="black" />
            </TouchableOpacity>

            {/* RIGHT GROUP */}
            <View className="flex-row items-center">
              <View className="flex-row items-center mr-3">
                <View className="items-end mr-1">
                  <Text variant='semibold' className="text-black text-base ">
                    Home
                  </Text>
                  <Text variant='medium' className="text-gray-800 text-[10px]">
                    kota padukare
                  </Text>
                </View>

                <Image
                  source={require('../../../../assets/images/icons/loc.webp')}
                  className="w-8 h-8"
                resizeMode="contain"
                style={{
                  tintColor: "#000000",
                }}
                />
              </View>

              {/* SETTINGS BUTTON */}
              <TouchableOpacity
                onPress={openSettings}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.65)',
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.55,
                  shadowRadius: 15,
                  elevation: 7,
                }}
              >
                <Icon name="settings" size={22} color="black" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        {/* 3. STATIC WHITE CONTENT CARD */}
        <View className="flex-1 bg-white rounded-t-[40px] overflow-hidden mt-3">
          <ImageBackground
            source={require('../../../../assets/images/ziker_bg.webp')}
            resizeMode="cover"
            className="w-full flex-1"
            imageStyle={{ opacity: 1 }}
        >
          <View style={{ flex: 1 }}>
              {/* TOP / COUNTDOWN CONTENT */}
              <View className="w-full items-center pt-4">
                <Text className="text-gray-400 text-xs uppercase tracking-[3px]">
                  Next: {activeNextPrayer?.name || 'Prayer'}
                </Text>

                <Text className="text-4xl font-light text-[#333] mt-1">
                  {formatNum(h)} : {formatNum(m)} : {formatNum(s)}
                </Text>

                {/* ARC GRAPHIC CONTAINER */}
                <View
                  style={{
                    height: SVG_H,
                    width: SVG_W,
                    marginTop: -5,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      top: 53 - BUFFER + CENTER / 2,
                      width: SIZE - STROKE * 8,
                      height: SIZE / 2 - STROKE * 4,
                      borderTopLeftRadius: SIZE / 2,
                      borderTopRightRadius: SIZE / 2,
                      overflow: 'hidden',
                      zIndex: 0,
                    }}
                  >
                    <Image
                      source={require('../../../../assets/images/main.webp')}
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

                  <View
                    style={{
                      position: 'absolute',
                      right: BUFFER - 9,
                      top: BUFFER + CENTER - 18,
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: 'white',
                      borderWidth: 2,
                      borderColor: '#1a1a1a',
                      zIndex: 10,
                    }}
                  />

                  <Animated.View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      width: SIZE,
                      height: SIZE,
                      top: BUFFER + CENTER - SIZE / 2,
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      transform: [{ rotate: ballRotation }],
                    }}
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: 'white',
                        borderWidth: 3,
                        borderColor: '#00C853',
                        marginTop: -12 + STROKE / 2,
                        elevation: 5,
                      }}
                    />
                  </Animated.View>
                </View>

                <Text variant="semibold" className="text-gray-800 mb-3 mt-2 text-lg text-center">
                  {currentDateString}
                </Text>

                {/* DYNAMIC PRAYER LIST */}
                <View className="w-full px-8 ">
                  {prayers.map((item, index) => (
                    <View
                      key={index}
                      className={`flex-row items-center justify-between px-6 py-4 rounded-full border mb-3 ${
                        item.isNext ? 'bg-[#31A55A] border-black' : 'bg-[#EFEFEF] border-black'
                      }`}
                    >
                      <Text variant="semibold" className={`text-xl w-15 ${item.isNext ? 'text-white' : 'text-black'}`}>
                        {item.time}
                      </Text>
                      <Text variant="medium" className={`text-base ${item.isNext ? 'text-white' : 'text-gray-900'}`}>
                        {item.name}
                      </Text>
                      <Text variant="bold" className={`text-xl w-20 text-right ${item.isNext ? 'text-white' : 'text-gray-700'}`}>
                        {item.Arabic}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* FOOTER SECTION */}
              <View className="w-full flex-row justify-between items-center px-8 py-8">
                <TouchableOpacity
                  onPress={() => setIsTimetableVisible(true)}
                  className="flex-1 flex-row items-center justify-start active:opacity-80"
                >
                  <Icon name="calendar" size={20} color="black" />
                  <Text variant="semibold" className="text-black ml-1 text-base">30 Days</Text>
                </TouchableOpacity>

                <View className="flex-1 items-center justify-center">
                  <TouchableOpacity
                    onPress={() => {
                      if (!__DEV__) return;
                      tapCountRef.current += 1;
                      if (tapCountRef.current >= 5) {
                        tapCountRef.current = 0;
                        setShowTester(true);
                      }
                      setTimeout(() => { tapCountRef.current = 0; }, 1200);
                    }}
                  >
                    <Text variant="bold" className="text-black uppercase text-xs tracking-widest text-center">
                      Today
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  className={`flex-1 flex-row items-center justify-end ${
                    isPreparingShare ? 'opacity-50' : 'active:opacity-80'
                  }`}
                  onPress={handleSharePress}
                  disabled={isPreparingShare}
                >
                  {isPreparingShare ? (
                    <ActivityIndicator size="small" color="black" className="mr-1" />
                  ) : (
                    <Icon name="send" size={20} color="black" />
                  )}
                  <Text variant="semibold" className="text-black ml-1 text-base">
                    Share
                  </Text>
                </TouchableOpacity>
                </View>
          </View>
          </ImageBackground>
      </View>

      {/* 1. MONTHLY TIMETABLE MODAL (Lazy Mounted) */}
            {isTimetableVisible && (
              <MonthlyTimetableModal
                isVisible={isTimetableVisible}
                onClose={() => setIsTimetableVisible(false)}
                settings={settings}
                locationInfo={locationInfo}
                cityName={cityName}
              />
            )}

            {/* 2. SETTINGS INTERACTIVE MODAL  */}
            {isSettingsVisible && (
              <Modal
                visible={isSettingsVisible}
                animationType="none"
                transparent
                statusBarTranslucent={true} // Extends under the status bar
                onRequestClose={() => closeModal()}
              >
                <Animated.View
                  style={{
                    flex: 1,
                    transform: [{ translateX: slideAnim }],
                  }}
                  className="flex-1 bg-white"
                >
                  <SafeAreaView className="flex-1 bg-white">
                    {/* HEADER */}
                    <View className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100">
                      <View>
                        <Text variant="bold" className="text-black text-xl">Settings</Text>
                        <Text className="text-gray-500 text-xs mt-0.5">Prayer calculation preferences</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => closeModal()}
                        className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center active:bg-gray-200"
                      >
                        <Icon name="x" size={20} color="#111" />
                      </TouchableOpacity>
                    </View>

                    {/* SCROLLABLE CONTENT AREA */}
                    <ScrollView
                      className="flex-1 px-6 pt-6"
                      showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
                  removeClippedSubviews={false}
              >
              <PrayerNotificationSettingsPanel
                settings={settings.notificationSettings}
                onChange={(next) => actions.updateNotificationSettings(next)}
                CustomDropdown={CustomDropdown}
                alarmPermissionGranted={alarmPermissionGranted}
                onRequestAlarmPermission={handleRequestAlarmPermission}
                />
                <View className="h-px bg-gray-100 my-4" />
                      {/* MADHAB CHOICE PICKER */}
                      <View className="mb-6">
                        <Text variant="semibold" className="text-gray-700 text-sm mb-2">Madhab</Text>
                        <CustomDropdown
                          value={settings.madhab}
                          options={madhabOptions}
                          onSelect={(val) => actions.updateMadhab(val)}
                          placeholder="Select Madhab"
                        />
                </View>
                <View className="h-px bg-gray-100 my-4" />

                      {/* METHOD CHOICE PICKER */}
                      <View className="mb-6">
                        <Text variant="semibold" className="text-gray-700 text-sm mb-2">Calculation Method</Text>
                        <CustomDropdown
                          value={settings.method}
                          options={methodOptions}
                          onSelect={(val) => actions.updateMethod(val)}
                          placeholder="Select Calculation Method"
                        />
                </View>
                <View className="h-px bg-gray-100 my-4" />

                      {/* TIMEZONE CHOICE PICKER */}
                      <View className="mb-6">
                        <Text variant="semibold" className="text-gray-700 text-sm mb-2">Timezone Override</Text>
                        <CustomDropdown
                          value={settings.timezone}
                          options={timezoneOptions}
                          onSelect={(val) => actions.updateTimezone(val)}
                          placeholder="Select Timezone"
                        />
                </View>
                <View className="h-px bg-gray-100 my-4" />

                      {/* REGIONAL LOCAL SETTINGS MANAGER */}
                      <View className="mb-6">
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
                              <CustomDropdown
                                value={settings.regionalLocation.country}
                                options={Object.keys(REGIONAL_LOCATION_DATA).map(country => ({
                                  label: country,
                                  value: country
                                }))}
                                onSelect={(val) => actions.updateRegionalCountry(val)}
                                placeholder="Choose Country..."
                              />
                            </View>

                            {/* STATE PICKER */}
                            {settings.regionalLocation.country && REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.hasSubRegions && (
                              <View className="mb-4">
                                <Text variant="semibold" className="text-gray-700 text-xs mb-2">Select State / Province</Text>
                                <CustomDropdown
                                  value={settings.regionalLocation.state}
                                  options={Object.keys(
                                    REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.states || {}
                                  ).map(state => ({
                                    label: state,
                                    value: state
                                  }))}
                                  onSelect={(val) => actions.updateRegionalState(val)}
                                  placeholder="Choose State..."
                                />
                              </View>
                            )}

                            {/* DISTRICT PICKER */}
                            {settings.regionalLocation.country && settings.regionalLocation.state && REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.hasSubRegions && (
                              <View className="mb-2">
                                <Text variant="semibold" className="text-gray-700 text-xs mb-2">Select District / Zone</Text>
                                <CustomDropdown
                                  value={settings.regionalLocation.district}
                                  options={Object.entries(
                                    REGIONAL_LOCATION_DATA[settings.regionalLocation.country]?.states?.[settings.regionalLocation.state] || {}
                                  ).map(([key, config]) => ({
                                    label: config.label,
                                    value: key
                                  }))}
                                  onSelect={(val) => actions.updateRegionalDistrict(val)}
                                  placeholder="Choose District..."
                                />
                              </View>
                            )}
                          </View>
                        )}
                </View>
                <View className="h-px bg-gray-100 my-4" />

                      {/* INCREMENTAL MINUTE OFFSET CONFIGURATOR */}
                      <View className="mb-6">
                        <Text variant="semibold" className="text-gray-700 text-sm mb-1">Manual Prayer Offsets</Text>
                        <Text className="text-gray-500 text-xs mb-4">Adjust prayer timings manually in minutes</Text>

                        {(Object.keys(settings.offsets) as Array<keyof typeof settings.offsets>).map((prayerKey) => (
                          <View
                            key={prayerKey}
                            className="flex-row justify-between items-center py-3 border-b border-gray-100">
                            <Text variant="medium" className="text-black text-sm capitalize">{prayerKey}</Text>
                            <View className="flex-row items-center">
                              <TouchableOpacity
                                onPress={() => actions.adjustSingleOffset(prayerKey, 'dec')}
                                className="w-9 h-9 bg-white border border-gray-200 rounded-full items-center justify-center active:bg-gray-50"
                              >
                                <Icon name="minus" size={16} color="#111" />
                              </TouchableOpacity>

                              <Text variant="bold" className="text-black text-base w-12 text-center">
                                {settings.offsets[prayerKey] > 0 ? `+${settings.offsets[prayerKey]}` : settings.offsets[prayerKey]}
                              </Text>

                              <TouchableOpacity
                                onPress={() => actions.adjustSingleOffset(prayerKey, 'inc')}
                                className="w-9 h-9 bg-black rounded-full items-center justify-center active:bg-gray-800"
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
            )}

            {/* Render ONLY when user taps share */}
            {isPreparingShare && (
              <View
                style={{
                  position: 'absolute',
                  top: -3000,
                  left: -3000,
                  width: 450,
                  height: 600,
                  zIndex: -9999,
                }}
                pointerEvents="none"
                collapsable={false}
              >
                <ViewShot ref={shareRef} options={{ format: 'png', quality: 1 }}>
                  <View className="w-[450px] h-[600px] bg-[#f7f1e7] overflow-hidden relative">
                    <Image
                      source={require('../../../../assets/images/ziker_bg.webp')}
                      className="absolute w-full h-full opacity-10"
                      resizeMode="cover"
                    />
                    <View className="absolute w-full h-full bg-[#f7f1e7]/95" />
                    <View className="flex-1 px-7 pt-5">
                      <View className="border-l-[3px] border-[#c9a56a] pl-4">
                        <Text className="text-[16px] leading-8 italic font-semibold text-[#5e4522]">
                          “The best of people are those who are most beneficial to people.”
                        </Text>
                        <Text className="text-[10px] uppercase tracking-[2px] text-[#b08a55] font-black mt-2">
                          Prophet Muhammad ﷺ — Al-Mu'jam al-Awsat 6192
                        </Text>
                      </View>

                      <View className="mt-5">
                        <Text className="text-[34px] leading-[38px] font-black tracking-tight text-[#2f2417]">
                          {formattedDate}
                        </Text>
                        <View className="flex-row justify-between items-center mt-3">
                          <View className="flex-row items-center">
                            <Icon name="map-pin" size={12} color="#8b6b3e" />
                            <Text className="ml-2 text-[11px] uppercase tracking-[2px] font-black text-[#8b6b3e]">
                              {cityName || 'My Location'}
                            </Text>
                          </View>
                        </View>
                      </View>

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

                      <View className="mt-auto pt-2 border-t border-[#eadcc5]">
                        <Text className="text-center text-[10px] uppercase tracking-[3px] text-[#000000] font-black">
                          Hamdoo App
                        </Text>
                        <View className="flex-row justify-center items-center">
                          <Image
                            source={require('../../../../assets/images/playstore.png')}
                            className="w-[135px] h-[43px]"
                            resizeMode="contain"
                          />
                          <Image
                            source={require('../../../../assets/images/appstore.png')}
                            className="w-[110px] h-[30px] ml-1"
                            resizeMode="contain"
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                </ViewShot>
              </View>
            )}
    </View>


  );
};

export default PrayerScreen;
