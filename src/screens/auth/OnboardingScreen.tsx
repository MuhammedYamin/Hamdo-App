import React from 'react';
import { View, Text, ImageBackground, TouchableOpacity, SafeAreaView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { useNavigation } from '@react-navigation/native';

type NavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const OnboardingScreen = () => {
    const navigation = useNavigation<NavigationProp>();


  return (
    <View className="flex-1 bg-white">
      {/* 1. Top Image Section */}
      <View className="flex-[3]">
    <ImageBackground
      source={require('../../../assets/images/onboarding.webp')}
      className="w-full h-full"
      resizeMode="cover"
    />
  </View>

      {/* 2. Content Section */}
    <View 
    className="absolute bottom-0 w-full bg-white rounded-t-[40px] px-8 pt-10 pb-12 items-center"
    style={{ height: '40%' }} // Adjust this % to control how much it covers
  >
    <Text className="text-gray-500 text-lg font-medium mb-2">
      Welcome to Hamdoo
    </Text>
    
    <Text className="text-3xl font-bold text-center text-black leading-tight mb-8">
      Make your life look{"\n"}Amazing
    </Text>

        <View className="flex-1 justify-end w-full pb-10">
          {/* Get Started Button */}
          <TouchableOpacity 
            activeOpacity={0.8}
            className="bg-[#00B761] w-full py-4 rounded-full items-center mb-6 shadow-lg"
            onPress={() => (navigation as any).navigate('Login')}
          >
            <Text className="text-white text-lg font-bold">Get Started</Text>
          </TouchableOpacity>

          {/* Footer Text */}
          <View className="flex-row justify-center">
            <Text className="text-gray-600">Don't have an account? </Text>
            <TouchableOpacity onPress={() => (navigation as any).navigate('Register')}>
              <Text className="text-[#00B761] font-bold">Sign UP</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

export default OnboardingScreen;