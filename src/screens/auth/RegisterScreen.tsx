import React, { useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Platform,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Feather from 'react-native-vector-icons/Feather';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

type RegisterScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Register'
>;

// Styling Constants (Matching your design)
const THEME_GREEN = '#00B761';
const BORDER_COLOR = '#E5E5E5';
const TEXT_LIGHT_GRAY = '#9CA3AF';
const TEXT_DARK_GRAY = '#374151';

const RegisterScreen = () => {
  const navigation = useNavigation<RegisterScreenNavigationProp>();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView
        enableOnAndroid={true}
        extraScrollHeight={50}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {/* 1. Header Background (Dark Texture) */}
        <View className="h-[200px] w-full">
          <ImageBackground
            source={require('../../../assets/images/texture.webp')}
            className="flex-1 w-full"
            resizeMode="cover"
          />
        </View>

        {/* 2. Floating Content Card */}
        <View
          className="flex-1 bg-white -mt-12 rounded-t-[40px] px-8 pt-8 pb-10"
        >
          {/* Back to Login Button */}
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="flex-row items-center mb-6"
          >
            <Feather name="arrow-left" size={16} color={TEXT_DARK_GRAY} />
            <Text className="ml-2 text-sm font-medium" style={{ color: TEXT_DARK_GRAY }}>
              back to login
            </Text>
          </TouchableOpacity>

          {/* Screen Title */}
          <Text className="text-4xl font-bold mb-10 text-center" style={{ color: THEME_GREEN }}>
            Create Account
          </Text>

          {/* Form Inputs Container */}
          <View className="space-y-4">
            
            {/* Name Input */}
            <View className="flex-row items-center border rounded-full px-5 py-3 mb-4" style={{ borderColor: BORDER_COLOR }}>
              <Feather name="user" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                placeholder="Name"
                placeholderTextColor={TEXT_LIGHT_GRAY}
              />
            </View>

            {/* Email Input */}
            <View className="flex-row items-center border rounded-full px-5 py-3 mb-4" style={{ borderColor: BORDER_COLOR }}>
              <Feather name="mail" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                placeholder="Email"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Phone Input */}
            <View className="flex-row items-center border rounded-full px-5 py-3 mb-4" style={{ borderColor: BORDER_COLOR }}>
              <Feather name="smartphone" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                placeholder="Phone"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                keyboardType="phone-pad"
              />
            </View>

            {/* Password Input */}
            <View className="flex-row items-center border rounded-full px-5 py-3 mb-4" style={{ borderColor: BORDER_COLOR }}>
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                placeholder="Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                secureTextEntry={!passwordVisible}
              />
              <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
                <Feather name={passwordVisible ? "eye" : "eye-off"} size={18} color={TEXT_LIGHT_GRAY} />
              </TouchableOpacity>
            </View>

            {/* Confirm Password Input */}
            <View className="flex-row items-center border rounded-full px-5 py-3 mb-10" style={{ borderColor: BORDER_COLOR }}>
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                placeholder="Confirm Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                secureTextEntry={!confirmVisible}
              />
              <TouchableOpacity onPress={() => setConfirmVisible(!confirmVisible)}>
                <Feather name={confirmVisible ? "eye" : "eye-off"} size={18} color={TEXT_LIGHT_GRAY} />
              </TouchableOpacity>
            </View>

          </View>

          {/* Sign Up Button */}
          <TouchableOpacity
            className="w-full py-4 rounded-full items-center shadow-md mt-10"
            style={{ backgroundColor: THEME_GREEN }}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Otp')}
          >
            <Text className="text-white text-xl font-bold">Sign Up</Text>
          </TouchableOpacity>

        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default RegisterScreen;