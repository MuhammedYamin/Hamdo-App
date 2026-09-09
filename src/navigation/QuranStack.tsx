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
        orientation: 'portrait',
      }}
    >
      <Stack.Screen name="QuranHome" component={QuranHomeScreen} />
      <Stack.Screen name="QuranReader" component={QuranReaderScreen}
      options={{
                orientation: 'all',
              }}
      />
      <Stack.Screen name="AudioPlayer" component={AudioPlayerScreen}
      options={{
          headerShown: false,
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
    </Stack.Navigator>
  );
}
