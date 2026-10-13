// src/navigation/HomeStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileStackParamList } from './types';

import ProfileScreen from '../screens/main/profile/ProfileScreen';
import SettingsScreen from '../screens/main/profile/SettingsScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import QuranReaderScreen from '../screens/main/home/quran/QuranReaderScreen';
import { KitabReaderScreen } from '../screens/main/home/kitab/KitabReaderScreen';
import KhatamScreen from '../screens/main/profile/KhatamScreen';
import EditProfileScreen from '../screens/main/profile/EditProfileScreen';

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
      <Stack.Screen
        name="KitabReader"
        component={KitabReaderScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Khatam"
        component={KhatamScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ headerShown: false, animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
}
