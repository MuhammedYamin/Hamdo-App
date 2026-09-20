import React from 'react';
import {
  Text as RNText,
  TextProps,
  StyleProp,
  TextStyle,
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

// ─── Latin font stack ───
const poppinsMap: Record<Variant, string> = {
  regular: 'Poppins-Regular',
  bold: 'Poppins-Bold',
  semibold: 'Poppins-SemiBold',
  medium: 'Poppins-Medium',
  light: 'Poppins-Light',
  thin: 'Poppins-Thin',
  italic: 'Poppins-Italic',
};

// ─── Arabic font stack (Tajawal) ───
const tajawalMap: Record<Variant, string> = {
  regular: 'Tajawal-Regular',
  bold: 'Tajawal-Bold',
  semibold: 'Tajawal-Bold',
  medium: 'Tajawal-Regular',
  light: 'Tajawal-Regular',
  thin: 'Tajawal-Regular',
  italic: 'Tajawal-Regular',
};

// ─── Arabic / Urdu / Persian Unicode range ───
const RTL_CHARS =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

// Majority-based detection — a mostly-English paragraph containing ﷺ
// stays in Poppins; a mostly-Arabic paragraph gets Tajawal + RTL.
function isMostlyArabic(text: string): boolean {
  const stripped = text.replace(/\s+/g, '');
  if (stripped.length === 0) return false;
  const matches = stripped.match(RTL_CHARS);
  const count = matches ? matches.length : 0;
  return count / stripped.length > 0.5;
}

export default function AppText({
  variant = 'regular',
  arabic,
  style,
  children,
  ...props
}: AppTextProps) {
  const isArabic =
    arabic === true ||
    (arabic === undefined &&
      typeof children === 'string' &&
      isMostlyArabic(children));

  const fontFamily = isArabic ? tajawalMap[variant] : poppinsMap[variant];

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
