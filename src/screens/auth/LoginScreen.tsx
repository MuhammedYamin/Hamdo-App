import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ImageBackground, Image, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { AuthStackParamList } from '../../navigation/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';



type LoginScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Login'
>;

const LoginScreen = ( ) => {
      const navigation = useNavigation<LoginScreenNavigationProp>();
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [password, setPassword] = useState('');

    const THEME_GREEN = "#00B761";
    const TEXT_DARK_GRAY = "#333";
    const TEXT_LIGHT_GRAY = "#999";
    const BORDER_COLOR = "#E6E6E6";

    return (
        <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <View className="flex-1 bg-black/90">
                <KeyboardAwareScrollView
                    enableOnAndroid={true}
                    extraScrollHeight={50}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ flexGrow: 1 }}
                >
                    {/* 1. Background Image - Now part of scroll flow */}
                    <View className="h-[400px] w-full">
                        <ImageBackground
                            source={require('../../../assets/images/texture.webp')}
                            className="flex-1 w-full"
                            resizeMode="cover"
                        />

                        {/* 2. Header Text - Positioned over the image */}
                        <SafeAreaView className="absolute top-36 left-10">
                            <Text className="text-white text-6xl font-extrabold mb-1">Hello!</Text>
                            <Text className="text-white text-6xl font-medium"> السلام عليكم</Text>
                        </SafeAreaView>
                    </View>

                    {/* 3. Content Card - Pulled up slightly with negative margin to keep the "overlap" design */}
                    <View
                        className="flex-1 bg-white -mt-10 rounded-t-[40px] px-8 pt-12 pb-12"
                    // Logic: "flex-1" ensures it fills the remaining screen height
                    >
                        {/* Login Title REMOVED as requested */}

                        {/* Google Login Button */}
                        <TouchableOpacity
                            className="flex-row items-center justify-center border rounded-full py-3 mb-8"
                            style={{ borderColor: BORDER_COLOR }}
                        >
                            <Image
                                source={require('../../../assets/images/google-logo.webp')}
                                className="w-5 h-5 mr-3"
                            />
                            <Text className="text-lg font-semibold" style={{ color: TEXT_DARK_GRAY }}>
                                Continue with Google
                            </Text>
                        </TouchableOpacity>

                        {/* 'or' Separator */}
                        <View className="items-center mb-8">
                            <Text className="text-base font-medium" style={{ color: TEXT_LIGHT_GRAY }}>
                                or
                            </Text>
                        </View>

                        {/* Phone Number Input */}
                        <View className="mb-6">
                            <View
                                className="flex-row items-center border rounded-full px-5 py-3"
                                style={{ borderColor: BORDER_COLOR }}
                            >
                                <Feather name="phone" size={20} color={TEXT_LIGHT_GRAY} />
                                <TextInput
                                    className="flex-1 text-base ml-3"
                                    style={{ color: TEXT_DARK_GRAY }}
                                    placeholder="Phone Number"
                                    placeholderTextColor={TEXT_LIGHT_GRAY}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </View>

                        {/* Password Input */}
                        <View className="mb-2">
                            <View
                                className="flex-row items-center border rounded-full px-5 py-3"
                                style={{ borderColor: BORDER_COLOR }}
                            >
                                <Feather name="lock" size={20} color={TEXT_LIGHT_GRAY} />
                                <TextInput
                                    className="flex-1 text-base ml-3"
                                    style={{ color: TEXT_DARK_GRAY }}
                                    placeholder="Password"
                                    placeholderTextColor={TEXT_LIGHT_GRAY}
                                    secureTextEntry={!passwordVisible}
                                    value={password}
                                    onChangeText={setPassword}
                                />
                                <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
                                    <Feather
                                        name={passwordVisible ? "eye" : "eye-off"}
                                        size={20}
                                        color={TEXT_LIGHT_GRAY}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Forgot Password Link */}
                        <TouchableOpacity className="items-end mb-10 mr-1">
                            <Text className="text-sm font-semibold" style={{ color: TEXT_DARK_GRAY }}>
                                Forgot Password?
                            </Text>
                        </TouchableOpacity>

                        {/* Push content to bottom */}
                        <View className="flex-1" />

                        {/* Green Login Button */}
                        <TouchableOpacity
                            className="w-full py-4 rounded-full items-center mb-6 shadow-md"
                            style={{ backgroundColor: THEME_GREEN }}
                            activeOpacity={0.8}
                        >
                            <Text className="text-white text-lg font-bold">Login</Text>
                        </TouchableOpacity>

                        {/* Footer Text */}
                        <View className="flex-row justify-center">
                            <Text className="text-sm font-semibold" style={{ color: TEXT_LIGHT_GRAY }}>
                                Don't have account?{' '}
                            </Text>
                            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                                <Text className="text-sm font-semibold" style={{ color: THEME_GREEN }}>
                                    Sign Up
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAwareScrollView>
            </View>
        </KeyboardAvoidingView>
    );
};

export default LoginScreen;