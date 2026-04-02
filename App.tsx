import "./global.css";
import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthNavigator from "./src/navigation/AuthStack";
import TabNavigator from "./src/navigation/MainStack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { mmkvPersister } from './src/api/persister';


const Stack = createNativeStackNavigator();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24 * 7, // Keep data for 7 days
      staleTime: 1000 * 60 * 60 * 24, // Consider data fresh for 24 hours
      retry: 2, // Retry twice before showing offline status
      networkMode: 'offlineFirst', // CRITICAL: Tells RQ to show cache even if offline
    },
  },
});



export default function App() {
  const isAuthenticated = true;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{ persister: mmkvPersister }}
      >
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {isAuthenticated ? (
              <Stack.Screen name="AppMain" component={TabNavigator} />
            ) : (
              <Stack.Screen name="AuthFlow" component={AuthNavigator} />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}