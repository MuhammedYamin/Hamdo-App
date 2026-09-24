import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
  StyleSheet
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../hooks/useAuth';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';
import { authErrorMessage } from '../../utils/authErrors';



const THEME_GREEN = '#00B761';
const THEME_GREEN_DISABLED = '#7ED0A6';
const BORDER_COLOR = '#E5E5E5';
const TEXT_DARK_GRAY = '#374151';
const ERROR_RED = '#DC2626';
const ERROR_BG = '#FEE2E2';
const SCROLL_CONTENT_STYLE = { flexGrow: 1 } as const;
const OTP_ROW_STYLE = { gap: 6 } as const;

const styles = StyleSheet.create({
  resendEnabled: { color: THEME_GREEN },
  resendDisabled: { color: '#CCC' },
});

const OTP_LENGTH = 6;
const RESEND_SECONDS = 59;

const OtpScreen = () => {
  const navigation = useNavigation();
  const { user, verifyEmailOtp, resendVerificationOtp } = useAuth();
  const { isSubmitting, run } = useSubmitGuard();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [formError, setFormError] = useState<string | null>(null);

  const inputRefs = useRef<Array<TextInput | null>>([]);

  // Single interval, mounted once. At t=0 the updater returns 0 (React
  // treats it as a no-op, no re-render). Restart-on-resend works because
  // setTimer(59) flips the state back above 0 and the interval is still
  // ticking. Chosen over recursive setTimeout so the countdown is
  // deterministic under fake timers in tests.
  useEffect(() => {
    const id = setInterval(() => {
      setTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const isCodeComplete = digits.every((d) => d !== '');

  const handleChange = (raw: string, index: number) => {
    setFormError(null);

    // Paste of a full code into any box distributes across all inputs.
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length === OTP_LENGTH) {
      setDigits(digitsOnly.split(''));
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      return;
    }

    const digit = digitsOnly.slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    if (
      e.nativeEvent.key === 'Backspace' &&
      digits[index] === '' &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async () => {
    if (!isCodeComplete) return;
    setFormError(null);

    await run(async () => {
      try {
        await verifyEmailOtp(digits.join(''));
        navigation.goBack();
      } catch (err) {
        setFormError(authErrorMessage(err));
      }
    });
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setFormError(null);

    await run(async () => {
      try {
        await resendVerificationOtp();
        setTimer(RESEND_SECONDS);
      } catch (err) {
        // Rate-limit and other failures do NOT reset the timer — the
        // server-side limit (3/15min) is the real constraint.
        setFormError(authErrorMessage(err));
      }
    });
  };

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView contentContainerStyle={SCROLL_CONTENT_STYLE}>
        <View className="h-[200px] w-full">
          <ImageBackground
            source={require('../../../assets/images/texture.webp')}
            className="flex-1 w-full"
            resizeMode="cover"
          />
        </View>

        <View className="flex-1 bg-white -mt-12 rounded-t-[40px] px-8 pt-8 pb-10 items-center">
          <TouchableOpacity
            testID="otp-back"
            onPress={() => navigation.goBack()}
            className="flex-row items-center self-start mb-6"
          >
            <Feather name="arrow-left" size={16} color={TEXT_DARK_GRAY} />
            <Text className="ml-2 text-sm font-medium" style={{ color: TEXT_DARK_GRAY }}>
              back
            </Text>
          </TouchableOpacity>

          <Text className="text-3xl font-bold mb-10 text-center" style={{ color: THEME_GREEN }}>
            Verify your email
          </Text>

          <View className="items-center mb-10">
            <Text className="text-lg font-bold mb-2" style={{ color: TEXT_DARK_GRAY }}>
              Hello{user?.name ? `, ${user.name}` : ''}
            </Text>
            <Text className="text-center text-gray-500 leading-5">
              We sent a {OTP_LENGTH}-digit code to your email{'\n'}
              <Text className="font-semibold" style={{ color: TEXT_DARK_GRAY }}>
                {user?.email ?? 'your email'}
              </Text>
              {'\n'}Enter it below to verify your account.
            </Text>
          </View>

          {/* OTP Input Row */}
          <View className="flex-row w-full mb-6" style={OTP_ROW_STYLE}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                testID={`otp-input-${index}`}
                className="flex-1 h-16 border-2 rounded-2xl text-center text-2xl font-bold"
                style={{
                  borderColor: digit ? THEME_GREEN : BORDER_COLOR,
                  color: TEXT_DARK_GRAY,
                }}
                maxLength={OTP_LENGTH}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                onChangeText={(v) => handleChange(v, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                value={digit}
                editable={!isSubmitting}
              />
            ))}
          </View>

          {/* Form-level error */}
          {formError ? (
            <View
              className="mb-6 rounded-2xl px-4 py-3 w-full"
              style={{ backgroundColor: ERROR_BG }}
            >
              <Text className="text-sm text-center" style={{ color: ERROR_RED }}>
                {formError}
              </Text>
            </View>
          ) : null}

          {/* Timer & Resend */}
          <View className="items-center mb-10">
            <Text className="text-lg text-gray-400 mb-2">
              {timer > 0
                ? `00 : ${timer < 10 ? `0${timer}` : timer}`
                : 'Code expired?'}
            </Text>
            <View className="flex-row">
              <Text className="text-gray-400">OTP not received? </Text>
              <TouchableOpacity
                testID="otp-resend"
                disabled={timer > 0 || isSubmitting}
                onPress={handleResend}
              >
                <Text
                  className="font-bold"
                  style={
                    timer > 0 || isSubmitting
                      ? styles.resendDisabled
                      : styles.resendEnabled
                  }
                >
                  RESEND
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            testID="otp-submit"
            className="w-full py-4 rounded-full items-center shadow-lg mt-4"
            style={{
              backgroundColor:
                isSubmitting || !isCodeComplete
                  ? THEME_GREEN_DISABLED
                  : THEME_GREEN,
            }}
            activeOpacity={0.8}
            disabled={isSubmitting || !isCodeComplete}
            onPress={handleSubmit}
          >
            {isSubmitting ? (
              <Text className="text-white text-xl font-bold">Verifying…</Text>
            ) : (
              <Text className="text-white text-xl font-bold">Verify</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default OtpScreen;
