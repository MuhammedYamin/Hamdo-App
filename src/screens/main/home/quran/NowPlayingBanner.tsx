import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TrackPlayer, { useIsPlaying, useActiveTrack } from 'react-native-track-player';

import { useAudioContext } from '../../../../context/AudioContext';

interface NowPlayingBannerProps {
  navigation: any;
  triggerHaptic?: () => void;
}

// Visualizer animation bar component
const AudioVisualizer: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
  const bar1 = useRef(new Animated.Value(0.3)).current;
  const bar2 = useRef(new Animated.Value(0.8)).current;
  const bar3 = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;

    if (isPlaying) {
      const createLoop = (animVar: Animated.Value, min: number, max: number, duration: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(animVar, {
              toValue: max,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(animVar, {
              toValue: min,
              duration,
              useNativeDriver: true,
            }),
          ])
        );
      };

      animation = Animated.parallel([
        createLoop(bar1, 0.2, 1.0, 400),
        createLoop(bar2, 0.3, 0.9, 320),
        createLoop(bar3, 0.1, 0.8, 480),
      ]);

      animation.start();
    } else {
      Animated.parallel([
        Animated.timing(bar1, { toValue: 0.3, duration: 200, useNativeDriver: true }),
        Animated.timing(bar2, { toValue: 0.5, duration: 200, useNativeDriver: true }),
        Animated.timing(bar3, { toValue: 0.3, duration: 200, useNativeDriver: true }),
      ]).start();
    }

    return () => {
      animation?.stop();
    };
  }, [isPlaying, bar1, bar2, bar3]);

  return (
    <View className="h-10 w-10 items-center justify-center rounded-2xl bg-emerald-800/10 border border-emerald-800/20 flex-row space-x-1 px-2">
      <Animated.View
        style={{ transform: [{ scaleY: bar1 }] }}
        className="w-1 h-5 bg-emerald-700 rounded-full"
      />
      <Animated.View
        style={{ transform: [{ scaleY: bar2 }] }}
        className="w-1 h-5 bg-emerald-800 rounded-full"
      />
      <Animated.View
        style={{ transform: [{ scaleY: bar3 }] }}
        className="w-1 h-5 bg-emerald-700 rounded-full"
      />
    </View>
  );
};

export const NowPlayingBanner: React.FC<NowPlayingBannerProps> = React.memo(({
  navigation,
  triggerHaptic,
}) => {
  const { currentlyPlayingSurah, selectedReciter, setCurrentlyPlayingSurah } = useAudioContext();
  const { playing: isPlaying } = useIsPlaying();
  const activeTrack = useActiveTrack();

  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  // Prioritize activeTrack metadata over context for instant UI synchronization
  const effectiveSurah = (activeTrack?.surah as typeof currentlyPlayingSurah) || currentlyPlayingSurah;
  const effectiveReciter = (activeTrack?.reciter as typeof selectedReciter) || selectedReciter;

  const [activeSurah, setActiveSurah] = useState(effectiveSurah);
  const [shouldRender, setShouldRender] = useState(Boolean(effectiveSurah));

  useEffect(() => {
    if (effectiveSurah) {
      setActiveSurah(effectiveSurah);
      setShouldRender(true);

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (shouldRender) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -80,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShouldRender(false);
      });
    }
  }, [effectiveSurah, shouldRender, opacity, translateY]);

  const togglePlayPause = useCallback(async () => {
    triggerHaptic?.();
    if (isPlaying) {
      await TrackPlayer.pause();
    } else {
      await TrackPlayer.play();
    }
  }, [isPlaying, triggerHaptic]);

  const handleStopAudio = useCallback(async () => {
    triggerHaptic?.();
    await TrackPlayer.reset();
    setCurrentlyPlayingSurah(null);
  }, [setCurrentlyPlayingSurah, triggerHaptic]);

  // Precise resolver for Reciter name based on your Reciter interface
  const getReciterDisplayName = (): string => {
      if (activeTrack?.artist) {
        return activeTrack.artist;
      }
      if (effectiveReciter && typeof effectiveReciter === 'object' && effectiveReciter.name) {
        return effectiveReciter.name;
      }
      if (typeof effectiveReciter === 'string') {
        return effectiveReciter;
      }
      return 'Reciter';
    };


  if (!shouldRender || !activeSurah) return null;

  return (
    <Animated.View style={{ transform: [{ translateY }], opacity }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          triggerHaptic?.();
          navigation.navigate('AudioPlayer', {
            surah: activeSurah,
            reciter: selectedReciter,
          });
        }}
        className="mx-4 my-2 flex-row items-center justify-between rounded-3xl bg-slate-100 border border-slate-300/80 p-3 shadow-lg shadow-slate-900/10 relative overflow-hidden"
      >
        {/* Subtle Slate / Emerald Background Highlights */}
        <View className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-slate-200/60" />
        <View className="absolute -left-8 -bottom-8 h-24 w-24 rounded-full bg-emerald-100/40" />

        <View className="mr-2 flex-1 flex-row items-center">
          <AudioVisualizer isPlaying={Boolean(isPlaying)} />

          <View className="ml-3 flex-1">
            <Text className="text-[10px] font-bold tracking-widest text-emerald-800 uppercase">
              NOW PLAYING
            </Text>

            <Text numberOfLines={1} className="mt-0.5 text-sm font-bold text-slate-900 tracking-wide">
              {activeSurah.nameTransliterated ||
                activeSurah.nameArabic ||
                activeSurah.englishName ||
                `Surah ${activeSurah.number}`}
            </Text>

            {/* Reciter Name Display */}
            <Text numberOfLines={1} className="text-xs font-medium text-slate-500 mt-0.5">
              {getReciterDisplayName()}
            </Text>
          </View>
        </View>

        {/* Action Controls */}
        <View className="flex-row items-center space-x-3.5 pl-2">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={(e) => {
              e.stopPropagation();
              togglePlayPause();
            }}
            className="h-10 w-10 mr-1 items-center justify-center rounded-2xl bg-emerald-700 shadow-md shadow-emerald-700/30 border border-emerald-600"
          >
            <MaterialCommunityIcons
              name={isPlaying ? 'pause' : 'play'}
              size={22}
              color="#FFFFFF"
              style={{ marginLeft: isPlaying ? 0 : 2 }}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={(e) => {
              e.stopPropagation();
              handleStopAudio();
            }}
            className="h-10 w-10 items-center justify-center rounded-2xl bg-slate-200/90 border border-slate-300"
          >
            <MaterialCommunityIcons name="close" size={18} color="#475569" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});
