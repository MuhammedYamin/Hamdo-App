import React, { useEffect, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  ActivityIndicator,
  Keyboard,
  Dimensions,
  Platform,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Text from '../../components/TextWrapper';
import { useAuth } from '../../hooks/useAuth';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';
import { turnstileService } from '../../services/auth/turnstile';
import { ApiError } from '../../types/api.types';
import { authErrorMessage, fieldErrorsFromApi } from '../../utils/authErrors';
import { AuthStackParamList } from '../../navigation/types';
import type { Gender } from '../../types/auth.types';
import DateTimePicker from '@react-native-community/datetimepicker';
import { isValidPhoneNumber } from 'libphonenumber-js';
import CountryPicker, {
  Country,
  CountryCode,
} from 'react-native-country-picker-modal';

type RegisterScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'Register'
>;

const THEME_GREEN = '#00B761';
const THEME_GREEN_DISABLED = '#7ED0A6';
const BORDER_COLOR = '#E5E7EB';
const TEXT_LIGHT_GRAY = '#9CA3AF';
const TEXT_DARK = '#111827';
const ERROR_RED = '#DC2626';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LEN = 8;

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 720;

const INPUT_HEIGHT = isSmallScreen ? 48 : 52;
const ERROR_SLOT = 18;
const FORM_ERROR_SLOT = 22;
const CHIP_HEIGHT = 40;

const GENDERS: Gender[] = ['male', 'female', 'other'];
const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
};

const CURRENT_YEAR = new Date().getFullYear();
const MIN_DOB_DATE = new Date(CURRENT_YEAR - 100, 0, 1);
const MAX_DOB_DATE = new Date();

