import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Feather from 'react-native-vector-icons/Feather';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../hooks/useAuth';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';
import { turnstileService } from '../../services/auth/turnstile';
import { ApiError } from '../../types/api.types';
import { authErrorMessage, fieldErrorsFromApi } from '../../utils/authErrors';

type RegisterScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Register'
>;

const THEME_GREEN = '#00B761';
const THEME_GREEN_DISABLED = '#7ED0A6';
const BORDER_COLOR = '#E5E5E5';
const TEXT_LIGHT_GRAY = '#9CA3AF';
const TEXT_DARK_GRAY = '#374151';
const ERROR_RED = '#DC2626';
const ERROR_BG = '#FEE2E2';

const SCROLL_CONTENT_STYLE = { flexGrow: 1 } as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LEN = 8;

const RegisterScreen = () => {
  const navigation = useNavigation<RegisterScreenNavigationProp>();
  const { signUp } = useAuth();
  const { isSubmitting, run } = useSubmitGuard();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    turnstileService.prewarm();
  }, []);

  const clearErrors = () => {
    setFormError(null);
    setFieldErrors({});
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (formError) setFormError(null);
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) errs.name = 'Name is required.';
    else if (trimmedName.length < 2) errs.name = 'Name is too short.';

    if (!trimmedEmail) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(trimmedEmail)) errs.email = 'Enter a valid email.';

    const phoneDigits = phone.replace(/\D/g, '');
    if (!phone.trim()) errs.phone = 'Phone is required.';
    else if (phoneDigits.length < 10) errs.phone = 'Enter a valid phone number.';

    if (!password) errs.password = 'Password is required.';
    else if (password.length < MIN_PASSWORD_LEN)
      errs.password = `Password must be at least ${MIN_PASSWORD_LEN} characters.`;

    if (!confirmPassword) errs.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password)
      errs.confirmPassword = 'Passwords do not match.';

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSignUp = async () => {
    clearErrors();
    if (!validate()) return;

    await run(async () => {
      try {
        const turnstileToken = await turnstileService.consume();
        await signUp({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          turnstileToken,
        });
        // Soft-verify model: AuthContext flips to authenticated and the
        // root navigator (Step 7) switches to the main stack. No manual
        // navigation here — email verification happens later via banner.
      } catch (err) {
        console.log('[Register] caught:', {
            isApiError: err instanceof ApiError,
            code: (err as ApiError)?.code,
            message: (err as Error)?.message,
            status: (err as ApiError)?.status,
          });
        turnstileService.invalidate();
        if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') {
          setFieldErrors(fieldErrorsFromApi(err));
        }
        setFormError(authErrorMessage(err));
      }
    });
  };

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView
        enableOnAndroid={true}
        extraScrollHeight={50}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={SCROLL_CONTENT_STYLE}
      >
        <View className="h-[200px] w-full">
          <ImageBackground
            source={require('../../../assets/images/texture.webp')}
            className="flex-1 w-full"
            resizeMode="cover"
          />
        </View>

        <View className="flex-1 bg-white -mt-12 rounded-t-[40px] px-8 pt-8 pb-10">
          <TouchableOpacity
            testID="register-back"
            onPress={() => navigation.goBack()}
            className="flex-row items-center mb-6"
          >
            <Feather name="arrow-left" size={16} color={TEXT_DARK_GRAY} />
            <Text className="ml-2 text-sm font-medium" style={{ color: TEXT_DARK_GRAY }}>
              back to login
            </Text>
          </TouchableOpacity>

          <Text className="text-4xl font-bold mb-10 text-center" style={{ color: THEME_GREEN }}>
            Create Account
          </Text>

          <View className="space-y-4">
            {/* Name */}
            <View
              className="flex-row items-center border rounded-full px-5 py-3 mb-4"
              style={{ borderColor: fieldErrors.name ? ERROR_RED : BORDER_COLOR }}
            >
              <Feather name="user" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                style={{ color: TEXT_DARK_GRAY }}
                placeholder="Name"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  clearFieldError('name');
                }}
                editable={!isSubmitting}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <View
              className="flex-row items-center border rounded-full px-5 py-3 mb-4"
              style={{ borderColor: fieldErrors.email ? ERROR_RED : BORDER_COLOR }}
            >
              <Feather name="mail" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                style={{ color: TEXT_DARK_GRAY }}
                placeholder="Email"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  clearFieldError('email');
                }}
                editable={!isSubmitting}
              />
            </View>

            {/* Phone */}
            <View
              className="flex-row items-center border rounded-full px-5 py-3 mb-4"
              style={{ borderColor: fieldErrors.phone ? ERROR_RED : BORDER_COLOR }}
            >
              <Feather name="smartphone" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                style={{ color: TEXT_DARK_GRAY }}
                placeholder="Phone"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(v) => {
                  setPhone(v);
                  clearFieldError('phone');
                }}
                editable={!isSubmitting}
              />
            </View>

            {/* Password */}
            <View
              className="flex-row items-center border rounded-full px-5 py-3 mb-4"
              style={{ borderColor: fieldErrors.password ? ERROR_RED : BORDER_COLOR }}
            >
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                style={{ color: TEXT_DARK_GRAY }}
                placeholder="Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                secureTextEntry={!passwordVisible}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  clearFieldError('password');
                }}
                editable={!isSubmitting}
              />
              <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
                <Feather
                  name={passwordVisible ? 'eye' : 'eye-off'}
                  size={18}
                  color={TEXT_LIGHT_GRAY}
                />
              </TouchableOpacity>
            </View>

            {/* Confirm Password */}
            <View
              className="flex-row items-center border rounded-full px-5 py-3 mb-4"
              style={{
                borderColor: fieldErrors.confirmPassword ? ERROR_RED : BORDER_COLOR,
              }}
            >
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                className="flex-1 text-base ml-3 h-10"
                style={{ color: TEXT_DARK_GRAY }}
                placeholder="Confirm Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                secureTextEntry={!confirmVisible}
                value={confirmPassword}
                onChangeText={(v) => {
                  setConfirmPassword(v);
                  clearFieldError('confirmPassword');
                }}
                editable={!isSubmitting}
              />
              <TouchableOpacity onPress={() => setConfirmVisible(!confirmVisible)}>
                <Feather
                  name={confirmVisible ? 'eye' : 'eye-off'}
                  size={18}
                  color={TEXT_LIGHT_GRAY}
                />
              </TouchableOpacity>
            </View>

            {/* Field-level errors (rendered as a group to keep layout tight) */}
            {Object.entries(fieldErrors).length > 0 && (
              <View className="-mt-2 mb-2">
                {Object.entries(fieldErrors).map(([field, msg]) => (
                  <Text
                    key={field}
                    className="text-xs mb-1 ml-3"
                    style={{ color: ERROR_RED }}
                  >
                    {msg}
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* Form-level error */}
          {formError ? (
            <View
              className="mt-2 mb-2 rounded-2xl px-4 py-3"
              style={{ backgroundColor: ERROR_BG }}
            >
              <Text className="text-sm text-center" style={{ color: ERROR_RED }}>
                {formError}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            testID="register-submit"
            className="w-full py-4 rounded-full items-center shadow-md mt-10"
            style={{
              backgroundColor: isSubmitting ? THEME_GREEN_DISABLED : THEME_GREEN,
            }}
            activeOpacity={0.8}
            disabled={isSubmitting}
            onPress={handleSignUp}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-xl font-bold">Sign Up</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default RegisterScreen;
