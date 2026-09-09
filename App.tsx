import "./global.css";
import React, { useEffect, useState, useRef } from "react";
import { View, ActivityIndicator, StyleSheet, Text, Dimensions, AppState, useColorScheme, Animated } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { navigationRef } from './src/utils/navigationService';
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LinearGradient } from 'react-native-linear-gradient';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { enableFreeze } from 'react-native-screens';
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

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
  const isButtonNavigation = insets.bottom > 35;

  return (
    <View
      style={[
        styles.rootContainer,
        { paddingBottom: isButtonNavigation ? insets.bottom : 0 }
      ]}
    >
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
  const [splashMounted, setSplashMounted] = useState(true);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const splashFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance zoom animation
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const bootstrapDataEngine = async () => {
      try {
        console.log('[Root App] Initializing background engines...');
        const minDelayPromise = new Promise<void>((resolve) => {
          setTimeout(resolve, 1500);
        });

        await Promise.all([
          quranDbService.initializeDatabase(),
          setupTrackPlayer(),
          minDelayPromise,
        ]);

        console.log('[Root App] Engines initialized successfully.');
      } catch (error) {
        console.error('[Root App] Boot error:', error);
      } finally {
        setIsDbReady(true);
        Animated.timing(splashFadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setSplashMounted(false);
        });
      }
    };

    bootstrapDataEngine();
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: mmkvPersister }}
        >
          <AudioProvider>
            <View style={{ flex: 1 }}>
              <GlobalContainer>
                <AppContent isAuthenticated={isAuthenticated} />
              </GlobalContainer>

              {splashMounted && (
                <Animated.View
                  pointerEvents={isDbReady ? 'none' : 'auto'}
                  style={[
                    StyleSheet.absoluteFillObject,
                    { opacity: splashFadeAnim, zIndex: 999 }
                  ]}
                >
                  <View style={[styles.gateContainer, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
                    <LinearGradient
                      colors={
                        isDark
                          ? ['#90c292', '#1B5E20', '#132C1D', '#121212']
                          : ['#DCFCE7', '#BBF7D0', '#E2E8F0', '#FFFFFF']
                      }
                      locations={[0, 0.25, 0.55, 0.8]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1.2, y: 0.6 }}
                      style={StyleSheet.absoluteFillObject}
                    />

                    <Animated.View
                      style={[
                        styles.centerBlock,
                        {
                          opacity: opacityAnim,
                          transform: [{ scale: scaleAnim }],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconCircle,
                          isDark ? styles.iconCircleDark : styles.iconCircleLight,
                        ]}
                      >
                        <Icon
                          name="book-open-page-variant"
                          size={54}
                          color={isDark ? '#A7F3D0' : '#059669'}
                          style={styles.iconStyle}
                        />
                      </View>

                      <Text style={[styles.titleText, { color: isDark ? '#FFFFFF' : '#065F46' }]}>
                        HAMDO
                      </Text>
                      <Text style={[styles.subtitleText, { color: isDark ? 'rgba(167, 243, 208, 0.8)' : '#047857' }]}>
                        ISLAMIC LIFESTYLE APP
                      </Text>

                      <View style={styles.loaderWrapper}>
                        <ActivityIndicator size="small" color={isDark ? "#A7F3D0" : "#059669"} />
                      </View>
                    </Animated.View>

                    <Text style={[styles.statusText, { color: isDark ? 'rgba(255, 255, 255, 0.4)' : '#64748B' }]}>
                      Preparing Hamdo...
                    </Text>
                  </View>
                </Animated.View>
              )}
            </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
  },
  centerBlock: {
    alignItems: 'center',
    marginTop: SCREEN_HEIGHT * 0.18,
  },
  iconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconStyle: {
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
  iconCircleDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  iconCircleLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: 'rgba(5, 150, 105, 0.25)',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  titleText: {
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginTop: 24,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 5,
    marginTop: 6,
    textAlign: 'center',
  },
  loaderWrapper: {
    marginTop: 28,
  },
  statusText: {
    fontSize: 12,
    letterSpacing: 1,
    textAlign: 'center',
    fontWeight: '500',
  },
});
