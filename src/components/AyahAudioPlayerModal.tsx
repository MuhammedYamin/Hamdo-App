import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  FlatList,
  Platform,
  StyleSheet
} from 'react-native';
import TrackPlayer, {
  usePlaybackState,
  State,
  Event,
  useTrackPlayerEvents,
} from 'react-native-track-player';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { RECITERS, getAyahAudioUrl, Reciter } from '../utils/quranAudio';
import WebView from 'react-native-webview';

interface AyahAudioPlayerModalProps {
  visible: boolean;
  onClose: () => void;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr?: string;
  ayahText?: string;
  totalAyahsInSurah?: number;
  onAyahChange?: (newSurah: number, newAyah: number) => void;
  isDark?: boolean;
}

const getBaseUrl = (): string => {
  return Platform.OS === 'android' ? 'file:///android_asset/' : '';
};

// CSS definition for local font loading inside WebViews
const fontCss = Platform.select({
  android: `
    @font-face {
      font-family: 'surah_names';
      src: url('file:///android_asset/fonts/surah_names.ttf') format('truetype'),
           url('file:///android_asset/surah_names.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
  `,
  ios: `
    @font-face {
      font-family: 'surah_names';
      src: url('surah_names.ttf') format('truetype');
      font-weight: normal;
      font-style: normal;
    }
  `,
});

// Helper to convert Surah Number into surah_names ligature character
const getSurahFontCode = (surahNum: number): string => {
  if (!surahNum || surahNum < 1 || surahNum > 114) return '';
  return `surah${String(surahNum).padStart(3, '0')}`;
};

// Helper to convert standard digits to Eastern Arabic numerals
const toArabicDigits = (num: number): string => {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/[0-9]/g, (digit) => arabicDigits[parseInt(digit, 10)]);
};

