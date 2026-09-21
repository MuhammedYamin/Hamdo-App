import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Dimensions,
  Animated,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { quranDbService } from '../../../services/quranDbService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function SplashScreen() {
  const navigation = useNavigation();
  const [statusMessage, setStatusMessage] = useState('Preparing Hamdoo...');

  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.03,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.95,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      )
    ]).start();

    runInitialization();
  }, []);

  const runInitialization = async () => {
    try {
      console.log('[Splash] Starting database initialization...');
      await quranDbService.initializeDatabase();
      
      setStatusMessage('Optimizing interface...');
      await new Promise<void>(resolve => setTimeout(resolve, 7000));

      console.log('[Splash] Database ready, forwarding to Main routing stack.');
      
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        })
      );
    } catch (error) {
      console.error('[Splash System Error]', error);
      setStatusMessage('Initialization error. Retrying...');
    }
  };

  return (
    <View style={styles.container}>
      
      <LinearGradient
        colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
        locations={[0, 0.25, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.2, y: 0.6 }}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={{ height: SCREEN_HEIGHT * 0.15 }} />

      <Animated.View style={[styles.centerBlock, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.emblemRing}>
          <ActivityIndicator size="large" color="#E0F2FE" />
        </View>
        
        <Animated.Text style={styles.titleText}>HAMDOO</Animated.Text>
        <Animated.Text style={styles.subtitleText}>ISLAMIC LIFESTYLE APP</Animated.Text>
      </Animated.View>

      <Animated.Text style={[styles.statusText, { opacity: fadeAnim }]}>
        {statusMessage}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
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
    fontWeight: '500',
  },
  statusText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    letterSpacing: 1,
    textAlign: 'center',
  },
});