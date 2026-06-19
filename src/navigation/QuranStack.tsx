import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QuranStackParamList } from './types';

// Import your sub-screens
import QuranHomeScreen from '../screens/main/home/quran/QuranHomeScreen';

const Stack = createNativeStackNavigator<QuranStackParamList>();

export default function QuranStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false, // We keep it false since you handle your headers gracefully or via NativeWind layouts
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="QuranHome" component={QuranHomeScreen} />
    </Stack.Navigator>
  );
}