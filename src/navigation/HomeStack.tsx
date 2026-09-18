// src/navigation/HomeStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeStackParamList } from './types';

import HomeScreen from '../screens/main/home/HomeScreen';
import PrayerScreen from '../screens/main/home/PrayerScreen';
import CounterScreen from '../screens/main/home/CounterScreen';
import CalenderScreen from '../screens/main/home/CalenderScreen';
import QiblaScreen from '../screens/main/home/QiblaScreen';
import QuranStack from './QuranStack';
import KitabStack from './KitabStack';
import IlmStack from './IlmStack';


const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        animation: 'slide_from_right',
        orientation: 'portrait',
      }}
    >
      <Stack.Screen
        name="HomeMain"
        component={HomeScreen}
      />

      <Stack.Screen
        name="Prayer"
        component={PrayerScreen}
      />

      <Stack.Screen
        name="Counter"
        component={CounterScreen}
      />

      <Stack.Screen
        name="Calender"
        component={CalenderScreen}
      />

      <Stack.Screen
        name="Qibla"
        component={QiblaScreen}
      />

      <Stack.Screen
        name="Quran"
        component={QuranStack}
      />

      <Stack.Screen
        name="Kitab"
        component={KitabStack}
      />

      <Stack.Screen
        name="Ilm"
        component={IlmStack}
      />

    </Stack.Navigator>
  );
}
