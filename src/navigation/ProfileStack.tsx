// src/navigation/HomeStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileStackParamList } from './types';

import ProfileScreen from '../screens/main/profile/ProfileScreen';
import SettingsScreen from '../screens/main/profile/SettingsScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import QuranReaderScreen from '../screens/main/home/quran/QuranReaderScreen';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="ProfileMain"
        component={ProfileScreen}
      />

      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
      />
      <Stack.Screen
        name="OtpVerification"
        component={OtpScreen}
      />
      <Stack.Screen
        name="QuranReader"
        component={QuranReaderScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
