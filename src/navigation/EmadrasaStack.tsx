import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EmadrasaStackParamList } from './types';

import EmadrasaScreen from '../screens/main/emadrasa/EmadrasaScreen';
import QaStack from './QaStack';

const Stack = createNativeStackNavigator<EmadrasaStackParamList>();

export default function EmadrasaStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="EmadrasaMain" component={EmadrasaScreen} />
      <Stack.Screen name="Qa" component={QaStack} />
    </Stack.Navigator>
  );
}
