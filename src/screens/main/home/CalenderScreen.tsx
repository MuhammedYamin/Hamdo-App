import React, {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  View,
  TouchableOpacity,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  FlatList,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/Feather';
import Text from '../../../components/TextWrapper';
import { getHijriCalendar } from '../../../services/calenderApi';
import {
  getHijriOffset,
  saveHijriOffset,
  storage,
} from '../../../utils/storage';
import CalendarSkeleton from './CalenderSkeleton';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  HIJRI_MONTHS,
  GREGORIAN_SHORT,
  findHijriMonthIndex,
} from '../../../utils/hijriMonths';

interface HijriEvent {
  day: number;
  title: string;
  type: 'celebration' | 'historical' | 'observance' | string;
  hDay?: number;
  monthName?: string;
}

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 720;
const WEEK_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const GRID_WIDTH = SCREEN_WIDTH - 40;
const CELL_SIZE = GRID_WIDTH / 7;
const GRID_HEIGHT = CELL_SIZE * 6;

const ANCHOR_CACHE_KEY = 'hijri_anchor_v1';

const readCachedAnchor = (): { idx: number; year: number } | null => {
  try {
    const raw = storage.getString(ANCHOR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const today = new Date().toISOString().split('T')[0];
    if (
      parsed.forDate === today &&
      typeof parsed.idx === 'number' &&
      typeof parsed.year === 'number'
    ) {
      return { idx: parsed.idx, year: parsed.year };
    }
  } catch {}
  return null;
};

const writeCachedAnchor = (idx: number, year: number) => {
  try {
    storage.set(
      ANCHOR_CACHE_KEY,
      JSON.stringify({
        idx,
        year,
        forDate: new Date().toISOString().split('T')[0],
      }),
    );
  } catch {}
};

const LATITUDE = 12.97;
const LONGITUDE = 77.59;
const TOTAL_PAGES = 49;
const CENTER_PAGE = 24;
const FETCH_RADIUS = 3;

const CalenderScreen = () => {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();

  const [currentOffset, setCurrentOffset] = useState(() => getHijriOffset());
  const [isOffsetModalVisible, setIsOffsetModalVisible] = useState(false);
  const [pagerIndex, setPagerIndex] = useState(CENTER_PAGE);

  const monthPagerRef = useRef<FlatList<{ idx: number; year: number }>>(null);
  const liveIndexRef = useRef(CENTER_PAGE);

  const cachedAnchor = useMemo(() => readCachedAnchor(), []);

  useEffect(() => {
    if (isFocused) setCurrentOffset(getHijriOffset());
  }, [isFocused]);

  const { data: todayData } = useQuery({
    queryKey: ['hijri-today', currentOffset],
    queryFn: async () => {
      const d = new Date();
      const res = await getHijriCalendar(
        d.getMonth() + 1,
        d.getFullYear(),
        LATITUDE,
        LONGITUDE,
      );
      return Array.isArray(res) ? res : [];
    },
    staleTime: 1000 * 60 * 60 * 24,
  });

  const anchorHijri = useMemo(() => {
    if (todayData && todayData.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const match =
        todayData.find((d: any) => d.date === today) || todayData[0];
      if (match) {
        const idx = findHijriMonthIndex(String(match.m));
        const year = parseInt(String(match.hy), 10);
        if (idx >= 0 && Number.isFinite(year)) return { idx, year };
      }
    }
    return cachedAnchor;
  }, [todayData, cachedAnchor]);

  useEffect(() => {
    if (!todayData || todayData.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    const match =
      todayData.find((d: any) => d.date === today) || todayData[0];
    if (!match) return;
    const idx = findHijriMonthIndex(String(match.m));
    const year = parseInt(String(match.hy), 10);
    if (idx >= 0 && Number.isFinite(year)) writeCachedAnchor(idx, year);
  }, [todayData]);

  const allMonths = useMemo(() => {
    if (!anchorHijri) return [];
    const months: { idx: number; year: number }[] = [];
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const delta = i - CENTER_PAGE;
      let idx = anchorHijri.idx + delta;
      let year = anchorHijri.year;
      while (idx > 11) {
        idx -= 12;
        year++;
      }
      while (idx < 0) {
        idx += 12;
        year--;
      }
      months.push({ idx, year });
    }
    return months;
  }, [anchorHijri]);

  const viewedHijri = allMonths[pagerIndex] ?? null;

  const fetchCenterDate = useMemo(() => {
    const d = new Date();
    const delta = pagerIndex - CENTER_PAGE;
    d.setMonth(d.getMonth() + delta);
    d.setDate(1);
    return d;
  }, [pagerIndex]);

  const monthDates = useMemo(() => {
    const m = fetchCenterDate.getMonth();
    const y = fetchCenterDate.getFullYear();
    const arr: Date[] = [];
    for (let i = -FETCH_RADIUS; i <= FETCH_RADIUS; i++) {
      arr.push(new Date(y, m + i, 1));
    }
    return arr;
  }, [fetchCenterDate]);

  const monthQueries = useQueries({
    queries: monthDates.map((d) => ({
      queryKey: [
        'hijri-calendar',
        d.getMonth() + 1,
        d.getFullYear(),
        currentOffset,
      ],
      queryFn: async () => {
        const data = await getHijriCalendar(
          d.getMonth() + 1,
          d.getFullYear(),
          LATITUDE,
          LONGITUDE,
        );
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Calendar payload was empty');
        }
        return data;
      },
      staleTime: 1000 * 60 * 60,
      refetchOnMount: false,
    })),
  });

  const isError = monthQueries.some((q) => q.isError);

  const dataUpdatedKey = monthQueries.map((q) => q.dataUpdatedAt).join('|');
  const allDays = useMemo(() => {
    const merged: any[] = [];
    for (const q of monthQueries) {
      if (q.data) merged.push(...q.data);
    }
    const seen = new Set<string>();
    return merged
      .filter((d) => {
        if (seen.has(d.date)) return false;
        seen.add(d.date);
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataUpdatedKey]);

  const getDaysForMonth = useCallback(
    (idx: number, year: number) => {
      return allDays.filter(
        (d) =>
          findHijriMonthIndex(String(d.m)) === idx &&
          parseInt(String(d.hy), 10) === year,
      );
    },
    [allDays],
  );

  const computeEventStyles = useCallback((days: any[]) => {
    const map: Record<number, { bg: string; text: string; border: string }> = {};
    days.forEach((day: any) => {
      if (day.events && day.events.length > 0) {
        const type = day.events[0].type;
        if (type === 'celebration') {
          map[Number(day.h)] = { bg: '#FFFBEB', text: '#B45309', border: '#FEF3C7' };
        } else if (type === 'historical') {
          map[Number(day.h)] = { bg: '#EFF6FF', text: '#1D4ED8', border: '#DBEAFE' };
        } else {
          map[Number(day.h)] = { bg: '#ECFDF5', text: '#065F46', border: '#D1FAE5' };
        }
      }
    });
    return map;
  }, []);

  const handleScroll = useCallback((e: any) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / GRID_WIDTH);
    if (page !== liveIndexRef.current && page >= 0 && page < TOTAL_PAGES) {
      liveIndexRef.current = page;
      setPagerIndex(page);
    }
  }, []);

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ['hijri-calendar'] });
  };

  const updateOffset = (val: number) => {
    setCurrentOffset((prev) => {
      const n = prev + val;
      saveHijriOffset(n);
      return n;
    });
    queryClient.invalidateQueries({ queryKey: ['hijri-calendar'] });
    queryClient.invalidateQueries({ queryKey: ['hijri-today'] });
  };

  const isToday = (dateStr: string) =>
    dateStr === new Date().toISOString().split('T')[0];

  const displayMonthTitle = viewedHijri ? HIJRI_MONTHS[viewedHijri.idx] : '';
  const displayHijriYear = viewedHijri ? `${viewedHijri.year} AH` : '';

  const todayHijriString = useMemo(() => {
    if (!todayData || todayData.length === 0) return '—';
    const today = new Date().toISOString().split('T')[0];
    const match =
      todayData.find((d: any) => d.date === today) || todayData[0];
    if (!match) return '—';
    const monthIndex = findHijriMonthIndex(String(match.m));
    if (monthIndex < 0) return '—';
    let day = Number(match.h) + currentOffset;
    let monthName = HIJRI_MONTHS[monthIndex];
    let year = parseInt(match.hy, 10);
    if (day > 30) {
      day = 1;
      monthName = HIJRI_MONTHS[(monthIndex + 1) % 12];
      if (monthIndex === 11) year++;
    } else if (day < 1) {
      day = 29;
      monthName = HIJRI_MONTHS[(monthIndex - 1 + 12) % 12];
      if (monthIndex === 0) year--;
    }
    return `${day} ${monthName} ${year}`;
  }, [todayData, currentOffset]);

  const viewedMonthDays = useMemo(() => {
    if (!viewedHijri) return [];
    return getDaysForMonth(viewedHijri.idx, viewedHijri.year);
  }, [viewedHijri, getDaysForMonth]);

  const eventStyles = useMemo(
    () => computeEventStyles(viewedMonthDays),
    [viewedMonthDays, computeEventStyles],
  );

  const currentMonthEvents = useMemo(() => {
    const list: HijriEvent[] = [];
    viewedMonthDays.forEach((day: any) => {
      if (day.events && Array.isArray(day.events)) {
        day.events.forEach((event: HijriEvent) => {
          list.push({
            ...event,
            hDay: Number(day.h) + (Number(currentOffset) || 0),
            monthName: viewedHijri
              ? HIJRI_MONTHS[viewedHijri.idx]
              : String(day.m),
          });
        });
      }
    });
    return list;
  }, [viewedMonthDays, currentOffset, viewedHijri]);

  const renderPage = useCallback(
    ({ item: m }: { item: { idx: number; year: number } }) => {
      const days = getDaysForMonth(m.idx, m.year);

      if (days.length === 0) {
        return <CalendarSkeleton gridWidth={GRID_WIDTH} />;
      }

      const styles = computeEventStyles(days);
      const day1 = days.find((d) => Number(d.h) === 1);
      let padCount = 0;
      if (day1?.weekday) {
        const wShort = day1.weekday.toUpperCase().slice(0, 3);
        const wIdx = WEEK_DAYS.indexOf(wShort);
        if (wIdx >= 0) padCount = wIdx;
      }

      return (
        <View style={{ width: GRID_WIDTH }}>
          {Array.from({ length: 6 }).map((_, weekIdx) => (
            <View key={`w-${weekIdx}`} style={{ flexDirection: 'row' }}>
              {Array.from({ length: 7 }).map((__, dayIdx) => {
                const absoluteIdx = weekIdx * 7 + dayIdx;
                const dayOffset = absoluteIdx - padCount;

                if (dayOffset < 0 || dayOffset >= days.length) {
                  return (
                    <View
                      key={`e-${weekIdx}-${dayIdx}`}
                      style={{ width: CELL_SIZE, height: CELL_SIZE }}
                    />
                  );
                }

                const item = days[dayOffset];
                const today = isToday(item.date);
                const rawHijri = Number(item.h) + currentOffset;
                const displayHijri =
                  rawHijri > 30 ? 1 : rawHijri < 1 ? 30 : rawHijri;
                const dayStyle = styles[Number(item.h)];
                const hasEvent = !!dayStyle;
                const isGregorianStart = Number(item.g) === 1;
                const gregorianMonthShort = isGregorianStart
                  ? GREGORIAN_SHORT[new Date(item.date).getMonth()]
                  : '';

                return (
                  <TouchableOpacity
                    key={item.date}
                    activeOpacity={0.6}
                    style={{
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >

                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: today
                          ? '#059669'
                          : !today && hasEvent
                          ? dayStyle.bg
                          : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: isSmallScreen ? 15 : 17,
                          fontWeight: '700',
                          color: today
                            ? '#FFFFFF'
                            : hasEvent
                            ? dayStyle.text
                            : '#1F2937',
                        }}
                      >
                        {displayHijri}
                      </Text>
                    </View>

                    {isGregorianStart ? (
                      <View
                        style={{
                          marginTop: 1,
                          paddingHorizontal: 5,
                          paddingVertical: 1,
                          borderRadius: 6,
                          backgroundColor: '#059669',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 8,
                            fontWeight: '800',
                            letterSpacing: 0.5,
                            color:  '#FFFFFF',
                          }}
                        >
                          {gregorianMonthShort.toUpperCase()}
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={{
                          fontSize: 9,
                          marginTop: 2,
                          color: today ? '#111827' : '#9CA3AF',
                          fontWeight: today ? '600' : '400',
                        }}
                      >
                        {item.g}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      );
    },
    [getDaysForMonth, computeEventStyles, currentOffset],
  );

  const showSkeleton = !anchorHijri;
  const showError = !showSkeleton && isError && allDays.length === 0;

  return (
    <View className="flex-1 bg-[#121212]">
      <LinearGradient
        colors={['#FFFFFF', '#C8E6C9', '#4CAF50', '#0e3611']}
        locations={[0, 0.1, 0.4, 0.85]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: SCREEN_HEIGHT * 0.4,
        }}
      />

      <SafeAreaView edges={['top', 'left', 'right']} style={{ zIndex: 10 }}>
        <View className="flex-row items-center px-6 mt-4 py-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-full items-center justify-center bg-white border border-white/65"
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="arrow-left" size={22} color="black" />
          </TouchableOpacity>

          <View className="flex-1 mx-3">
            <View
              className={`bg-black/20 rounded-[24px] border border-white/30 ${
                isSmallScreen ? 'p-3' : 'p-4'
              }`}
            >
              <Text
                variant="semibold"
                className="text-white font-bold text-center text-2xl"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {todayHijriString}
              </Text>
              <Text
                className="text-white/100 ml-1.5 text-sm text-center"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {new Date().toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => setIsOffsetModalVisible(true)}
            className="w-10 h-10 rounded-full items-center justify-center bg-white border border-white/65"
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="settings" size={20} color="black" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View className="flex-1 bg-[#F8FAFC] rounded-t-[45px] shadow-2xl mt-2 px-5 pt-6 overflow-hidden">
        {/* Header Section */}
        <View className="items-center mb-4">
          <View style={{ minHeight: 32, justifyContent: 'center', alignItems: 'center' }}>
            {displayMonthTitle ? (
              <Text
                variant="semibold"
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`text-gray-900 tracking-tight ${
                  isSmallScreen ? 'text-2xl' : 'text-3xl'
                }`}
              >
                {displayMonthTitle}
              </Text>
            ) : (
              <View
                style={{
                  width: 160,
                  height: 28,
                  borderRadius: 8,
                  backgroundColor: '#E2E8F0',
                }}
              />
            )}
          </View>

          {/* Hijri Year Badge (Moved Closer) */}
          {displayHijriYear && (
            <View className="bg-green-50 px-3 py-0.5 rounded-lg mt-1">
              <Text className="text-green-700 text-[10px] font-bold tracking-[2px] uppercase">
                {displayHijriYear}
              </Text>
            </View>
          )}

          {/* Divider Line */}
          <View className="w-full h-[1px] bg-gray-200 mt-4" />
        </View>

        {/* Weekday Headers */}
        <View className="flex-row mb-2">
          {WEEK_DAYS.map((day) => (
            <View
              key={day}
              style={{
                width: CELL_SIZE,
                alignItems: 'center',
                paddingVertical: 4,
              }}
            >
              <Text className="text-gray-400 text-[9px] font-bold tracking-widest">
                {day}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ height: GRID_HEIGHT }}>
          {showSkeleton ? (
            <CalendarSkeleton gridWidth={GRID_WIDTH} />
          ) : showError ? (
            <View className="justify-center items-center p-5 bg-gray-50/50 rounded-3xl border border-gray-100">
              <Text className="text-gray-400 text-2xl mb-1">📡</Text>
              <Text variant="semibold" className="text-gray-800 text-sm">
                Unable to sync calendar
              </Text>
              <Text className="text-gray-500 text-center text-[11px] mt-0.5 mb-3">
                Check your network connection.
              </Text>
              <TouchableOpacity
                onPress={refetch}
                className="bg-green-600/10 px-5 py-1.5 rounded-full active:bg-green-600/20"
              >
                <Text variant="semibold" className="text-green-700 text-xs">
                  Retry Sync
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              key={`cal-${currentOffset}`}
              ref={monthPagerRef}
              data={allMonths}
              horizontal
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={CENTER_PAGE}
              snapToInterval={GRID_WIDTH}
              snapToAlignment="start"
              decelerationRate="fast"
              disableIntervalMomentum={true}
              style={{ width: GRID_WIDTH, height: GRID_HEIGHT }}
              contentContainerStyle={{ width: GRID_WIDTH * TOTAL_PAGES }}
              getItemLayout={(_, index) => ({
                length: GRID_WIDTH,
                offset: GRID_WIDTH * index,
                index,
              })}
              keyExtractor={(_, index) => `page-${index}`}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              onMomentumScrollEnd={handleScroll}
              renderItem={renderPage}
              initialNumToRender={5}
              maxToRenderPerBatch={3}
              windowSize={5}
              onScrollToIndexFailed={(info) => {
                setTimeout(() => {
                  monthPagerRef.current?.scrollToIndex({
                    index: info.index,
                    animated: true,
                  });
                }, 100);
              }}
            />
          )}

          {isError && allDays.length > 0 && (
            <Animated.View
              className="absolute -bottom-2 left-1/4 right-1/4 items-center z-50"
              entering={FadeInDown}
            >
              <View className="bg-amber-100/90 border border-amber-200 px-3 py-1.5 rounded-full shadow-sm flex-row items-center">
                <View className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1.5" />
                <Text className="text-amber-800 text-[9px] font-bold tracking-tight uppercase">
                  Offline Mode
                </Text>
              </View>
            </Animated.View>
          )}
        </View>

        <View className="flex-1 border-t border-gray-100 mt-4 pt-3">
          <View className="flex-row justify-between items-center mb-3">
            <View>
              <Text variant="medium" className="text-gray-900 text-sm font-bold tracking-tight">
                Special Occasions
              </Text>
              <Text className="text-gray-400 text-[8px] uppercase tracking-[2px]">
                Lunar Highlights
              </Text>
            </View>

          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {currentMonthEvents.length > 0 ? (
              currentMonthEvents.map((event: any, idx: number) => {
                const style = eventStyles[event.hDay - currentOffset];
                return (
                  <View
                    key={idx}
                    style={{
                      backgroundColor: 'white',
                      borderColor: style?.border || '#F3F4F6',
                    }}
                    className={`flex-row items-center mb-2.5 rounded-[24px] border shadow-xs relative overflow-hidden ${
                      isSmallScreen ? 'p-3' : 'p-4'
                    }`}
                  >
                    <View
                      style={{ backgroundColor: style?.bg || '#F3F4F6' }}
                      className="w-10 h-10 rounded-xl items-center justify-center mr-3"
                    >
                      <Text
                        style={{ color: style?.text || '#9CA3AF' }}
                        className="text-base font-bold"
                      >
                        {event.hDay}
                      </Text>
                    </View>

                    <View className="flex-1">
                      <Text className="text-gray-900 text-xs font-semibold mb-0.5 leading-tight pr-2">
                        {event.title}
                      </Text>
                      <View className="flex-row items-center">
                        <View
                          style={{ backgroundColor: style?.text || '#9CA3AF' }}
                          className="w-1 h-1 rounded-full mr-1.5"
                        />
                        <Text className="text-gray-400 text-[8px] font-black uppercase tracking-widest">
                          {event.type}
                        </Text>
                      </View>
                    </View>

                    <View className="items-end justify-center pl-2 border-l border-gray-50">
                      <View className="bg-gray-100/80 px-2 py-1 rounded-lg">
                        <Text className="text-gray-500 text-[8px] font-bold uppercase tracking-tighter">
                          {event.monthName}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            ) : (
              <View className="items-center py-6 opacity-30">
                <Text className="text-gray-400 text-[9px] uppercase mt-1">
                  No special days
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={isOffsetModalVisible}
        onRequestClose={() => setIsOffsetModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-end"
          onPress={() => setIsOffsetModalVisible(false)}
        >
          <Pressable className="bg-white rounded-t-3xl p-5 relative">
            {/* Top Drag Handle */}
            <View className="items-center mb-2">
              <View className="w-10 h-1 bg-gray-200 rounded-full" />
            </View>

            {/* Close Icon Button */}
            <TouchableOpacity
              onPress={() => setIsOffsetModalVisible(false)}
              className="absolute top-4 right-4 p-2 z-10"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="x" size={20} color="#6B7280" />
            </TouchableOpacity>

            {/* Header Info */}
            <View className="items-center mb-4 px-4">
              <Text variant="semibold" className="text-gray-900 text-lg">
                Moon Sighting Adjustment
              </Text>
              <Text className="text-gray-500 text-center text-xs mt-1">
                Adjust the Hijri date if it doesn't match your local moon sighting.
              </Text>
            </View>

            {/* Offset Stepper Controls */}
            <View className="flex-row justify-center items-center py-2 mb-2">
              <TouchableOpacity
                onPress={() => updateOffset(-1)}
                className="w-12 h-12 bg-gray-50 rounded-xl items-center justify-center border border-gray-100 shadow-sm"
              >
                <Icon name="minus" size={20} color="#1B5E20" />
              </TouchableOpacity>

              <View className="mx-8 items-center">
                <Text className="text-3xl font-bold text-green-800">
                  {currentOffset > 0 ? `+${currentOffset}` : currentOffset}
                </Text>
                <Text className="text-gray-400 font-bold text-[9px] uppercase tracking-wider">
                  Days
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => updateOffset(1)}
                className="w-12 h-12 bg-gray-50 rounded-xl items-center justify-center border border-gray-100 shadow-sm"
              >
                <Icon name="plus" size={20} color="#1B5E20" />
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default CalenderScreen;
