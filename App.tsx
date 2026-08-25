import "./global.css";
import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet, Text, Dimensions, AppState } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { navigationRef } from './src/utils/navigationService';
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LinearGradient } from 'react-native-linear-gradient';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { enableFreeze } from 'react-native-screens';
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import TrackPlayer, { State } from 'react-native-track-player';

import AuthNavigator from "./src/navigation/AuthStack";
import TabNavigator from "./src/navigation/MainStack";
import { mmkvPersister } from './src/api/persister';
import { quranDbService } from './src/services/quranDbService';
import { setupTrackPlayer } from './src/services/audioService';
import { AudioProvider } from "./src/context/AudioContext";
import { navigateToAudioPlayer } from './src/utils/navigationService';

enableFreeze(false);

const Stack = createNativeStackNavigator();
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24 * 7,
      staleTime: 1000 * 60 * 60 * 24,
      retry: 2,
      networkMode: 'offlineFirst',
    },
  },
});

function useNotificationNavigation() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        try {
          const state = await TrackPlayer.getPlaybackState();
          const currentState = state.state ?? state;

          if (currentState === State.Playing || currentState === State.Paused) {
            const activeIndex = await TrackPlayer.getActiveTrackIndex();
            if (activeIndex !== undefined && activeIndex !== null) {
              const track = await TrackPlayer.getTrack(activeIndex);
              navigateToAudioPlayer(track?.surah, track?.reciter);
            }
          }
        } catch (error) {
          console.log('[NotificationNav] Error handling active state:', error);
        }
      }
    });

    return () => subscription.remove();
  }, []);
}


function GlobalContainer({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.rootContainer, { paddingBottom: insets.bottom }]}>
      {children}
    </View>
  );
}



function AppContent({ isAuthenticated }: { isAuthenticated: boolean }) {
  useNotificationNavigation();

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="MainTabs" component={TabNavigator} />
        ) : (
          <Stack.Screen name="AuthFlow" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const isAuthenticated = true;
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    const bootstrapDataEngine = async () => {
      try {
        console.log('[Root App] Initializing background engines...');

        // Parallel bootstrap: Initialize Quran DB and TrackPlayer concurrently for maximum speed
        await Promise.all([
          quranDbService.initializeDatabase(),
          setupTrackPlayer(),
        ]);

        console.log('[Root App] Engines initialized instantly.');
      } catch (error) {
        console.error('[Root App] Boot error:', error);
      } finally {
        setIsDbReady(true);
      }
    };

    bootstrapDataEngine();
  }, []);

  if (!isDbReady) {
    return (
      <View style={styles.gateContainer}>
        <LinearGradient
          colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
          locations={[0, 0.25, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1.2, y: 0.6 }}
          style={StyleSheet.absoluteFillObject}
        />

        <View style={styles.centerBlock}>
          <View style={styles.spinnerRing}>
            <ActivityIndicator size="large" color="#E0F2FE" />
          </View>
          <Text style={styles.titleText}>HAMDO</Text>
          <Text style={styles.subtitleText}>MUSLIM LIFESTYLE APP</Text>
        </View>

        <Text style={styles.statusText}>Preparing Hamdo...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{ persister: mmkvPersister }}
      >
          <AudioProvider>
            <GlobalContainer>
              <AppContent isAuthenticated={isAuthenticated} />
            </GlobalContainer>
        </AudioProvider>
      </PersistQueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
      flex: 1,
      backgroundColor: '#FFFFFF',
    },
  gateContainer: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
  },
  centerBlock: {
    alignItems: 'center',
    marginTop: SCREEN_HEIGHT * 0.2,
  },
  spinnerRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginTop: 24,
    textAlign: 'center',
  },
  subtitleText: {
    color: 'rgba(167, 243, 208, 0.6)',
    fontSize: 11,
    letterSpacing: 5,
    marginTop: 8,
    textAlign: 'center',
  },
  statusText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
