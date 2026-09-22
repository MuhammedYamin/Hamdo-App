import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  PanResponder,
  Animated,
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
import { isNetworkConnected, showOfflineToast } from '../../../../utils/network';
import { useAudioContext } from '../../../../context/AudioContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DEFAULT_FALLBACK_RECITER =
  RECITERS.find((r) => r.id === 'mishary' || r.name.toLowerCase().includes('mishary')) ||
  RECITERS[0];

type AudioPlayerRouteProp = RouteProp<
  { AudioPlayer: { surah: SurahPageInfo } },
  'AudioPlayer'
>;

// Fast verification with a 5-second timeout to prevent infinite spinning
const verifyAudioUrl = async (
  url: string,
  timeoutMs = 5000,
): Promise<{ ok: boolean; isOffline: boolean }> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { method: 'HEAD', signal: controller.signal });
    clearTimeout(timer);
    return { ok: response.ok, isOffline: false };
  } catch (err: any) {
    clearTimeout(timer);
    const connected = await isNetworkConnected();
    if (!connected || err?.name === 'AbortError') {
      return { ok: false, isOffline: true };
    }
    return { ok: false, isOffline: false };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// OUTER WRAPPER
// Validates route params before mounting the heavy inner component.
// No hooks are called conditionally — the inner component only mounts when
// the params are known-good.
// ─────────────────────────────────────────────────────────────────────────────
export const AudioPlayerScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<AudioPlayerRouteProp>();

  const params = route?.params as any;
  const isValidSurah =
    params?.surah &&
    typeof params.surah === 'object' &&
    typeof params.surah.number === 'number';

  if (!isValidSurah) {
    return (
      <SafeAreaView
        className="flex-1 bg-white items-center justify-center"
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusBar barStyle="dark-content" />
        <Icon name="musical-notes-outline" size={48} color="#cbd5e1" />
        <Text className="text-slate-500 text-base mt-4">Nothing playing</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mt-6 px-6 py-3 bg-emerald-700 rounded-2xl"
          activeOpacity={0.8}
        >
          <Text className="text-white font-semibold">Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return <AudioPlayerScreenInner initialSurah={params.surah} />;
};

// ─────────────────────────────────────────────────────────────────────────────
// INNER SCREEN — all the real logic lives here.
// Guaranteed valid `initialSurah` prop, so no runtime params checks inside.
// ─────────────────────────────────────────────────────────────────────────────
const AudioPlayerScreenInner = ({
  initialSurah,
}: {
  initialSurah: SurahPageInfo;
}) => {
  const navigation = useNavigation();

  const isFallingBackRef = useRef(false);
  const isChangingTrackRef = useRef(false);

  const [currentSurah, setCurrentSurah] = useState<SurahPageInfo>(initialSurah);

  const prevInitialSurahNumberRef = useRef(initialSurah?.number);
  useEffect(() => {
    if (initialSurah && initialSurah.number !== prevInitialSurahNumberRef.current) {
      prevInitialSurahNumberRef.current = initialSurah.number;
      setCurrentSurah(initialSurah);
    }
  }, [initialSurah]);

  const playbackState = usePlaybackState();
  const { position, duration } = useProgress();

  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => {
    const savedId = getSavedReciterId();
    const validReciters = RECITERS.filter((r) => Boolean(r.serverUrl));
    return validReciters.find((r) => r.id === savedId) || DEFAULT_FALLBACK_RECITER;
  });

  const selectedReciterRef = useRef(selectedReciter);
  useEffect(() => {
    selectedReciterRef.current = selectedReciter;
  }, [selectedReciter]);

  const [isReciterModalVisible, setIsReciterModalVisible] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState(true);

  const currentAudioUrl = getSurahAudioUrl(
    currentSurah.number,
    selectedReciter.serverUrl,
  );

  const { setCurrentlyPlayingSurah, setSelectedReciter: setContextReciter } =
    useAudioContext();

  const surahFontCode = `surah${String(currentSurah.number).padStart(3, '0')}`;
  const cardSize = SCREEN_WIDTH - 64;

  const currentState =
    typeof playbackState === 'object' ? playbackState.state : playbackState;
  const isPlaying = currentState === State.Playing;
  const isBuffering =
    currentState === State.Buffering ||
    currentState === State.Loading ||
    isLoadingTrack;

  const progressRatio = duration > 0 ? position / duration : 0;

  const [isAutoPlayNext, setIsAutoPlayNext] = useState(true);
  const [isRepeatSurah, setIsRepeatSurah] = useState(false);

  const isAutoPlayNextRef = useRef(isAutoPlayNext);
  const isRepeatSurahRef = useRef(isRepeatSurah);
  const positionX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    isAutoPlayNextRef.current = isAutoPlayNext;
  }, [isAutoPlayNext]);

  useEffect(() => {
    isRepeatSurahRef.current = isRepeatSurah;
  }, [isRepeatSurah]);

  const handleNextSurah = useCallback(async () => {
    if (isChangingTrackRef.current || currentSurah.number >= 114) return;

    const connected = await isNetworkConnected();
    if (!connected) {
      showOfflineToast('No internet connection.');
      return;
    }

    isChangingTrackRef.current = true;
    const nextSurah = getSurahByNumber(currentSurah.number + 1);
    if (nextSurah) {
      setCurrentSurah(nextSurah);
    } else {
      isChangingTrackRef.current = false;
    }
  }, [currentSurah.number]);

  const handlePreviousSurah = useCallback(async () => {
    if (isChangingTrackRef.current || currentSurah.number <= 1) return;

    const connected = await isNetworkConnected();
    if (!connected) {
      showOfflineToast('No internet connection.');
      return;
    }

    isChangingTrackRef.current = true;
    const prevSurah = getSurahByNumber(currentSurah.number - 1);
    if (prevSurah) {
      setCurrentSurah(prevSurah);
    } else {
      isChangingTrackRef.current = false;
    }
  }, [currentSurah.number]);

  const handleNextRef = useRef(handleNextSurah);
  const handlePrevRef = useRef(handlePreviousSurah);

  const fallbackToDefaultReciter = useCallback(async () => {
    if (isFallingBackRef.current) return;

    const connected = await isNetworkConnected();
    if (!connected) {
      showOfflineToast('No internet connection.');
      return;
    }

    if (selectedReciterRef.current.id === DEFAULT_FALLBACK_RECITER.id) {
      showOfflineToast('Audio unavailable for this Surah at the moment.');
      return;
    }

    isFallingBackRef.current = true;

    try {
      await TrackPlayer.reset();
    } catch (e) {
      console.warn('[AUDIO] Error resetting player during fallback:', e);
    }

    showOfflineToast(
      `Audio unavailable for ${selectedReciterRef.current.name}. Switched to Mishary Alafasy.`,
    );

    setSelectedReciter(DEFAULT_FALLBACK_RECITER);
    saveSelectedReciterId(DEFAULT_FALLBACK_RECITER.id);

    setTimeout(() => {
      isFallingBackRef.current = false;
    }, 1000);
  }, []);

  useTrackPlayerEvents(
    [Event.PlaybackQueueEnded, Event.PlaybackError],
    async (event) => {
      if (event.type === Event.PlaybackQueueEnded) {
        if (isRepeatSurahRef.current) {
          await TrackPlayer.seekTo(0);
          await TrackPlayer.play();
        } else if (isAutoPlayNextRef.current && currentSurah.number < 114) {
          handleNextSurah();
        }
      } else if (event.type === Event.PlaybackError) {
        console.error('[AUDIO ERROR] Playback error event:', event);
        const connected = await isNetworkConnected();

        if (!connected) {
          showOfflineToast('No internet connection.');
          try {
            await TrackPlayer.pause();
          } catch (e) {}
        } else {
          await fallbackToDefaultReciter();
        }
      }
    },
  );

  useEffect(() => {
    handleNextRef.current = handleNextSurah;
    handlePrevRef.current = handlePreviousSurah;
  }, [handleNextSurah, handlePreviousSurah]);

  const loadAndPlaySurah = useCallback(async () => {
    setIsLoadingTrack(true);
    try {
      const connected = await isNetworkConnected();
      if (!connected) {
        showOfflineToast('No internet connection.');
        return;
      }

      const { ok: isUrlValid, isOffline } = await verifyAudioUrl(currentAudioUrl);

      if (isOffline) {
        showOfflineToast('No internet connection.');
        return;
      }

      if (!isUrlValid) {
        console.warn(`[AUDIO] URL unreachable: ${currentAudioUrl}`);
        if (selectedReciter.id !== DEFAULT_FALLBACK_RECITER.id) {
          await fallbackToDefaultReciter();
        } else {
          showOfflineToast('Audio currently unavailable for this Surah.');
        }
        return;
      }

      const isReady = await setupTrackPlayer();
      if (!isReady) return;

      const currentTrack = await TrackPlayer.getActiveTrack();
      const targetTrackId = `surah-${currentSurah.number}-${selectedReciter.id}`;

      if (currentTrack && currentTrack.id === targetTrackId) {
        return;
      }

      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: targetTrackId,
        url: currentAudioUrl,
        title: currentSurah.nameTransliterated,
        artist: selectedReciter.name,
        album: `Surah ${currentSurah.number}`,
        surah: currentSurah,
        reciter: selectedReciter,
      });

      setCurrentlyPlayingSurah(currentSurah);
      if (setContextReciter) {
        setContextReciter(selectedReciter);
      }

      await TrackPlayer.play();
    } catch (error) {
      console.warn('[AUDIO ERROR] Failed to load or play track:', error);
      const connected = await isNetworkConnected();
      if (!connected) {
        showOfflineToast('No internet connection.');
      } else if (selectedReciter.id !== DEFAULT_FALLBACK_RECITER.id) {
        await fallbackToDefaultReciter();
      }
    } finally {
      setIsLoadingTrack(false);
      isChangingTrackRef.current = false;
    }
  }, [
    currentSurah,
    selectedReciter,
    currentAudioUrl,
    fallbackToDefaultReciter,
    setContextReciter,
    setCurrentlyPlayingSurah,
  ]);

  useEffect(() => {
    loadAndPlaySurah();
  }, [loadAndPlaySurah]);

  const togglePlayPause = async () => {
    try {
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        const connected = await isNetworkConnected();
        if (!connected) {
          showOfflineToast('No internet connection.');
          return;
        }

        const currentTrack = await TrackPlayer.getActiveTrack();
        const targetTrackId = `surah-${currentSurah.number}-${selectedReciter.id}`;

        if (!currentTrack || currentTrack.id !== targetTrackId) {
          await loadAndPlaySurah();
          return;
        }

        const { position: currentPos, duration: currentDur } =
          await TrackPlayer.getProgress();

        if (
          currentState === State.Ended ||
          currentState === State.Stopped ||
          (currentDur > 0 && currentPos >= currentDur - 0.5)
        ) {
          await TrackPlayer.seekTo(0);
        }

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

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 30;
      },
      onPanResponderMove: (_, gestureState) => {
        positionX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        const swipeThreshold = SCREEN_WIDTH * 0.25;

        if (gestureState.dx < -swipeThreshold && currentSurah.number < 114) {
          Animated.timing(positionX, {
            toValue: -SCREEN_WIDTH,
            duration: 160,
            useNativeDriver: true,
          }).start(() => {
            handleNextRef.current();
            positionX.setValue(0);
          });
        } else if (gestureState.dx > swipeThreshold && currentSurah.number > 1) {
          Animated.timing(positionX, {
            toValue: SCREEN_WIDTH,
            duration: 160,
            useNativeDriver: true,
          }).start(() => {
            handlePrevRef.current();
            positionX.setValue(0);
          });
        } else {
          Animated.spring(positionX, {
            toValue: 0,
            friction: 7,
            tension: 50,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const cardOpacity = positionX.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.8, 0, SCREEN_WIDTH * 0.8],
    outputRange: [0.4, 1, 0.4],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView
      className="flex-1 bg-white justify-between"
      edges={['top', 'left', 'right', 'bottom']}
    >
      <StatusBar barStyle="dark-content" />

      {/* Header */}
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

      {/* Card */}
      <View className="items-center justify-center my-3">
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            width: cardSize,
            height: cardSize,
            transform: [{ translateX: positionX }],
            opacity: cardOpacity,
          }}
          className="bg-emerald-900 rounded-[36px] items-center justify-between p-6 shadow-2xl shadow-emerald-950/40 relative overflow-hidden border border-emerald-700/40"
        >
          <View className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-emerald-800/30 border border-emerald-600/20" />
          <View className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-emerald-800/20 border border-emerald-600/10" />

          <View className="w-full flex-row items-center justify-between z-10">
            <View className="bg-emerald-800/80 px-3 py-1 rounded-full border border-emerald-600/40 flex-row items-center">
              <Text className="text-emerald-300 text-[11px] font-bold tracking-wider">
                SURAH {currentSurah.number}
              </Text>
            </View>

            <View className="bg-emerald-950/70 px-3 py-1 rounded-full border border-emerald-700/40 flex-row items-center">
              <Icon name="mic-outline" size={12} color="#fcd34d" />
              <Text
                className="text-amber-300/90 text-[10px] font-semibold tracking-wide ml-1.5"
                numberOfLines={1}
              >
                {selectedReciter.name.split(' ')[0]}
              </Text>
            </View>
          </View>

          <View className="items-center justify-center relative w-full flex-1 my-2">
            <View
              style={{ width: cardSize * 0.65, height: cardSize * 0.65 }}
              className="absolute rounded-full border-2 border-dashed border-amber-400/25"
            />
            <View
              style={{ width: cardSize * 0.52, height: cardSize * 0.52 }}
              className="absolute rounded-full bg-emerald-800/40 border border-emerald-600/30 shadow-inner"
            />

            <Text
              style={{
                fontFamily: 'surah_names',
                fontSize: 82,
                lineHeight: 90,
                paddingHorizontal: 16,
                overflow: 'visible',
                includeFontPadding: false,
                minWidth: cardSize * 0.85,
                textAlign: 'center',
                writingDirection: 'ltr',
              }}
              className="text-amber-300 text-center z-10"
              numberOfLines={1}
            >
              {surahFontCode}
            </Text>
          </View>

          <View className="w-full items-center z-10">
            <Text className="text-emerald-100 text-base font-bold tracking-wide">
              {currentSurah.nameTransliterated}
            </Text>
            <Text className="text-emerald-400/80 text-xs font-medium mt-0.5">
              {currentSurah.nameTransliterated}
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Controls Wrapper */}
      <View className="px-6 mb-2">
        <View className="my-2">
          <Text className="text-slate-900 text-2xl font-bold">
            {currentSurah.nameTransliterated}
          </Text>
          <Text className="text-emerald-700 text-sm font-medium mt-1">
            {selectedReciter.name}
          </Text>
        </View>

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

        <View className="flex-row items-center justify-between my-4 px-1">
          <TouchableOpacity
            onPress={toggleAutoPlayNext}
            activeOpacity={0.7}
            className="items-center justify-center p-1 w-16"
          >
            <Icon
              name="infinite-outline"
              size={22}
              color={isAutoPlayNext ? '#047857' : '#9ca3af'}
            />
            <Text
              className={`text-[10px] font-semibold mt-1 text-center ${
                isAutoPlayNext ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              Auto Next
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePreviousSurah}
            disabled={currentSurah.number <= 1}
            activeOpacity={0.7}
            className="items-center justify-center p-1 w-14"
          >
            <Icon
              name="play-skip-back"
              size={26}
              color={currentSurah.number <= 1 ? '#cbd5e1' : '#047857'}
            />
            <Text
              className={`text-[10px] font-medium mt-1 text-center ${
                currentSurah.number <= 1 ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              Prev
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlayPause}
            disabled={isBuffering}
            activeOpacity={0.8}
            className="w-16 h-16 rounded-full bg-emerald-600 items-center justify-center shadow-lg shadow-emerald-700/30 border border-emerald-500 mx-1"
          >
            {isBuffering ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Icon
                name={isPlaying ? 'pause' : 'play'}
                size={28}
                color="#FFFFFF"
                style={{ marginLeft: isPlaying ? 0 : 3 }}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleNextSurah}
            disabled={currentSurah.number >= 114}
            activeOpacity={0.7}
            className="items-center justify-center p-1 w-14"
          >
            <Icon
              name="play-skip-forward"
              size={26}
              color={currentSurah.number >= 114 ? '#cbd5e1' : '#047857'}
            />
            <Text
              className={`text-[10px] font-medium mt-1 text-center ${
                currentSurah.number >= 114 ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              Next
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleRepeatSurah}
            activeOpacity={0.7}
            className="items-center justify-center p-1 w-16"
          >
            <View className="relative">
              <Icon
                name="repeat"
                size={22}
                color={isRepeatSurah ? '#047857' : '#9ca3af'}
              />
              {isRepeatSurah && (
                <View className="absolute -top-1 -right-1.5 bg-emerald-700 rounded-full w-3.5 h-3.5 items-center justify-center border border-white">
                  <Text className="text-[7px] text-white font-bold">1</Text>
                </View>
              )}
            </View>
            <Text
              className={`text-[10px] font-semibold mt-1 text-center ${
                isRepeatSurah ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              Repeat 1
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Reciter Selector */}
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
              data={RECITERS.filter((r) => Boolean(r.serverUrl))}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedReciter.id;
                return (
                  <TouchableOpacity
                    onPress={async () => {
                      const connected = await isNetworkConnected();
                      if (!connected) {
                        showOfflineToast('No internet connection.');
                        return;
                      }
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
