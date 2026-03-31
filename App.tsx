import "./global.css";
import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthNavigator from "./src/navigation/AuthStack";
import TabNavigator from "./src/navigation/MainStack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';


const Stack = createNativeStackNavigator();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2, // Industry standard: retry failed requests twice
      staleTime: 1000 * 60 * 5, // Data stays "fresh" for 5 minutes
    },
  },
});



export default function App() {
  const isAuthenticated = true;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {isAuthenticated ? (
            <Stack.Screen name="AppMain" component={TabNavigator} />
          ) : (
            <Stack.Screen name="AuthFlow" component={AuthNavigator} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}