import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { KitabStackParamList } from './types';

import KitabHomeScreen from '../screens/main/home/kitab/KitabHomeScreen';
import { KitabReaderScreen } from '../screens/main/home/kitab/KitabReaderScreen';
import KitabListScreen from '../screens/main/home/kitab/KitabListScreen';


const Stack = createNativeStackNavigator<KitabStackParamList>();

export default function KitabStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="KitabHome" component={KitabHomeScreen} />
      <Stack.Screen name= "KitabList" component={KitabListScreen} />
       <Stack.Screen name="KitabReader" component={KitabReaderScreen} />
    </Stack.Navigator>
  );
}
