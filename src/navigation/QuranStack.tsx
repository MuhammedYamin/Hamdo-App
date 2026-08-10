import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QuranStackParamList } from './types';

// Import your sub-screens
import QuranHomeScreen from '../screens/main/home/quran/QuranHomeScreen';
import QuranReaderScreen from '../screens/main/home/quran/QuranReaderScreen';
import { AudioPlayerScreen } from '../screens/main/home/quran/AudioPlayerScreen';

const Stack = createNativeStackNavigator<QuranStackParamList>();

export default function QuranStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="QuranHome" component={QuranHomeScreen} />
      <Stack.Screen name="QuranReader" component={QuranReaderScreen} />
      <Stack.Screen name="AudioPlayer" component={AudioPlayerScreen}
      options={{
          headerShown: false,
          presentation: 'fullScreenModal', // Makes it slide up from bottom
          animation: 'slide_from_bottom',  // Explicitly forces bottom-to-top slide
        }}
      />
    </Stack.Navigator>
  );
}
