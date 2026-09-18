import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { IlmStackParamList } from './types';

import IlmHomeScreen from '../screens/main/home/ilm/IlmHomeScreen';
import  IlmReaderScreen  from '../screens/main/home/ilm/IlmReaderScreen';



const Stack = createNativeStackNavigator<IlmStackParamList>();

export default function IlmStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        orientation: 'portrait',
      }}
    >
      <Stack.Screen name="IlmHome" component={IlmHomeScreen} />
      <Stack.Screen name="IlmReader" component={IlmReaderScreen} />
    </Stack.Navigator>
  );
}
