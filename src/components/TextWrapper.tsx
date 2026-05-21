import React from 'react';
import {
  Text as RNText,
  TextProps,
  StyleProp,
  TextStyle,
  I18nManager,
} from 'react-native';

type Variant =
  | 'regular'
  | 'bold'
  | 'semibold'
  | 'medium'
  | 'light'
  | 'thin'
  | 'italic';

interface AppTextProps extends TextProps {
  variant?: Variant;
  arabic?: boolean;
  style?: StyleProp<TextStyle>;
  className?: string;
}

const poppinsMap: Record<Variant, string> = {
  regular: 'Poppins-Regular',
  bold: 'Poppins-Bold',
  semibold: 'Poppins-SemiBold',
  medium: 'Poppins-Medium',
  light: 'Poppins-Light',
  thin: 'Poppins-Thin',
  italic: 'Poppins-Italic',
};

const rawyMap: Record<Variant, string> = {
  regular: 'VIPRawy-Regular',
  bold: 'VIPRawy-Bold',
  semibold: 'VIPRawy-Bold', // fallback
  medium: 'VIPRawy-Regular',
  light: 'VIPRawy-Thin',
  thin: 'VIPRawy-Thin',
  italic: 'VIPRawy-Regular',
};

export default function AppText({
  variant = 'regular',
  arabic = false,
  style,
  children,
  ...props
}: AppTextProps) {
  const isArabic =
    arabic ||
    (typeof children === 'string' &&
      /[\u0600-\u06FF]/.test(children)); // auto-detect Arabic

  const fontFamily = isArabic
    ? rawyMap[variant]
    : poppinsMap[variant];

  return (
    <RNText
      {...props}
      style={[
        {
          fontFamily,
          writingDirection: isArabic ? 'rtl' : 'ltr',
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}