const RegisterScreen = () => {
  const navigation = useNavigation<RegisterScreenNavigationProp>();
  const { signUp } = useAuth();
  const { isSubmitting, run } = useSubmitGuard();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');       // national part only
  const [countryCode, setCountryCode] = useState<CountryCode>('IN');
  const [callingCode, setCallingCode] = useState('91');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [gender, setGender] = useState<Gender | ''>('');
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    turnstileService.prewarm();
  }, []);

  const clearErrors = () => {
    setFormError(null);
    setFieldErrors({});
  };

  // New API — separate handlers
  const onDobValueChange = (_event: any, selected?: Date) => {
    if (selected) {
      setDobDate(selected);
      clearFieldError('dob');
    }
    // Android: user picked → close dialog
    if (Platform.OS === 'android') setShowDobPicker(false);
  };

  const onDobDismiss = () => {
    // Android: user cancelled → close
    if (Platform.OS === 'android') setShowDobPicker(false);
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
    const fullNumber = `+${callingCode}${phoneNumber}`;

    if (!trimmedName) errs.name = 'Name is required.';
    else if (trimmedName.length < 2) errs.name = 'Name is too short.';

    if (!trimmedEmail) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(trimmedEmail)) errs.email = 'Enter a valid email.';


    if (!phoneNumber.trim()) {
      errs.phone = 'Phone is required.';
    } else if (!isValidPhoneNumber(fullNumber)) {
      // isValidPhoneNumber returns true or false based on the country's actual rules
      errs.phone = 'Enter a valid phone number for the selected country.';
    }



    if (!password) errs.password = 'Password is required.';
    else if (password.length < MIN_PASSWORD_LEN)
      errs.password = `Password must be at least ${MIN_PASSWORD_LEN} characters.`;

    if (!confirmPassword)
      errs.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password)
      errs.confirmPassword = 'Passwords do not match.';

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleBack = () => {
    Keyboard.dismiss();
    navigation.goBack();
  };

  const handleSignUp = async () => {
    clearErrors();
    if (!validate()) return;

    await run(async () => {
      try {
        Keyboard.dismiss();
        const turnstileToken = await turnstileService.consume();

        // Remove the old dobDay/dobMonth/dobYear/dobSet logic and replace with:
        const dobString = dobDate
          ? `${String(dobDate.getDate()).padStart(2, '0')}-${String(
              dobDate.getMonth() + 1,
            ).padStart(2, '0')}-${dobDate.getFullYear()}`
          : undefined;

        await signUp({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: `+${callingCode}${phoneNumber}`,
          password,
          turnstileToken,
          gender: gender || undefined,
          dob: dobString,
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

  const fieldBorderColor = (field: string) => {
    if (fieldErrors[field]) return ERROR_RED;
    if (focusedField === field) return THEME_GREEN;
    return BORDER_COLOR;
  };

  return (
    <View className="flex-1 bg-white">
      <KeyboardAwareScrollView
        enableOnAndroid={true}
        extraScrollHeight={50}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {/* Image header */}
        <View style={{ height: isSmallScreen ? 180 : 220 }} className="w-full">
          <ImageBackground
            source={require('../../../assets/images/texture.webp')}
            className="flex-1 w-full"
            resizeMode="cover"
          />
        </View>

        {/* Sheet */}
        <View
          className="bg-white -mt-12 rounded-t-[40px]"
          style={{
            paddingHorizontal: isSmallScreen ? 22 : 28,
            paddingTop: isSmallScreen ? 22 : 28,
            paddingBottom: 40,
          }}
        >
          {/* Back */}
          <TouchableOpacity
            testID="register-back"
            onPress={handleBack}
            className="flex-row items-center"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{
              alignSelf: 'flex-start',
              marginBottom: isSmallScreen ? 18 : 22,
            }}
          >
            <Feather name="arrow-left" size={16} color={TEXT_DARK} />
            <Text
              variant="regular"
              style={{ marginLeft: 8, fontSize: 13, color: TEXT_DARK }}
            >
              Back to login
            </Text>
          </TouchableOpacity>

          {/* Title */}
          <Text
            variant="semibold"
            className="text-center"
            style={{
              fontSize: isSmallScreen ? 28 : 34,
              color: THEME_GREEN,
              marginBottom: isSmallScreen ? 20 : 28,
            }}
          >
            Register
          </Text>

          {/* ─── Name ─── */}
          <View>
            <View
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: fieldBorderColor('name'),
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
              }}
            >
              <Feather name="user" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Name"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  clearFieldError('name');
                }}
                editable={!isSubmitting}
                autoCapitalize="words"
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.name ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: ERROR_RED,
                    paddingHorizontal: 20,
                  }}
                >
                  {fieldErrors.name}
                </Text>
              ) : null}
            </View>
          </View>

          {/* ─── Email ─── */}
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
              <Feather name="mail" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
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
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.email ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: ERROR_RED,
                    paddingHorizontal: 20,
                  }}
                >
                  {fieldErrors.email}
                </Text>
              ) : null}
            </View>
          </View>

          {/* ─── Phone ─── */}
          <View>
            <View
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: fieldBorderColor('phone'),
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingLeft: 6,
                paddingRight: 20,
              }}
            >
              {/* Country selector */}
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setShowCountryPicker(true);
                }}
                activeOpacity={0.7}
                disabled={isSubmitting}
                style={{
                  height: INPUT_HEIGHT - 8,
                  paddingHorizontal: 10,
                  borderRadius: (INPUT_HEIGHT - 8) / 2,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Text
                  variant="medium"
                  style={{ fontSize: 14, color: TEXT_DARK, marginRight: 4 }}
                >
                  +{callingCode}
                </Text>
                <Feather name="chevron-down" size={14} color={TEXT_LIGHT_GRAY} />
              </TouchableOpacity>

              {/* Divider */}
              <View
                style={{
                  width: 1,
                  height: 22,
                  backgroundColor: BORDER_COLOR,
                  marginHorizontal: 8,
                }}
              />

              {/* Phone input */}
              <TextInput
                style={{
                  flex: 1,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Phone number"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={(v) => {
                  // Keep only digits — country code is separate
                  const digits = v.replace(/\D/g, '');
                  setPhoneNumber(digits);
                  clearFieldError('phone');
                }}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
            </View>

            {/* Error slot */}
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.phone ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: ERROR_RED,
                    paddingHorizontal: 20,
                  }}
                >
                  {fieldErrors.phone}
                </Text>
              ) : null}
            </View>

            {/* Country picker modal */}
            <CountryPicker
              visible={showCountryPicker}
              onClose={() => setShowCountryPicker(false)}
              onSelect={(country: Country) => {
                setCountryCode(country.cca2);
                setCallingCode(country.callingCode[0]);
                setShowCountryPicker(false);
                clearFieldError('phone');
              }}
              withFilter
              withFlag
              withCallingCode
              withEmoji
              countryCode={countryCode}
              theme={{
                backgroundColor: '#FFFFFF',
                onBackgroundTextColor: TEXT_DARK,
              }}
            />
          </View>

          {/* ─── Gender chips ─── */}
          <View style={{ marginBottom: 12 }}>
            <Text
              variant="regular"
              style={{
                fontSize: 12,
                color: TEXT_LIGHT_GRAY,
                marginBottom: 8,
                marginLeft: 4,
              }}
            >
              Gender
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {GENDERS.map((g) => {
                const active = gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(active ? '' : g)}
                    activeOpacity={0.85}
                    disabled={isSubmitting}
                    style={{
                      flex: 1,
                      height: CHIP_HEIGHT,
                      borderRadius: CHIP_HEIGHT / 2,
                      borderWidth: 1,
                      borderColor: active ? THEME_GREEN : BORDER_COLOR,
                      backgroundColor: active ? THEME_GREEN : '#FFFFFF',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      variant={active ? 'semibold' : 'regular'}
                      style={{
                        fontSize: 13,
                        color: active ? '#FFFFFF' : TEXT_DARK,
                      }}
                    >
                      {GENDER_LABELS[g]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ─── DOB pressable ─── */}
          <View>
            <Text
              variant="regular"
              style={{
                fontSize: 12,
                color: TEXT_LIGHT_GRAY,
                marginBottom: 8,
                marginLeft: 4,
              }}
            >
              Date of Birth
            </Text>

            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                setShowDobPicker(true);
              }}
              activeOpacity={0.7}
              disabled={isSubmitting}
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: BORDER_COLOR,
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
              }}
            >
              <Feather name="calendar" size={18} color={TEXT_LIGHT_GRAY} />
              <Text
                variant="regular"
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: dobDate ? TEXT_DARK : TEXT_LIGHT_GRAY,
                }}
              >
                {dobDate
                  ? `${String(dobDate.getDate()).padStart(2, '0')}-${String(
                      dobDate.getMonth() + 1,
                    ).padStart(2, '0')}-${dobDate.getFullYear()}`
                  : 'Select date'}
              </Text>
              {dobDate ? (
                <TouchableOpacity
                  onPress={() => setDobDate(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={16} color={TEXT_LIGHT_GRAY} />
                </TouchableOpacity>
              ) : (
                <Feather name="chevron-down" size={18} color={TEXT_LIGHT_GRAY} />
              )}
            </TouchableOpacity>
            <View style={{ height: ERROR_SLOT }} />

            {/* Picker — Android shows a dialog, iOS shows an inline wheel */}
            {showDobPicker && (
              <View>
                {Platform.OS === 'ios' && (
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'flex-end',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                    }}
                  >
                    <TouchableOpacity onPress={() => setShowDobPicker(false)}>
                      <Text
                        variant="semibold"
                        style={{ color: THEME_GREEN, fontSize: 15 }}
                      >
                        Done
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
                <DateTimePicker
                  value={dobDate ?? new Date(CURRENT_YEAR - 25, 0, 1)}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                  maximumDate={MAX_DOB_DATE}
                  minimumDate={MIN_DOB_DATE}
                  onValueChange={onDobValueChange}
                  onDismiss={onDobDismiss}
                  themeVariant="light"
                />
              </View>
            )}
          </View>


          {/* ─── Password ─── */}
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
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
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
                onPress={() => setPasswordVisible((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name={passwordVisible ? 'eye' : 'eye-off'}
                  size={18}
                  color={TEXT_LIGHT_GRAY}
                />
              </TouchableOpacity>
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.password ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: ERROR_RED,
                    paddingHorizontal: 20,
                  }}
                >
                  {fieldErrors.password}
                </Text>
              ) : null}
            </View>
          </View>

          {/* ─── Confirm Password ─── */}
          <View>
            <View
              style={{
                height: INPUT_HEIGHT,
                borderWidth: 1,
                borderColor: fieldBorderColor('confirmPassword'),
                borderRadius: INPUT_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 20,
              }}
            >
              <Feather name="lock" size={18} color={TEXT_LIGHT_GRAY} />
              <TextInput
                style={{
                  flex: 1,
                  marginLeft: 12,
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 0,
                }}
                placeholder="Confirm Password"
                placeholderTextColor={TEXT_LIGHT_GRAY}
                secureTextEntry={!confirmVisible}
                value={confirmPassword}
                onChangeText={(v) => {
                  setConfirmPassword(v);
                  clearFieldError('confirmPassword');
                }}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('confirmPassword')}
                onBlur={() => setFocusedField(null)}
                selectionColor={THEME_GREEN}
              />
              <TouchableOpacity
                onPress={() => setConfirmVisible((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather
                  name={confirmVisible ? 'eye' : 'eye-off'}
                  size={18}
                  color={TEXT_LIGHT_GRAY}
                />
              </TouchableOpacity>
            </View>
            <View style={{ height: ERROR_SLOT, justifyContent: 'center' }}>
              {fieldErrors.confirmPassword ? (
                <Text
                  variant="regular"
                  style={{
                    fontSize: 11,
                    color: ERROR_RED,
                    paddingHorizontal: 20,
                  }}
                >
                  {fieldErrors.confirmPassword}
                </Text>
              ) : null}
            </View>
          </View>

          {/* ─── Form error slot ─── */}
          <View
            style={{
              height: FORM_ERROR_SLOT,
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 6,
            }}
          >
            {formError ? (
              <Text
                variant="regular"
                style={{
                  fontSize: 12,
                  color: ERROR_RED,
                  textAlign: 'center',
                }}
              >
                {formError}
              </Text>
            ) : null}
          </View>

          {/* ─── Submit ─── */}
          <TouchableOpacity
            testID="register-submit"
            onPress={handleSignUp}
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
              marginTop: 8,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                variant="semibold"
                style={{ color: '#FFFFFF', fontSize: 16, letterSpacing: 0.3 }}
              >
                Sign Up
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default RegisterScreen;
