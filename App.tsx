import "./global.css";
import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, AppState, useColorScheme, Animated, Image  } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { navigationRef } from './src/utils/navigationService';
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { enableFreeze } from 'react-native-screens';
import { SafeAreaProvider, useSafeAreaInsets, initialWindowMetrics } from "react-native-safe-area-context";
import notifee, { EventType } from '@notifee/react-native';
import {
  ACTION_STOP_AZAN,
  ACTION_SNOOZE,
  snoozePrayerFromNotification,
} from './src/services/prayerNotificationService';
import { playAzan, stopAzan } from './src/services/azanPlayer';
  import TrackPlayer, { State } from 'react-native-track-player';
import { LinearGradient } from 'react-native-linear-gradient';

import AuthNavigator from "./src/navigation/AuthStack";
import TabNavigator from "./src/navigation/MainStack";
import { AuthProvider } from "./src/context/AuthContext";
import { useAuth } from "./src/hooks/useAuth";
import { TurnstileProvider } from "./src/components/auth/TurnstileProvider";
import { mmkvPersister } from './src/api/persister';
import { quranDbService } from './src/services/quranDbService';
import { setupTrackPlayer } from './src/services/audioService';
import { AudioProvider } from "./src/context/AudioContext";
import { navigateToAudioPlayer } from './src/utils/navigationService';
import Text from './src/components/TextWrapper';
import { SplashDots } from './src/components/SplashDots';
import { PrayerProvider } from './src/context/PrayerContext';
import { recordActivity } from './src/services/profile/streak';

enableFreeze(true);

const Stack = createNativeStackNavigator();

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
              const surah = (track as any)?.surah;
              // Only navigate when we have a REAL SurahPageInfo object
              if (surah && typeof surah === 'object' && typeof surah.number === 'number') {
                navigateToAudioPlayer(surah, (track as any)?.reciter);
              } else {
                console.log('[NotificationNav] Skipping nav — stale/empty track');
              }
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

function useForegroundPrayerNotifications() {
  useEffect(() => {
    return notifee.onForegroundEvent(async ({ type, detail }) => {
      const data = detail.notification?.data as Record<string, any> | undefined;
      const actionId = detail.pressAction?.id;

      if (
        type === EventType.DELIVERED &&
        data?.playAzan === 'true' &&
        data?.sound
      ) {
        try {
          await playAzan(data.sound as 'makkah' | 'madinah');
        } catch (err) {
          console.error('[FG] Azan play failed:', err);
        }
        return;
      }

      if (type === EventType.ACTION_PRESS) {
        if (actionId === ACTION_STOP_AZAN) {
          await stopAzan().catch((e) =>
            console.error('[FG] Stop azan failed:', e),
          );
          if (detail.notification?.id) {
            await notifee.cancelNotification(detail.notification.id);
          }
          return;
        }
        if (actionId === ACTION_SNOOZE && data) {
          await snoozePrayerFromNotification(data).catch((e) =>
            console.error('[FG] Snooze failed:', e),
          );
          if (detail.notification?.id) {
            await notifee.cancelNotification(detail.notification.id);
          }
          return;
        }
      }
    });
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

function AppContent() {
  const { status } = useAuth();
  useNotificationNavigation();
  useForegroundPrayerNotifications();

  const isAuthenticated = status === 'authenticated';

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'none',        // ← no transition animation
          animationTypeForReplace: 'push',  // ← replaces cleanly, no cross-fade
        }}
      >
        {isAuthenticated ? (
          <Stack.Screen
            key="main"
            name="MainTabs"
            component={TabNavigator}
          />
        ) : (
          <Stack.Screen
            key="auth"
            name="AuthFlow"
            component={AuthNavigator}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function AppShell() {
  const { status } = useAuth();
  const [isDbReady, setIsDbReady] = useState(false);
  const [splashMounted, setSplashMounted] = useState(true);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const splashFadeAnim = useRef(new Animated.Value(1)).current;

  // Intro animations — unchanged
  useEffect(() => {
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
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Data engine bootstrap — fade has been REMOVED from here.
  useEffect(() => {
    const bootstrapDataEngine = async () => {
      try {
        const minDelayPromise = new Promise<void>((resolve) => {
          setTimeout(resolve, 1300);
        });
        await Promise.all([
          quranDbService.initializeDatabase(),
          setupTrackPlayer(),
          minDelayPromise,
        ]);
      } catch (error) {
        console.error('[Root App] Boot error:', error);
      } finally {
        setIsDbReady(true);
      }
    };
    bootstrapDataEngine();
  }, []);

  // Splash fade — gates on BOTH db ready AND auth bootstrap settled.
  // Prevents the "flash of login screen" when a valid session is being
  // restored from Keychain.
  useEffect(() => {
    if (!isDbReady) return;
    if (status === 'booting') return;

    Animated.timing(splashFadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setSplashMounted(false));
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDbReady, status]);

  useEffect(() => {
      if (status === 'authenticated') {
        recordActivity();
      }
    }, [status]);

  const bootComplete = isDbReady && status !== 'booting';
  return (
    <View style={{ flex: 1 }}>
      <GlobalContainer>
        <AppContent />
      </GlobalContainer>
      {splashMounted && (
        <Animated.View
          pointerEvents={bootComplete ? 'none' : 'auto'}
          style={[
            StyleSheet.absoluteFillObject,
            { opacity: splashFadeAnim, zIndex: 999 },
          ]}
        >
          <View
            style={[
              styles.gateContainer,
              { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
            ]}
          >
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
              <View style={styles.iconShadow}>
                <View style={styles.iconCircle}>
                  <Image
                    source={require('./assets/images/icons/app_icon.png')}
                    style={styles.splashIcon}
                    resizeMode="cover"
                  />
                </View>
              </View>

              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#FFFFFF' : '#065F46' },
                ]}
              >
                Hamdoo
              </Text>

              <Text
                style={[
                  styles.subtitleText,
                  {
                    color: isDark
                      ? 'rgba(167, 243, 208, 0.85)'
                      : '#047857',
                  },
                ]}
              >
                Faith. Guidance. Peace.
              </Text>

              <View style={{ marginTop: 40 }}>
                <SplashDots
                  color={isDark ? '#A7F3D0' : '#059669'}
                  dotSize={9}
                  gap={10}
                />
              </View>
            </Animated.View>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: mmkvPersister }}
        >
          <AuthProvider>
            <TurnstileProvider>
              <AudioProvider>
                <PrayerProvider>
                  <AppShell />
                </PrayerProvider>
              </AudioProvider>
            </TurnstileProvider>
          </AuthProvider>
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
    justifyContent: 'center',
    paddingVertical: 64,
  },
  centerBlock: {
    alignItems: 'center',
  },
  iconShadow: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },

  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },

  splashIcon: {
    width: '100%',
    height: '100%',
  },


  titleText: {
    fontFamily:'Cinzel-Bold',
    fontSize: 34,
    letterSpacing: 1,
    marginTop: 28,
    textAlign: 'center',
  },

  subtitleText: {
    fontFamily:'Cinzel-Bold',
    fontSize: 13,
    letterSpacing: 1.5,
    marginTop: 8,
    textAlign: 'center',
    opacity: 0.9,
  },
  statusText: {
    fontSize: 12,
    letterSpacing: 1,
    textAlign: 'center',
    fontWeight: '500',
  },
});
