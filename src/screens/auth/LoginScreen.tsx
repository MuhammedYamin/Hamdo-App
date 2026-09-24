import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { AuthStackParamList } from '../../navigation/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';


import { useAuth } from '../../hooks/useAuth';
import { turnstileService } from '../../services/auth/turnstile';
import { ApiError } from '../../types/api.types';
import { authErrorMessage, fieldErrorsFromApi } from '../../utils/authErrors';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';

type LoginScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Login'
>;

const THEME_GREEN = '#00B761';
const THEME_GREEN_DISABLED = '#7ED0A6';
const TEXT_DARK_GRAY = '#333';
const TEXT_LIGHT_GRAY = '#999';
const BORDER_COLOR = '#E6E6E6';
const ERROR_RED = '#DC2626';

const LoginScreen = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { signIn } = useAuth();

  const { isSubmitting, run } = useSubmitGuard();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const SCROLL_CONTENT_STYLE = { flexGrow: 1 } as const;
  const ERROR_BG = '#FEE2E2';


  // Warm Turnstile so submit doesn't pay the WebView latency.
  useEffect(() => {
    turnstileService.prewarm();
  }, []);

  const clearErrors = () => {
    setFormError(null);
    setFieldErrors({});
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const trimmed = email.trim();
    if (!trimmed) errs.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed))
      errs.email = 'Enter a valid email.';
    if (!password) errs.password = 'Password is required.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    clearErrors();
    if (!validate()) return;

    await run(async () => {
      try {
        const turnstileToken = await turnstileService.consume();
        await signIn({
          email: email.trim().toLowerCase(),
          password,
          turnstileToken,
        });
      } catch (err) {
        turnstileService.invalidate();

        if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') {
          setFieldErrors(fieldErrorsFromApi(err));
        }
        setFormError(authErrorMessage(err));
      }
    });
  };

  const handleGoogle = () => {
    Alert.alert(
      'Coming soon',
      'Sign in with Google will be available in a future update.',
    );
  };

  const handleForgot = () => {
    Alert.alert('Coming soon', 'Password reset will be available soon.');
  };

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
          contentContainerStyle={SCROLL_CONTENT_STYLE}
        >
          <View className="h-[400px] w-full">
            <ImageBackground
              source={require('../../../assets/images/texture.webp')}
              className="flex-1 w-full"
              resizeMode="cover"
            />

            <View className="absolute top-36 left-10">
              <Text className="text-white text-6xl font-extrabold mb-1">Hello!</Text>
              <Text className="text-white text-6xl font-medium"> السلام عليكم</Text>
            </View>
          </View>

          <View className="flex-1 bg-white -mt-10 rounded-t-[40px] px-8 pt-12 pb-12">
            {/* Google Login Button */}
            <TouchableOpacity
              className="flex-row items-center justify-center border rounded-full py-3 mb-8"
              style={{ borderColor: BORDER_COLOR }}
              onPress={handleGoogle}
              activeOpacity={0.8}
            >
              <Image
                source={require('../../../assets/images/google-logo.webp')}
                className="w-5 h-5 mr-3"
              />
              <Text className="text-lg font-semibold" style={{ color: TEXT_DARK_GRAY }}>
                Continue with Google
              </Text>
            </TouchableOpacity>

            <View className="items-center mb-8">
              <Text className="text-base font-medium" style={{ color: TEXT_LIGHT_GRAY }}>
                or
              </Text>
            </View>

            {/* Email Input */}
            <View className="mb-6">
              <View
                className="flex-row items-center border rounded-full px-5 py-3"
                style={{ borderColor: fieldErrors.email ? ERROR_RED : BORDER_COLOR }}
              >
                <Feather name="mail" size={20} color={TEXT_LIGHT_GRAY} />
                <TextInput
                  className="flex-1 text-base ml-3"
                  style={{ color: TEXT_DARK_GRAY }}
                  placeholder="Email"
                  placeholderTextColor={TEXT_LIGHT_GRAY}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  editable={!isSubmitting}
                />
              </View>
              {fieldErrors.email ? (
                <Text className="text-xs mt-1 ml-3" style={{ color: ERROR_RED }}>
                  {fieldErrors.email}
                </Text>
              ) : null}
            </View>

            {/* Password Input */}
            <View className="mb-2">
              <View
                className="flex-row items-center border rounded-full px-5 py-3"
                style={{ borderColor: fieldErrors.password ? ERROR_RED : BORDER_COLOR }}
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
                  editable={!isSubmitting}
                />
                <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
                  <Feather
                    name={passwordVisible ? 'eye' : 'eye-off'}
                    size={20}
                    color={TEXT_LIGHT_GRAY}
                  />
                </TouchableOpacity>
              </View>
              {fieldErrors.password ? (
                <Text className="text-xs mt-1 ml-3" style={{ color: ERROR_RED }}>
                  {fieldErrors.password}
                </Text>
              ) : null}
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity className="items-end mb-6 mr-1" onPress={handleForgot}>
              <Text className="text-sm font-semibold" style={{ color: TEXT_DARK_GRAY }}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            {/* Form-level error */}
            {formError ? (
              <View
                className="mb-4 rounded-2xl px-4 py-3"
                style={{ backgroundColor: ERROR_BG }}
              >
                <Text
                  className="text-sm text-center"
                  style={{ color: ERROR_RED }}
                >
                  {formError}
                </Text>
              </View>
            ) : null}

            <View className="flex-1" />

            {/* Green Login Button */}
            <TouchableOpacity
              testID="login-submit"
              className="w-full py-4 rounded-full items-center mb-6 shadow-md"
              style={{
                backgroundColor: isSubmitting ? THEME_GREEN_DISABLED : THEME_GREEN,
              }}
              activeOpacity={0.8}
              disabled={isSubmitting}
              onPress={handleLogin}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-lg font-bold">Login</Text>
              )}
            </TouchableOpacity>

            {/* Footer Text */}
            <View className="flex-row justify-center">
              <Text className="text-sm font-semibold" style={{ color: TEXT_LIGHT_GRAY }}>
                Don't have account?{' '}
              </Text>
              <TouchableOpacity
                testID="login-signup-link"
                onPress={() => navigation.navigate('Register')}
              >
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
