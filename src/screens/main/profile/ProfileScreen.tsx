import React, { useState, useEffect } from 'react';
import {
  View,ScrollView,Image,TouchableOpacity,Modal,Pressable,ImageBackground,
} from 'react-native';
import {
  Settings,Heart,BookOpen, MapPin,LogOut,ChevronRight,Star,LucideIcon,AlertCircle,X,UserPlus
} from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '../../../navigation/types';
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
  withSequence
} from 'react-native-reanimated';
import { Alert } from 'react-native';
import { useAuth } from '../../../hooks/useAuth';
import { VerifyEmailBanner } from '../../../components/auth/VerifyEmailBanner';
import { ApiError } from '../../../types/api.types';
import { authErrorMessage } from '../../../utils/authErrors';
import Text from '../../../components/TextWrapper';

// --- Interfaces ---


interface MenuTileProps {
  icon: LucideIcon;
  title: string;
  sub?: string;
  isLast?: boolean;
  onPress?: () => void;
}

interface SectionTitleProps {
  title: string;
}

type HomeScreenNavigationProp = NativeStackNavigationProp<
  ProfileStackParamList,
  'ProfileMain'
>;

const PREMIUM_GOLD = ['#FFD700', '#FFA500', '#FF8C00'];
const GOLD_GLOW = '#FFD700';


// --- Main Component ---

