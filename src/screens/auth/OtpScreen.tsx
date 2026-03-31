import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Feather from 'react-native-vector-icons/Feather';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { useNavigation } from '@react-navigation/native';

type OtpScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Otp'
>;
const THEME_GREEN = '#00B761';
const BORDER_COLOR = '#E5E5E5';
const TEXT_LIGHT_GRAY = '#9CA3AF';
const TEXT_DARK_GRAY = '#374151';

const OtpScreen = () => {
    const navigation = useNavigation<OtpScreenNavigationProp>();
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(59);
  
  // Refs to handle auto-focus between inputs
  const inputRefs = [useRef<TextInput>(null), useRef<TextInput>(null), useRef<TextInput>(null), useRef<TextInput>(null)];

  // Simple countdown timer logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (timer > 0) setTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input if value is entered
    if (value.length !== 0 && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Auto-focus previous input on backspace
    if (e.nativeEvent.key === 'Backspace' && otp[index] === '' && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView contentContainerStyle={{ flexGrow: 1 }}>
        
        {/* 1. Header Background */}
        <View className="h-[200px] w-full">
          <ImageBackground
            source={require('../../../assets/images/texture.webp')}
            className="flex-1 w-full"
            resizeMode="cover"
          />
        </View>

        {/* 2. Content Card */}
        <View className="flex-1 bg-white -mt-12 rounded-t-[40px] px-8 pt-8 pb-10 items-center">
          
          {/* Back Button */}
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="flex-row items-center self-start mb-6"
          >
            <Feather name="arrow-left" size={16} color={TEXT_DARK_GRAY} />
            <Text className="ml-2 text-sm font-medium" style={{ color: TEXT_DARK_GRAY }}>back</Text>
          </TouchableOpacity>

          {/* Title */}
          <Text className="text-3xl font-bold mb-10 text-center" style={{ color: THEME_GREEN }}>
            OTP Verification
          </Text>

          {/* Subtext */}
          <View className="items-center mb-12">
            <Text className="text-lg font-bold mb-2" style={{ color: TEXT_DARK_GRAY }}>Hello, Nisar</Text>
            <Text className="text-center text-gray-500 leading-5">
              Thank you for registration with "Hamdoo"{"\n"}
              Please type OTP as shared on your mobile{"\n"}
              XXXXX XX793
            </Text>
          </View>

          {/* OTP Input Row */}
          <View className="flex-row justify-between w-full px-4 mb-16">
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={inputRefs[index]}
                className="w-16 h-20 border-2 rounded-[25px] text-center text-2xl font-bold"
                style={{ borderColor: digit ? THEME_GREEN : BORDER_COLOR, color: TEXT_DARK_GRAY }}
                maxLength={1}
                keyboardType="number-pad"
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                value={digit}
              />
            ))}
          </View>

          {/* Timer & Resend */}
          <View className="items-center mb-10">
            <Text className="text-lg text-gray-400 mb-2">
              00 : {timer < 10 ? `0${timer}` : timer}
            </Text>
            <View className="flex-row">
              <Text className="text-gray-400">OTP not received? </Text>
              <TouchableOpacity disabled={timer > 0}>
                <Text className="font-bold" style={{ color: timer > 0 ? '#CCC' : THEME_GREEN }}>
                  RESEND
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            className="w-full py-4 rounded-full items-center shadow-lg mt-20"
            style={{ backgroundColor: THEME_GREEN }}
          >
            <Text className="text-white text-xl font-bold">Submit</Text>
          </TouchableOpacity>

        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default OtpScreen;