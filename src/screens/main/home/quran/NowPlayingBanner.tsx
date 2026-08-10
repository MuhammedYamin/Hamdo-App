import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

interface NowPlayingBannerProps {
  currentlyPlayingSurah: any;
  selectedReciter: any;
  isPlaying: boolean;
  triggerHaptic: () => void;
  togglePlayPause: () => void;
  handleStopAudio: () => void;
  navigation: any;
}

export const NowPlayingBanner: React.FC<NowPlayingBannerProps> = ({
  currentlyPlayingSurah,
  selectedReciter,
  isPlaying,
  triggerHaptic,
  togglePlayPause,
  handleStopAudio,
  navigation,
}) => {
  // Animated value tracking position: -80 means shifted UP (off screen or hidden top)
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  // Holds local reference to surah data during slide-up exit transition
  const [activeSurah, setActiveSurah] = useState(currentlyPlayingSurah);
  const [shouldRender, setShouldRender] = useState(Boolean(currentlyPlayingSurah));

  useEffect(() => {
    if (currentlyPlayingSurah) {
      setActiveSurah(currentlyPlayingSurah);
      setShouldRender(true);

      // 🟢 Slide DOWN from Top & Fade IN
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
      // 🔴 Slide UP to Top & Fade OUT before unmounting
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
  }, [currentlyPlayingSurah]);

  if (!shouldRender || !activeSurah) return null;

  return (
    <Animated.View
      style={{
        transform: [{ translateY }],
        opacity,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          triggerHaptic();
          navigation.navigate('AudioPlayer', {
            surah: activeSurah,
            reciter: selectedReciter,
          });
        }}
        className="mx-4 my-2 flex-row items-center justify-between rounded-2xl bg-emerald-700 px-4 py-3 shadow-md shadow-emerald-700/25 elevation-5"
      >
        <View className="mr-3 flex-1 flex-row items-center">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <MaterialCommunityIcons name="music-note" size={22} color="#FFFFFF" />
          </View>

          <View className="flex-1">
            <Text className="text-[10px] font-bold tracking-wider text-white/75 uppercase">
              NOW PLAYING
            </Text>

            <Text numberOfLines={1} className="mt-0.5 text-base font-bold text-white">
              {activeSurah.nameTransliterated ||
                activeSurah.nameArabic ||
                `Surah ${activeSurah.number}`}
            </Text>

            <Text numberOfLines={1} className="mt-0.5 text-xs text-white/85">
              {selectedReciter?.name || 'Reciter'} • Surah {activeSurah.number}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={(e) => {
              e.stopPropagation();
              togglePlayPause();
            }}
            className="h-10 w-10 items-center justify-center rounded-full bg-white"
          >
            <MaterialCommunityIcons
              name={isPlaying ? 'pause' : 'play'}
              size={22}
              color="#047857"
              style={{ marginLeft: isPlaying ? 0 : 2 }}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={(e) => {
              e.stopPropagation();
              handleStopAudio();
            }}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/20 ml-1"
          >
            <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};