export const AyahAudioPlayerModal: React.FC<AyahAudioPlayerModalProps> = ({
  visible,
  onClose,
  surahNumber,
  ayahNumber,
  surahNameAr,
  ayahText,
  totalAyahsInSurah = 286,
  onAyahChange,
  isDark = false,
}) => {
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(RECITERS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [isContinuous, setIsContinuous] = useState(false);
  const [showReciterPicker, setShowReciterPicker] = useState(false);

  const playerState = usePlaybackState();
  const isPlaying = playerState.state === State.Playing;

  const isContinuousRef = useRef(isContinuous);
  const activeRequestIdRef = useRef<number>(0);

  useEffect(() => {
    isContinuousRef.current = isContinuous;
  }, [isContinuous]);

  // Handle Next Ayah trigger
  const handleNextAyah = useCallback(async () => {
    if (isLoading) return;
    if (ayahNumber < totalAyahsInSurah && onAyahChange) {
      await TrackPlayer.reset();
      onAyahChange(surahNumber, ayahNumber + 1);
    }
  }, [ayahNumber, totalAyahsInSurah, surahNumber, onAyahChange, isLoading]);

  // Handle Previous Ayah trigger
  const handlePreviousAyah = useCallback(async () => {
    if (isLoading) return;
    if (ayahNumber > 1 && onAyahChange) {
      await TrackPlayer.reset();
      onAyahChange(surahNumber, ayahNumber - 1);
    }
  }, [ayahNumber, surahNumber, onAyahChange, isLoading]);

  // Synchronize system notification bar events & native player buffering state
  useTrackPlayerEvents(
    [
      Event.PlaybackQueueEnded,
      Event.RemoteNext,
      Event.RemotePrevious,
      Event.PlaybackState,
    ],
    (event) => {
      if (event.type === Event.PlaybackState) {
        const state = event.state;
        if (state === State.Buffering || state === State.Loading) {
          setIsLoading(true);
        } else if (state === State.Playing || state === State.Paused || state === State.Stopped) {
          setIsLoading(false);
        }
      } else if (event.type === Event.PlaybackQueueEnded && isContinuousRef.current) {
        handleNextAyah();
      } else if (event.type === Event.RemoteNext) {
        handleNextAyah();
      } else if (event.type === Event.RemotePrevious) {
        handlePreviousAyah();
      }
    }
  );

  // Load and play Ayah audio with Notification Track Metadata
  const loadAndPlayAudio = useCallback(async () => {
    if (!surahNumber || !ayahNumber) return;

    const currentRequestId = ++activeRequestIdRef.current;
    setIsLoading(true);
    try {
      await TrackPlayer.reset();
      const audioUrl = getAyahAudioUrl(surahNumber, ayahNumber, selectedReciter.path);
      if (currentRequestId !== activeRequestIdRef.current) return;
      await TrackPlayer.add({
        id: `${surahNumber}-${ayahNumber}`,
        url: audioUrl,
        title: `${surahNameAr || `سورة ${surahNumber}`} - (آية ${ayahNumber})`,
        artist: `HAMDOO • ${selectedReciter.name}`,
      });
      if (currentRequestId !== activeRequestIdRef.current) {
        await TrackPlayer.reset();
        return;
      }
      await TrackPlayer.play();
    } catch (error) {
      console.error('[TrackPlayer] Error playing audio:', error);
    } finally {
      // ALWAYS clear loading — the state event is unreliable alone
      if (currentRequestId === activeRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [surahNumber, ayahNumber, selectedReciter, surahNameAr]);

  // Safety net: if isLoading is stuck for > 8s, force-clear it
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 8000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Preload the next ayah in the background for instant switching
  useEffect(() => {
    if (!visible || !surahNumber || !ayahNumber) return;
    if (ayahNumber >= totalAyahsInSurah) return;

    const nextUrl = getAyahAudioUrl(
      surahNumber,
      ayahNumber + 1,
      selectedReciter.path
    );
    // Warm up the connection + OS cache
    const controller = new AbortController();
    fetch(nextUrl, { method: 'HEAD', signal: controller.signal }).catch(() => {
      // Ignore — this is only a cache warmer
    });
    return () => controller.abort();
  }, [visible, surahNumber, ayahNumber, totalAyahsInSurah, selectedReciter]);

  // Close Modal Handler
  const handleCloseModal = useCallback(async () => {
    activeRequestIdRef.current++;
    setIsLoading(false);
    await TrackPlayer.reset();
    onClose();
  }, [onClose]);

  // Manage lifecycle & Auto-play when Ayah changes
  useEffect(() => {
    // Capture the ref object itself — it's stable across renders
    const requestIdRef = activeRequestIdRef;

    if (visible && surahNumber && ayahNumber) {
      loadAndPlayAudio();
    } else {
      requestIdRef.current++;
      TrackPlayer.reset().catch(() => {});
    }

    return () => {
      requestIdRef.current++;
      TrackPlayer.reset().catch(() => {});
    };
  }, [visible, surahNumber, ayahNumber, loadAndPlayAudio, selectedReciter]);

  // Toggle Play / Pause
  const togglePlayPause = async () => {
    if (isLoading) return;

    if (isPlaying) {
      await TrackPlayer.pause();
    } else {
      const state = await TrackPlayer.getPlaybackState();
      if (state.state === State.Paused || state.state === State.Ready) {
        await TrackPlayer.play();
      } else {
        await loadAndPlayAudio();
      }
    }
  };

  if (!visible) return null;

  // Generate HTML for Surah Name Calligraphy
  const getSurahCalligraphyHtml = (
    surahCode: string,
    cssFont: string,
  ) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <style>
        ${cssFont}
        * { box-sizing: border-box; margin: 0; padding: 0;  }
        body {
          display: flex;
          justify-content: right;
          align-items: right;
          height: 100vh;
          background: transparent;
          overflow: hidden;
        }
        .surah-calligraphy {
          font-family: 'surah_names' !important;
          font-size: 32px;
          line-height: 1;
          font-feature-settings: "liga" 1, "dlig" 1;
          -webkit-font-feature-settings: "liga" 1, "dlig" 1;
          text-rendering: optimizeLegibility;
        }
      </style>
    </head>
    <body>
      <span class="surah-calligraphy">${surahCode}</span>
    </body>
    </html>
  `;

  const bgContainer = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-100';
  const textCardBg = isDark ? 'bg-slate-800/60 border-teal-500/30' : 'bg-teal-50/40 border-teal-600/20';
  const textColor = isDark ? 'text-slate-100' : 'text-gray-800';
  const iconColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleCloseModal}>
      <View className="flex-1 justify-end">
        <Pressable
          style={StyleSheet.absoluteFillObject}
          className="bg-black/50"
          onPress={handleCloseModal}
        />

        <View className={`rounded-t-3xl border-t px-5 pt-4 pb-6 ${bgContainer}`}>
          <View className="items-center mb-2">
            <View className={`w-10 h-1 rounded-full ${isDark ? 'bg-slate-700' : 'bg-gray-300'}`} />
          </View>

          <View className="flex-row items-center justify-between mb-3 px-1">
            <TouchableOpacity onPress={handleCloseModal} className="p-1">
              <MaterialCommunityIcons name="close" size={24} color={iconColor} />
            </TouchableOpacity>

            <View style={{ width: 130, height: 36, justifyContent: 'center' }}>
              <WebView
                originWhitelist={['*']}
                source={{
                  html: getSurahCalligraphyHtml(
                    getSurahFontCode(surahNumber),
                    fontCss || '',
                  ),
                  baseUrl: getBaseUrl(),
                }}
                style={{ backgroundColor: 'transparent' }}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                androidLayerType="hardware"
              />
            </View>
          </View>

          <View className={`mb-5 mx-1 rounded-2xl border px-3 py-2 h-36 ${textCardBg}`}>
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              indicatorStyle={isDark ? 'white' : 'black'}
              contentContainerStyle={{
                paddingVertical: 6,
                paddingHorizontal: 4,
              }}
            >
              <Text
                className={`text-2xl text-center ${textColor}`}
                style={{
                  fontFamily: 'KfgqpcHafsUthmanicScriptRegular-nARZ1',
                  writingDirection: 'rtl',
                  lineHeight: 46,
                  textAlign: 'center',
                  includeFontPadding: false,
                }}
              >
                {ayahText ? `${ayahText} ${toArabicDigits(ayahNumber)}` : ''}
              </Text>
            </ScrollView>
          </View>

          <View className="flex-row items-center justify-between px-4 mt-1">
            {/* ── Left: Continuous play (loop) toggle ── */}
            <TouchableOpacity
              onPress={() => setIsContinuous(!isContinuous)}
              activeOpacity={0.7}
              className={`w-11 h-11 rounded-full items-center justify-center border ${
                isContinuous
                  ? 'bg-teal-700 border-teal-700'
                  : isDark
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-gray-100 border-gray-200'
              }`}
            >
              <MaterialCommunityIcons
                name="repeat"
                size={22}
                color={isContinuous ? '#FFFFFF' : iconColor}
              />
            </TouchableOpacity>

            {/* ── Center: prev / play-pause / next ── */}
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={handlePreviousAyah}
                disabled={isLoading || ayahNumber <= 1}
                activeOpacity={0.7}
                className={`w-12 h-12 rounded-full items-center justify-center ${
                  isLoading || ayahNumber <= 1 ? 'opacity-30' : 'opacity-100'
                }`}
              >
                <MaterialCommunityIcons
                  name="skip-previous"
                  size={30}
                  color={iconColor}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={togglePlayPause}
                disabled={isLoading}
                activeOpacity={0.85}
                className="w-14 h-14 rounded-full bg-teal-700 items-center justify-center shadow-md"
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <MaterialCommunityIcons
                    name={isPlaying ? 'pause' : 'play'}
                    size={30}
                    color="#FFFFFF"
                    style={!isPlaying ? { marginLeft: 3 } : undefined}
                  />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleNextAyah}
                disabled={isLoading || ayahNumber >= totalAyahsInSurah}
                activeOpacity={0.7}
                className={`w-12 h-12 rounded-full items-center justify-center ${
                  isLoading || ayahNumber >= totalAyahsInSurah
                    ? 'opacity-30'
                    : 'opacity-100'
                }`}
              >
                <MaterialCommunityIcons
                  name="skip-next"
                  size={30}
                  color={iconColor}
                />
              </TouchableOpacity>
            </View>

            {/* ── Right: Reciter picker ── */}
            <TouchableOpacity
              onPress={() => setShowReciterPicker(true)}
              activeOpacity={0.7}
              className={`w-11 h-11 rounded-full items-center justify-center border ${
                isDark
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-gray-100 border-gray-200'
              }`}
            >
              <MaterialCommunityIcons
                name="account-voice"
                size={22}
                color={iconColor}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Reciter Selection Modal */}
      <Modal
        visible={showReciterPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReciterPicker(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            style={StyleSheet.absoluteFillObject}
            className="bg-black/60"
            onPress={() => setShowReciterPicker(false)}
          />
          <View className={`max-h-[50%] rounded-t-2xl p-5 ${bgContainer}`}>
            <Text className={`text-base font-bold mb-4 ${textColor}`}>Select Reciters:</Text>
            <FlatList
              data={RECITERS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedReciter.id;
                return (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedReciter(item);
                      setShowReciterPicker(false);
                    }}
                    className={`py-3 px-4 rounded-xl mb-2 flex-row justify-between items-center ${
                      isSelected ? 'bg-teal-700' : isDark ? 'bg-slate-800' : 'bg-gray-100'
                    }`}
                  >
                    <Text
                      className={`font-medium ${
                        isSelected ? 'text-white font-bold' : textColor
                      }`}
                    >
                      {item.name}
                    </Text>
                    {isSelected && (
                      <MaterialCommunityIcons name="check" size={20} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
};
