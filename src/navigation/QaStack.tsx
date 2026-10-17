import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QaStackParamList } from './types';

import QaHomeScreen from '../screens/main/emadrasa/qa/QaHomeScreen';
import QaAskScreen from '../screens/main/emadrasa/qa/QaAskScreen';
import QaQuestionDetailScreen from '../screens/main/emadrasa/qa/QaQuestionDetailScreen';
import QaAnswerComposerScreen from '../screens/main/emadrasa/qa/QaAnswerComposerScreen';

const Stack = createNativeStackNavigator<QaStackParamList>();

export default function QaStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="QaHome" component={QaHomeScreen} />
      <Stack.Screen name="QaAsk" component={QaAskScreen} />
      <Stack.Screen name="QaQuestionDetail" component={QaQuestionDetailScreen} />
      <Stack.Screen name="QaAnswerComposer" component={QaAnswerComposerScreen} />
    </Stack.Navigator>
  );
}
