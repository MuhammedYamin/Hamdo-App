import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Modal,
  FlatList,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import TrackPlayer, {
  usePlaybackState,
  useProgress,
  useTrackPlayerEvents,
  Event,
  State,
} from 'react-native-track-player';
import { SurahPageInfo, getSurahByNumber } from '../../../../services/surahPageMapping';
import {
  RECITERS,
  Reciter,
  getSurahAudioUrl,
  formatAudioTime,
} from '../../../../utils/quranAudio';
import { setupTrackPlayer } from '../../../../services/audioService';
import {
  getSavedReciterId,
  saveSelectedReciterId,
} from '../../../../utils/storage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type AudioPlayerRouteProp = RouteProp<
  { AudioPlayer: { surah: SurahPageInfo } },
  'AudioPlayer'
>;

export const AudioPlayerScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<AudioPlayerRouteProp>();
  const { surah: initialSurah } = route.params;

  // Active Surah State & Track Switch Ref Lock
  const [currentSurah, setCurrentSurah] = useState<SurahPageInfo>(initialSurah);
  const isChangingTrackRef = useRef(false);

  // Sync state if route params change on re-navigation
  useEffect(() => {
    if (initialSurah && initialSurah.number !== currentSurah.number) {
      setCurrentSurah(initialSurah);
    }
  }, [initialSurah, currentSurah.number]);

  // Track Player Hooks
  const playbackState = usePlaybackState();
  const { position, duration } = useProgress();

  // Selected Reciter (Default: Mishary Rashid Alafasy)
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => {
    const savedId = getSavedReciterId();
    return RECITERS.find((r) => r.id === savedId) || RECITERS[0];
  });
  const [isReciterModalVisible, setIsReciterModalVisible] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState(true);

  // Dynamic Audio URL
  const currentAudioUrl = getSurahAudioUrl(
    currentSurah.number,
    selectedReciter.serverUrl
  );

  const surahFontCode = `surah${String(currentSurah.number).padStart(3, '0')}`;
  const cardSize = SCREEN_WIDTH - 64;

  // Track Player State Handling
  const currentState =
    typeof playbackState === 'object' ? playbackState.state : playbackState;
  const isPlaying = currentState === State.Playing;
  const isBuffering =
    currentState === State.Buffering ||
    currentState === State.Loading ||
    isLoadingTrack;

  const progressRatio = duration > 0 ? position / duration : 0;

  // Playback Control States & Refs
  const [isAutoPlayNext, setIsAutoPlayNext] = useState(true);
  const [isRepeatSurah, setIsRepeatSurah] = useState(false);

  const isAutoPlayNextRef = useRef(isAutoPlayNext);
  const isRepeatSurahRef = useRef(isRepeatSurah);

  useEffect(() => {
    isAutoPlayNextRef.current = isAutoPlayNext;
  }, [isAutoPlayNext]);

  useEffect(() => {
    isRepeatSurahRef.current = isRepeatSurah;
  }, [isRepeatSurah]);

  // Event Listener for Track Completion
  useTrackPlayerEvents([Event.PlaybackQueueEnded], async (event) => {
    if (event.type === Event.PlaybackQueueEnded) {
      if (isRepeatSurahRef.current) {
        await TrackPlayer.seekTo(0);
        await TrackPlayer.play();
      } else if (isAutoPlayNextRef.current) {
        if (currentSurah.number < 114) {
          handleNextSurah();
        }
      }
    }
  });

  useEffect(() => {
    let isMounted = true;

    async function loadAndPlaySurah() {
      try {
        setIsLoadingTrack(true);
        // 1. Initialize player using your audioService setup
        const isReady = await setupTrackPlayer();
        if (!isReady) {
          if (isMounted) setIsLoadingTrack(false);
          return;
        }

        // 2. CHECK IF CURRENTLY PLAYING DISPATCHED TRACK MATCHES
        const currentTrack = await TrackPlayer.getActiveTrack();
        const targetTrackId = `surah-${currentSurah.number}-${selectedReciter.id}`;

        if (currentTrack && currentTrack.id === targetTrackId) {
          // Track is already loaded and playing/paused. Do NOT reset or restart!
          if (isMounted) setIsLoadingTrack(false);
          isChangingTrackRef.current = false;
          return;
        }

        // 3. Clear old queue
        await TrackPlayer.reset();

        // 4. Add surah audio track
        await TrackPlayer.add({
          id: targetTrackId,
          url: currentAudioUrl,
          title: currentSurah.nameTransliterated,
          artist: selectedReciter.name,
          album: `Surah ${currentSurah.number}`,
          surah: currentSurah,
            reciter: selectedReciter,
        });

        // 5. Play track
        await TrackPlayer.play();
      } catch (error) {
        console.error('[AUDIO ERROR] Failed to play track:', error);
      } finally {
        if (isMounted) {
          setIsLoadingTrack(false);
        }
        isChangingTrackRef.current = false;
      }
    }

    loadAndPlaySurah();

    return () => {
      isMounted = false;
    };
  }, [currentSurah, selectedReciter, currentAudioUrl]);

  const togglePlayPause = async () => {
    try {
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        await TrackPlayer.play();
      }
    } catch (err) {
      console.error('[AUDIO ERROR] Play/Pause error:', err);
    }
  };

  const handleScrubberPress = async (event: any) => {
    if (duration <= 0) return;

    const clickX = event.nativeEvent.locationX;
    const barWidth = SCREEN_WIDTH - 48;
    const newRatio = Math.max(0, Math.min(1, clickX / barWidth));
    const targetSeconds = newRatio * duration;

    await TrackPlayer.seekTo(targetSeconds);
  };

  const handleNextSurah = () => {
    if (isChangingTrackRef.current || currentSurah.number >= 114) return;
    isChangingTrackRef.current = true;
    setCurrentSurah(getSurahByNumber(currentSurah.number + 1));
  };

  const handlePreviousSurah = () => {
    if (isChangingTrackRef.current || currentSurah.number <= 1) return;
    isChangingTrackRef.current = true;
    setCurrentSurah(getSurahByNumber(currentSurah.number - 1));
  };

  const toggleAutoPlayNext = () => {
    const nextValue = !isAutoPlayNext;
    setIsAutoPlayNext(nextValue);
    if (nextValue) setIsRepeatSurah(false);
  };

  const toggleRepeatSurah = () => {
    const nextValue = !isRepeatSurah;
    setIsRepeatSurah(nextValue);
    if (nextValue) setIsAutoPlayNext(false);
  };

  return (
    <SafeAreaView
      className="flex-1 bg-emerald-50/60 justify-between"
      edges={['top', 'left', 'right', 'bottom']}
    >
      <StatusBar barStyle="dark-content" />

      {/* 1. Header Bar */}
      <View className="flex-row items-center justify-between px-6 py-2">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="p-1.5"
          activeOpacity={0.7}
        >
          <Icon name="chevron-down" size={28} color="#047857" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-emerald-700 text-[10px] font-bold tracking-widest uppercase">
            Now Playing
          </Text>
          <Text className="text-slate-800 text-sm font-semibold mt-0.5">
            {currentSurah.nameTransliterated}
          </Text>
        </View>

        <View className="w-7" />
      </View>

      {/* 2. Main Calligraphy Card */}
      <View className="items-center justify-center my-2">
        <View
          style={{ width: cardSize, height: cardSize }}
          className="bg-white rounded-[32px] items-center justify-center border border-emerald-100/80 shadow-lg shadow-emerald-900/10 relative overflow-hidden"
        >
          <View
            style={{ width: cardSize * 0.85, height: cardSize * 0.85 }}
            className="absolute rounded-full border border-emerald-100/60"
          />
          <View
            style={{ width: cardSize * 0.6, height: cardSize * 0.6 }}
            className="absolute rounded-full border border-emerald-200/50"
          />

          <Text
            style={{ fontFamily: 'surah_names' }}
            className="text-[92px] text-emerald-800 text-center"
          >
            {surahFontCode}
          </Text>
        </View>
      </View>

      {/* Controls Wrapper */}
      <View className="px-6 mb-2">
        {/* Track Info */}
        <View className="my-2">
          <Text className="text-slate-900 text-2xl font-bold">
            {currentSurah.nameTransliterated}
          </Text>
          <Text className="text-emerald-700 text-sm font-medium mt-1">
            {selectedReciter.name}
          </Text>
        </View>

        {/* Scrubber Bar */}
        <View className="mt-4">
          <TouchableWithoutFeedback onPress={handleScrubberPress}>
            <View className="h-6 justify-center">
              <View className="h-1.5 bg-emerald-200/70 rounded-full relative justify-center">
                <View
                  style={{ width: `${progressRatio * 100}%` }}
                  className="h-full bg-emerald-600 rounded-full"
                />
                <View
                  style={{ left: `${progressRatio * 100}%` }}
                  className="absolute w-3.5 h-3.5 -ml-1.5 rounded-full bg-emerald-700 shadow-sm border-2 border-white"
                />
              </View>
            </View>
          </TouchableWithoutFeedback>

          <View className="flex-row justify-between -mt-1">
            <Text className="text-emerald-800 text-xs font-medium">
              {formatAudioTime(position)}
            </Text>
            <Text className="text-emerald-800 text-xs font-medium">
              {formatAudioTime(duration)}
            </Text>
          </View>
        </View>

        {/* Controls */}
        <View className="flex-row items-center justify-between my-4 px-2">
          {/* Autoplay Next Surah Toggle */}
          <TouchableOpacity
            onPress={toggleAutoPlayNext}
            activeOpacity={0.7}
            className="items-center justify-center p-2"
          >
            <Icon
              name="infinite-outline"
              size={24}
              color={isAutoPlayNext ? '#047857' : '#a7f3d0'}
            />
          </TouchableOpacity>

          {/* Previous Surah Button */}
          <TouchableOpacity
            onPress={handlePreviousSurah}
            disabled={currentSurah.number <= 1}
            activeOpacity={0.7}
          >
            <Icon
              name="play-skip-back"
              size={30}
              color={currentSurah.number <= 1 ? '#a7f3d0' : '#047857'}
            />
          </TouchableOpacity>

          {/* Play / Pause / Loading Button */}
          <TouchableOpacity
            onPress={togglePlayPause}
            disabled={isBuffering}
            activeOpacity={0.8}
            className="w-16 h-16 rounded-full bg-emerald-600 items-center justify-center shadow-lg shadow-emerald-700/30 border border-emerald-500"
          >
            {isBuffering ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Icon
                name={isPlaying ? 'pause' : 'play'}
                size={30}
                color="#FFFFFF"
                style={{ marginLeft: isPlaying ? 0 : 3 }}
              />
            )}
          </TouchableOpacity>

          {/* Next Surah Button */}
          <TouchableOpacity
            onPress={handleNextSurah}
            disabled={currentSurah.number >= 114}
            activeOpacity={0.7}
          >
            <Icon
              name="play-skip-forward"
              size={30}
              color={currentSurah.number >= 114 ? '#a7f3d0' : '#047857'}
            />
          </TouchableOpacity>

          {/* Repeat Same Surah Toggle */}
          <TouchableOpacity
            onPress={toggleRepeatSurah}
            activeOpacity={0.7}
            className="items-center justify-center p-2 relative"
          >
            <Icon
              name="repeat"
              size={22}
              color={isRepeatSurah ? '#047857' : '#a7f3d0'}
            />
            {isRepeatSurah && (
              <View className="absolute -top-0.5 -right-0.5 bg-emerald-700 rounded-full w-3.5 h-3.5 items-center justify-center">
                <Text className="text-[8px] text-white font-bold">1</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Reciter Change Selector */}
      <View className="flex-row items-center justify-center mx-6 py-4 border-t border-emerald-200/50">
        <TouchableOpacity
          onPress={() => setIsReciterModalVisible(true)}
          className="flex-row items-center bg-emerald-100/70 px-4 py-2 rounded-full border border-emerald-200"
          activeOpacity={0.7}
        >
          <Icon name="person-outline" size={18} color="#047857" />
          <Text className="text-emerald-800 text-xs font-semibold ml-2">
            Change Reciter ({selectedReciter.name.split(' ')[0]})
          </Text>
          <Icon name="chevron-up" size={16} color="#047857" className="ml-1" />
        </TouchableOpacity>
      </View>

      {/* Reciter Selector Modal */}
      <Modal
        visible={isReciterModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsReciterModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white rounded-t-[32px] p-6 max-h-[70%]">
            <View className="flex-row items-center justify-between pb-4 border-b border-slate-100">
              <Text className="text-slate-900 text-lg font-bold">
                Select Reciter
              </Text>
              <TouchableOpacity
                onPress={() => setIsReciterModalVisible(false)}
                className="p-1"
              >
                <Icon name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={RECITERS}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedReciter.id;
                return (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedReciter(item);
                      saveSelectedReciterId(item.id);
                      setIsReciterModalVisible(false);
                    }}
                    className={`flex-row items-center justify-between py-3.5 px-3 rounded-xl my-1 ${
                      isSelected ? 'bg-emerald-50 border border-emerald-200' : ''
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected
                          ? 'text-emerald-800 font-bold'
                          : 'text-slate-700 font-medium'
                      }`}
                    >
                      {item.name}
                    </Text>
                    {isSelected && (
                      <Icon name="checkmark-circle" size={20} color="#059669" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};
