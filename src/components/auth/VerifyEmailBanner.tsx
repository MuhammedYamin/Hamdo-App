import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AlertCircle, ChevronRight } from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';


type Props = {
  /** Called when the user taps the banner. Parent handles OTP sending and navigation. */
  onPressVerify?: () => void;
  /** Disables interaction and shows a spinner while sending the OTP */
  isLoading?: boolean;
};

/**
 * Renders only when the user is logged in with an unverified email.
 * Returns null in every other state — safe to mount unconditionally.
 */
export const VerifyEmailBanner: React.FC<Props> = ({ onPressVerify, isLoading = false }) => {
  const { user, isEmailVerified } = useAuth();

  if (!user || isEmailVerified) return null;

  return (
    <TouchableOpacity
      testID="verify-email-banner"
      onPress={onPressVerify}
      disabled={isLoading}
      activeOpacity={0.8}
      className="flex-row items-center bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 mb-6"
    >
      <View className="bg-amber-100 p-2 rounded-xl mr-3">
        <AlertCircle size={18} color="#B45309" />
      </View>

      <View className="flex-1">
        <Text className="text-amber-900 font-bold text-[13px]">
          Verify your email
        </Text>
        <Text className="text-amber-700/80 text-[11px] mt-0.5">
          Unlock likes, bookmarks and more
        </Text>
      </View>

      {isLoading ? (
        <ActivityIndicator testID="banner-spinner" size="small" color="#B45309" />
      ) : (
        <ChevronRight testID="banner-chevron" size={16} color="#B45309" strokeWidth={3} />
      )}
    </TouchableOpacity>
  );
};
