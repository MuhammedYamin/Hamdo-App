import React, { useEffect, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  StyleSheet,
  Keyboard,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Text from '../../components/TextWrapper';
import { useAuth } from '../../hooks/useAuth';
import { turnstileService } from '../../services/auth/turnstile';
import { ApiError } from '../../types/api.types';
import { authErrorMessage, fieldErrorsFromApi } from '../../utils/authErrors';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';
import { AuthStackParamList } from '../../navigation/types';

type LoginScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Login'
>;

const THEME_GREEN = '#00B761';
const THEME_GREEN_DISABLED = '#7ED0A6';
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#9CA3AF';
const BORDER = '#E5E7EB';
const ERROR_RED = '#DC2626';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 720;

const INPUT_HEIGHT = isSmallScreen ? 48 : 52;
const ERROR_SLOT = 16;
const FORM_ERROR_SLOT = 22;

const LoginScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { signIn } = useAuth();
  const { isSubmitting, run } = useSubmitGuard();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    turnstileService.prewarm();
  }, []);

  // Track keyboard height so we can push ONLY the sheet up.
  // Greeting above shrinks via flex automatically.
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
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

  const togglePassword = () => {
    setPasswordVisible((v) => !v);
  };

  const fieldBorderColor = (field: string) => {
    if (fieldErrors[field]) return ERROR_RED;
    if (focusedField === field) return THEME_GREEN;
    return BORDER;
  };

  const keyboardOpen = keyboardHeight > 0;

  return (
    <View style={styles.root}>
      {/* Background image — top 60% only */}
      <ImageBackground
        source={require('../../../assets/images/texture.webp')}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: SCREEN_HEIGHT * 0.6,
        }}
        resizeMode="cover"
      />

      {/* Greeting — flex: 1, absorbs keyboard push.
          Fades out when keyboard is open so it doesn't try to render in
          the shrunken space. */}
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: 32,
          paddingTop: insets.top,
          overflow: 'hidden',
          opacity: keyboardOpen ? 0 : 1,
        }}
      >
        <Text
          variant="semibold"
          style={{
            color: '#FFFFFF',
            fontSize: isSmallScreen ? 38 : 46,
            lineHeight: isSmallScreen ? 48 : 58,
            letterSpacing: -0.6,
            textAlign: 'right',
          }}
        >
          السلام عليكم
        </Text>
        <Text
          variant="semibold"
          style={{
            color: '#FFFFFF',
            fontSize: isSmallScreen ? 38 : 46,
            lineHeight: isSmallScreen ? 48 : 58,
            letterSpacing: -0.6,
            textAlign: 'left',
            marginTop: 2,
          }}
        >
          Hello!
        </Text>
      </View>

      {/* Sheet — pushed up by exactly keyboard height.
          The space below (where the keyboard is) is white (root bg) → no seam. */}
      <View
        style={{
          paddingBottom: keyboardHeight,
          backgroundColor: '#FFFFFF',
          borderTopLeftRadius: 36,
          borderTopRightRadius: 36,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            backgroundColor: '#FFFFFF',
            paddingHorizontal: isSmallScreen ? 24 : 28,
            paddingTop: isSmallScreen ? 22 : 28,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
          }}
        >
          {/* Google */}
          <TouchableOpacity
            onPress={handleGoogle}
            activeOpacity={0.85}
            style={{
              height: INPUT_HEIGHT,
              borderWidth: 1,
              borderColor: BORDER,
              borderRadius: INPUT_HEIGHT / 2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={require('../../../assets/images/google-logo.webp')}
              style={{ width: 18, height: 18, marginRight: 10 }}
            />
            <Text variant="medium" style={{ fontSize: 14, color: TEXT_DARK }}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          {/* OR */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 12,
              marginBottom: 12,
            }}
          >
            <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
            <Text
              variant="regular"
              style={{
                marginHorizontal: 12,
                fontSize: 10,
                color: TEXT_MUTED,
                letterSpacing: 2,
              }}
            >
              OR
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: BORDER }} />
          </View>

          {/* Email */}
          <View>
            <View
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: fieldBorderColor('email'),
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
              }}
            >
              <Feather name="mail" size={18} color={TEXT_MUTED} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Email"
                placeholderTextColor={TEXT_MUTED}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  clearFieldError('email');
                }}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.email ? (
                <Animated.View entering={FadeIn.duration(140)}>
                  <Text
                    style={{
                      fontSize: 11,
                      color: ERROR_RED,
                      paddingHorizontal: 20,
                    }}
                  >
                    {fieldErrors.email}
                  </Text>
                </Animated.View>
              ) : null}
            </View>
          </View>

          {/* Password */}
          <View>
            <View
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: fieldBorderColor('password'),
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
              }}
            >
              <Feather name="lock" size={18} color={TEXT_MUTED} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Password"
                placeholderTextColor={TEXT_MUTED}
                secureTextEntry={!passwordVisible}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  clearFieldError('password');
                }}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
              <TouchableOpacity
                onPress={togglePassword}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name={passwordVisible ? 'eye' : 'eye-off'}
                  size={18}
                  color={TEXT_MUTED}
                />
              </TouchableOpacity>
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.password ? (
                <Animated.View entering={FadeIn.duration(140)}>
                  <Text
                    style={{
                      fontSize: 11,
                      color: ERROR_RED,
                      paddingHorizontal: 20,
                    }}
                  >
                    {fieldErrors.password}
                  </Text>
                </Animated.View>
              ) : null}
            </View>
          </View>

          {/* Forgot password */}
          <TouchableOpacity
            onPress={handleForgot}
            style={{ alignSelf: 'flex-end', marginTop: 4 }}
          >
            <Text variant="medium" style={{ fontSize: 12, color: TEXT_DARK }}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          {/* Form error slot — always reserved */}
          <View
            style={{
              height: FORM_ERROR_SLOT,
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 10,
            }}
          >
            {formError ? (
              <Animated.View entering={FadeIn.duration(160)}>
                <Text
                  style={{
                    fontSize: 12,
                    color: ERROR_RED,
                    textAlign: 'center',
                  }}
                >
                  {formError}
                </Text>
              </Animated.View>
            ) : null}
          </View>

          {/* Login */}
          <TouchableOpacity
            testID="login-submit"
            onPress={handleLogin}
            disabled={isSubmitting}
            activeOpacity={0.85}
            style={{
              height: INPUT_HEIGHT + 2,
              backgroundColor: isSubmitting
                ? THEME_GREEN_DISABLED
                : THEME_GREEN,
              borderRadius: (INPUT_HEIGHT + 2) / 2,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: THEME_GREEN,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.28,
              shadowRadius: 12,
              elevation: 6,
              marginTop: 10,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                variant="bold"
                style={{ color: '#FFFFFF', fontSize: 15, letterSpacing: 0.3 }}
              >
                Login
              </Text>
            )}
          </TouchableOpacity>

          {/* Sign up */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              marginTop: 14,
            }}
          >
            <Text variant="regular" style={{ fontSize: 13, color: TEXT_MUTED }}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity
              testID="login-signup-link"
              onPress={() => navigation.navigate('Register')}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Text
                variant="semibold"
                style={{ fontSize: 13, color: THEME_GREEN }}
              >
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    // White root — this is what fills the strip below the sheet when the
    // keyboard pushes it up. Matches the sheet → no visible gap.
    backgroundColor: '#FFFFFF',
  },
});

export default LoginScreen;