const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [isLogoutVisible, setIsLogoutVisible] = useState(false);
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { user, signOut, resendVerificationOtp, refreshUser } = useAuth();
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // 1. SET UP SHARED VALUES
  const glowOpacity = useSharedValue(0.2);
  const textScale = useSharedValue(1);

  // 2. DEFINE ANIMATIONS ON MOUNT
  useEffect(() => {
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 1500 }),
        withTiming(0.2, { duration: 1500 })
      ),
      -1,
      true
    );

    textScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    filter: `blur(25px)`,
  }));

  const handleLogout = async () => {
    setIsLogoutVisible(false);
    await signOut();
  };

  const BannerImage = require('../../../../assets/images/banner.jpeg')

  const handleVerifyEmailPress = async () => {
    if (isSendingOtp) return;
    setIsSendingOtp(true);
    try {
      await resendVerificationOtp();
      navigation.navigate('OtpVerification');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ALREADY_VERIFIED') {
        // Race: user verified elsewhere. Just refresh the user object.
        await refreshUser();
        return;
      }
      // RATE_LIMITED or other: show inline feedback, don't navigate
      Alert.alert(
        'Could not send code',
        authErrorMessage(err),
      );
    } finally {
      setIsSendingOtp(false);
    }
  };



  return (
    <View className="flex-1">
      <View className="flex-1 bg-slate-50">
        <ScrollView showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 50
          }}
        >

          {/* HEADER SECTION */}
          <View className="pt-10 pb-16 px-6 rounded-b-[50px] shadow-2xl ">
            {/* 1. CUSTOM GRADIENT BACKGROUND */}
            <LinearGradient
              colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
              locations={[0, 0.3, 0.6, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1.2, y: 0.5 }}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                height: 370,
                borderBottomLeftRadius: 50,
                borderBottomRightRadius: 50,
              }}
            />
            <View className="items-end mb-6">
              <TouchableOpacity
                activeOpacity={0.7}
                className="p-2 bg-white/10 rounded-full mt-3"
                onPress={() => navigation.navigate('Settings')}
              >
                <Settings size={22} color="white" />
              </TouchableOpacity>
            </View>

            <View className="items-center">
              <View className="relative">
                <Image
                  source={{ uri: user?.avatarUrl ?? 'https://i.pravatar.cc/150?img=12' }}
                  className="w-24 h-24 rounded-full border-4 border-emerald-700/50"
                />
                <View className="absolute bottom-0 right-0 bg-amber-500 p-1.5 rounded-full border-2 border-emerald-900">
                  <Star size={12} color="white" fill="white" />
                </View>
              </View>
              <Text className="text-white text-xl font-bold mt-4">
                {user?.name ?? 'Guest'}
              </Text>
              <Text className="text-emerald-200/70 text-sm">
                {user?.email ?? ''}
              </Text>
            </View>
          </View>

          {/* CONTENT SECTION */}
          <View className="px-6 -mt-8">

            {/* THE MAIN BANNER */}
            <TouchableOpacity
              activeOpacity={1}
              className="w-full relative items-center justify-center p-[3px] my-5"
            >
              {/* --- THE ANIMATED OUTER GOLD GLOW --- */}
              <Animated.View
                className="absolute inset-0 rounded-[35px]"
                style={[animatedGlowStyle, { backgroundColor: GOLD_GLOW }]}
              />

              {/* THE INNER CARD CONTAINER (The "Gold Border") */}
              <LinearGradient
                colors={PREMIUM_GOLD}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-full rounded-[35px] overflow-hidden"
              >
                <ImageBackground
                  source={BannerImage}
                  resizeMode="cover"
                  className="p-7 flex-row justify-between items-center m-[2px] rounded-[34px] overflow-hidden"

               >
                  <View className="absolute inset-0 " />

                  {/* THE GOLDEN TEXT */}
                  <View className="z-10 flex-1 pr-4">
                    <Animated.Text
                      className="text-white text-xl font-bold tracking-tight"
                    >
                      Join Premium
                    </Animated.Text>
                    <Text className="text-white text-xs mt-1.5 font-medium leading-4">
                      Unlock 20+ Qaris, Ad-free Quran {"\n"}& exclusive Kitabs
                    </Text>
                  </View>

                  {/* THE GOLD-THEMED BUTTON */}
                  <View className="bg-amber-400/40 p-3 rounded-full z-10 border border-amber-300/90 shadow-lg">
                    <ChevronRight color="#FDE68A" size={20} strokeWidth={3} />
                  </View>

                </ImageBackground>
              </LinearGradient>
            </TouchableOpacity>

            <VerifyEmailBanner
              onPressVerify={handleVerifyEmailPress}
              isLoading={isSendingOtp}
            />

            <SectionTitle title="Spiritual Journey" />
            <View className="bg-white rounded-3xl p-2 shadow-sm mb-6 border border-slate-100">
              <MenuTile
                icon={Heart}
                title="My Favorites"
                sub="Saved Ayahs & Duas"
              />
              <MenuTile
                icon={BookOpen}
                title="Khatam Progress"
                sub="Current: Surah Al-Baqarah"
              />
              <MenuTile
                icon={MapPin}
                title="Prayer Settings"
                sub="Hanafi • London, UK"
                isLast
              />
              <MenuTile
                icon={UserPlus}
                title="Invite Friends"
                sub="Grow together in faith"
                isLast
              />
            </View>

            {/* LOGOUT */}
            <TouchableOpacity
              onPress={() => setIsLogoutVisible(true)}
              className="flex-row justify-center items-center py-6 mb-10"
            >
              <LogOut size={18} color="#c10303" />
              <Text className="text-[#c10303] font-bold ml-2 text-base">Sign Out</Text>
            </TouchableOpacity>

            {/*  MODAL  */}
            <Modal
              animationType="fade"
              transparent={true}
              visible={isLogoutVisible}
              onRequestClose={() => setIsLogoutVisible(false)}
            >
              <Pressable
                className="flex-1 bg-black/60 justify-center items-center px-6"
              >
                {/* Modal Card */}
                <Pressable
                  className="w-full bg-white rounded-[40px] p-8 border border-white/10 shadow-2xl"
                  onPress={(e) => e.stopPropagation()}
                >
                  {/* Icon Header */}
                  <View className="items-center mb-6">
                    <View className="bg-red-500/10 p-5 rounded-full border border-red-500/20">
                      <AlertCircle size={32} color="#EF4444" />
                    </View>
                  </View>

                  {/* Text Content */}
                  <Text className="text-black text-2xl font-bold text-center mb-2">
                    Logging Out?
                  </Text>
                  <Text className="text-gray-600 text-center text-[15px] leading-6 px-4">
                    Are you sure you want to sign out? You'll need to log back in to access your spiritual progress.
                  </Text>

                  {/* Action Buttons */}
                  <View className="mt-8 space-y-3 gap-3">
                    <TouchableOpacity
                      onPress={handleLogout}
                      activeOpacity={0.8}
                      className="bg-[#90c292] py-4 rounded-2xl flex-row justify-center items-center shadow-lg shadow-[#90c292]/20"
                    >
                      <Text className="text-[#132C1D] font-bold text-base uppercase tracking-widest">
                        Yes, Sign Out
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setIsLogoutVisible(false)}
                      activeOpacity={0.7}
                      className="bg-white/5 py-4 rounded-2xl border border-black"
                    >
                      <Text className="text-black font-bold text-base text-center">
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Close "X" Button */}
                  <TouchableOpacity
                    onPress={() => setIsLogoutVisible(false)}
                    className="absolute top-6 right-6 p-1 bg-black rounded-full"
                  >
                    <X size={16} color="rgba(255, 255, 255, 1)" />
                  </TouchableOpacity>
                </Pressable>
              </Pressable>
            </Modal>


          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const SectionTitle: React.FC<SectionTitleProps> = ({ title }) => (
  <Text className="text-slate-400 text-[11px] font-bold uppercase tracking-[2px] ml-4 mb-3">
    {title}
  </Text>
);

const MenuTile: React.FC<MenuTileProps> = ({
  icon: IconComp,
  title,
  sub,
  isLast,
  onPress
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.6}
    className={`flex-row items-center p-4 ${!isLast ? 'border-b border-slate-50' : ''}`}
  >
    <View className="bg-emerald-50 p-2.5 rounded-2xl mr-4 border border-emerald-100/50">
      <IconComp size={20} color="#064e3b" strokeWidth={2.5} />
    </View>
    <View className="flex-1">
      <Text className="text-slate-800 font-bold text-[15px]">{title}</Text>
      {sub && <Text className="text-slate-400 text-xs mt-0.5 font-medium">{sub}</Text>}
    </View>
    <ChevronRight size={16} color="#cbd5e1" strokeWidth={3} />
  </TouchableOpacity>
);

export default ProfileScreen;
