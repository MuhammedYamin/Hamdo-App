import React, { useState, useMemo, useEffect } from 'react';
import { View, TouchableOpacity, Dimensions, Modal, Pressable, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/Feather';
import Text from '../../../components/TextWrapper';
import { getHijriCalendar } from '../../../services/calenderApi';
import { getHijriOffset, saveHijriOffset } from '../../../utils/storage';
import CalendarSkeleton from './CalenderSkeleton';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';




interface HijriEvent {
    day: number;
    title: string;
    type: 'celebration' | 'historical' | 'observance' | string;
    hDay?: number;
    monthName?: string;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 720;

const CalenderScreen = () => {
    const navigation = useNavigation();
    const isFocused = useIsFocused();
    const queryClient = useQueryClient();
    const { top } = useSafeAreaInsets();
    const [viewDate, setViewDate] = useState(new Date());

    const [currentOffset, setCurrentOffset] = useState(() => {
        const saved = getHijriOffset();
        console.log("Initializing Screen with Offset:", saved);
        return saved;
    });

    // Controls visibility of offset adjustment modal
    const [isOffsetModalVisible, setIsOffsetModalVisible] = useState(false);


    // Sync offset from storage whenever screen comes into focus
    useEffect(() => {
        if (isFocused) {
            setCurrentOffset(getHijriOffset());
        }
    }, [isFocused]);


    const { data, isLoading, isError, isFetching, refetch } = useQuery({
        queryKey: ['hijri-calendar', viewDate.getMonth() + 1, viewDate.getFullYear(), currentOffset],
        queryFn: () => getHijriCalendar(viewDate.getMonth() + 1, viewDate.getFullYear(), 12.97, 77.59),
    });

    // Derive today's data from the main grid data
    const { data: globalTodayData } = useQuery({
        queryKey: ['hijri-today', currentOffset],
        queryFn: () => getHijriCalendar(
            new Date().getMonth() + 1,
            new Date().getFullYear(),
            12.97, 77.59
        ),
        staleTime: 1000 * 60 * 60 * 24,
    });

    // MONTH NAVIGATION
    const changeMonth = (direction: 'prev' | 'next') => {
        const newDate = new Date(viewDate);

        newDate.setMonth(
            viewDate.getMonth() + (direction === 'next' ? 1 : -1)
        );

        setViewDate(newDate);
    };

    // OFFSET HANDLING
    const updateOffset = (val: number) => {
        setCurrentOffset((prev) => {
            const newOffset = prev + val;
            // Persist updated offset
            saveHijriOffset(newOffset);

            return newOffset;
        });

        // Force refetch of dependent queries
        queryClient.invalidateQueries({ queryKey: ['hijri-calendar'] });
        queryClient.invalidateQueries({ queryKey: ['hijri-today'] });
    };

    // UTILITIES
    const isToday = (dateStr: string) => {
        const today = new Date().toISOString().split('T')[0];
        return dateStr === today;
    };


    const todayHijriString = useMemo(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        const match = globalTodayData?.find((item: any) => item.date === todayStr);

        if (match) {
            const HIJRI_MONTHS = [
                "Muharram", "Safar", "Rabi' al-awwal", "Rabi' al-thani",
                "Jumada al-ula", "Jumada al-akhira", "Rajab", "Sha'ban",
                "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah"
            ];
            const monthIndex = HIJRI_MONTHS.indexOf(match.m);

            let day = match.h + currentOffset;
            let monthName = match.m;
            let year = parseInt(match.hy);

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
        }

        return "Loading...";
    }, [globalTodayData, currentOffset]);

    // DERIVED STATE - MONTH TITLE
    const displayMonthTitle = useMemo(() => {
        if (!data || data.length === 0) return "Loading...";

        const firstMonth = data[0].m;
        const lastMonth = data[data.length - 1].m;

        return firstMonth === lastMonth
            ? firstMonth
            : `${firstMonth} / ${lastMonth}`;
    }, [data]);

    // CALENDAR GRID HELPERS

    const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    // Calculate empty slots before first day of month
    const paddingSlots = useMemo(() => {
        if (!data || data.length === 0) return [];

        // Normalize incoming string to uppercase to avoid case mismatches
        const firstDayWeekday = data[0].weekday.toUpperCase();

        const index = weekDays.findIndex((d) =>
            firstDayWeekday.startsWith(d)
        );

        const safeIndex = index === -1 ? 0 : index;

        return Array.from({ length: safeIndex }, (_, i) => i);
    }, [data]);

    // CURRENT MONTH EVENTS

    const currentMonthEvents = useMemo(() => {
        if (!data || !Array.isArray(data)) return [];

        const eventsList: HijriEvent[] = [];

        data.forEach((day: any) => {
            if (day.events && Array.isArray(day.events)) {
                day.events.forEach((event: HijriEvent) => {
                    eventsList.push({
                        ...event,
                        hDay: Number(day.h) + (Number(currentOffset) || 0),
                        monthName: day.m
                    });
                });
            }
        });

        return eventsList;
    }, [data, currentOffset]);

    const eventStyles = useMemo(() => {
        const map: Record<number, { bg: string, text: string, border: string }> = {};
        if (!data) return map;

        data.forEach((day: any) => {
            if (day.events && day.events.length > 0) {
                const type = day.events[0].type;
                if (type === 'celebration') {
                    map[day.h] = { bg: '#FFFBEB', text: '#B45309', border: '#FEF3C7' };
                } else if (type === 'historical') {
                    map[day.h] = { bg: '#EFF6FF', text: '#1D4ED8', border: '#DBEAFE' };
                } else {
                    map[day.h] = { bg: '#ECFDF5', text: '#065F46', border: '#D1FAE5' };
                }
            }
        });
        return map;
    }, [data]);

    return (
        <View className="flex-1 bg-[#121212]">
        {/* Background Header Gradient */}
        <LinearGradient
          colors={["#FFFFFF", "#C8E6C9", "#4CAF50", "#0e3611"]}
          locations={[0, 0.1, 0.4, 0.85]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 0.6 }}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: SCREEN_HEIGHT * 0.4,
          }}
        />

        {/* Header + Hero Section */}
        <SafeAreaView edges={['top', 'left', 'right']} style={{ zIndex: 10 }}>
        <View className="flex-row items-center px-6 mt-4 py-4">
          {/* Back Button */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-[22px] items-center justify-center bg-white border border-white/65"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.65)',
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.55,
              shadowRadius: 15,
              elevation: 7,
            }}
          >
            <Icon name="arrow-left" size={22} color="black" />
          </TouchableOpacity>

          {/* Hero / Date Section */}
          <View className="flex-1 mx-3">
            <View
              className={`bg-black/20 rounded-[24px] border border-white/30 ${
                isSmallScreen ? 'p-3' : 'p-4'
              }`}
            >
              <Text
                variant="semibold"
                className={`text-white font-bold text-center ${
                  isSmallScreen ? 'text-2xl' : 'text-2xl'
                }`}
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

          {/* Settings Button */}
          <TouchableOpacity
            onPress={() => setIsOffsetModalVisible(true)}
            className="w-10 h-10 rounded-full items-center justify-center bg-white border border-white/65"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.65)',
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

            {/* Calendar White Sheet */}
            <View className="flex-1 bg-[#F8FAFC] rounded-t-[45px] shadow-2xl mt-2 px-6 pt-5 overflow-hidden">

                {/* SECTION 1: STATIC CALENDAR GRID */}
                <View className={isSmallScreen ? "mb-2" : "mb-4"}>
                    <View className={`flex-row justify-between items-center rounded-2xl ${isSmallScreen ? 'mb-2 p-1' : 'mb-3 p-2'}`}>
                        <TouchableOpacity
                            onPress={() => changeMonth('prev')}
                            className="bg-white p-2.5 rounded-2xl shadow-sm active:opacity-70"
                        >
                            <Icon name="chevron-left" size={18} color="#1B5E20" />
                        </TouchableOpacity>

                        <View className="items-center">
                            <Text variant='medium' className={`text-gray-900 font-medium tracking-tight ${isSmallScreen ? 'text-base' : 'text-lg'}`}>
                                {displayMonthTitle}
                            </Text>

                            <View className="bg-gray-100 px-2 py-0.5 rounded-md mt-0.5">
                                <Text className="text-gray-500 text-[9px] font-black tracking-[1px]">
                                    {data?.[0]?.hy}
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => changeMonth('next')}
                            className="bg-white p-2.5 rounded-2xl shadow-sm active:opacity-70"
                        >
                            <Icon name="chevron-right" size={18} color="#1B5E20" />
                        </TouchableOpacity>
                    </View>

                    {/* Weekday Labels Header */}
                    <View className="flex-row justify-center mb-2">
                        {weekDays.map(day => (
                            <Text variant='regular' key={day} className="text-gray-400 text-[9px] font-black tracking-widest w-[14.28%] text-center uppercase">{day}</Text>
                        ))}
                    </View>

                    <View className="relative">
                        {isLoading && !data ? (
                            <CalendarSkeleton />
                        ) : (!data || data.length === 0) && isError ? (
                            <View className="justify-center items-center p-5 bg-gray-50/50 rounded-3xl border border-gray-100">
                                <Text className="text-gray-400 text-2xl mb-1">📡</Text>
                                <Text variant='semibold' className="text-gray-800 text-sm">Unable to sync calendar</Text>
                                <Text className="text-gray-500 text-center text-[11px] mt-0.5 mb-3">Check your network connection.</Text>
                                <TouchableOpacity onPress={() => refetch()} className="bg-green-600/10 px-5 py-1.5 rounded-full active:bg-green-600/20">
                                    <Text variant='semibold' className="text-green-700 text-xs">Retry Sync</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <Animated.View key={displayMonthTitle} entering={FadeIn.duration(400)}>
                                <View className="flex-row flex-wrap">
                                    {paddingSlots.map((_, idx) => (
                                        <View key={`pad-${idx}`} className="w-[14.28%] aspect-[1.15]" />
                                    ))}

                                    {data?.map((item: any, index: number) => {
                                        const today = isToday(item.date);
                                        const rawHijri = item.h + currentOffset;
                                        const displayHijri = rawHijri > 30 ? 1 : rawHijri < 1 ? 30 : rawHijri;
                                        const isNewMonth = index > 0 && item.m !== data[index - 1].m;
                                        const dayStyle = eventStyles[item.h];

                                        return (
                                            <TouchableOpacity
                                                key={item.date}
                                                className={`w-[14.28%] aspect-[1.15] items-center justify-center relative ${isSmallScreen ? 'mb-1' : 'mb-2'}`}
                                            >
                                                {/* NEW MONTH HIGHLIGHT */}
                                                {isNewMonth && (
                                                    <View className="absolute -top-2 left-0 right-0 items-center z-30">
                                                        <View className="bg-green-100 px-1 py-0.5 rounded border border-green-200 shadow-xs">
                                                            <Text className="text-[5px] font-black text-green-700 uppercase tracking-tighter">
                                                                {item.m}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                )}

                                                {/* TODAY HIGHLIGHT */}
                                                {today && (
                                                    <View className="absolute inset-0.5 bg-green-600 rounded-xl shadow-md z-10" />
                                                )}

                                                {/* EVENT HIGHLIGHT */}
                                                {!today && dayStyle && (
                                                    <View
                                                        style={{ backgroundColor: dayStyle.bg, borderColor: dayStyle.border }}
                                                        className="absolute inset-0.5 rounded-xl border"
                                                    />
                                                )}

                                                <Text className={`font-bold z-20 ${isSmallScreen ? 'text-base' : 'text-lg'} ${today ? 'text-white' : (dayStyle ? dayStyle.text : 'text-gray-800')}`}>
                                                    {displayHijri}
                                                </Text>
                                                <Text className={`text-[9px] font-medium z-20 ${today ? 'text-green-100' : 'text-gray-400'}`}>
                                                    {item.g}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </Animated.View>
                        )}

                        {/* Offline Badge */}
                        {isError && data && (
                            <Animated.View className="absolute -bottom-2 left-1/4 right-1/4 items-center z-50" entering={FadeInDown}>
                                <View className="bg-amber-100/90 border border-amber-200 px-3 py-1.5 rounded-full shadow-sm flex-row items-center">
                                    <View className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1.5" />
                                    <Text className="text-amber-800 text-[9px] font-bold tracking-tight uppercase">Offline Mode</Text>
                                </View>
                            </Animated.View>
                        )}
                    </View>
                </View>

                {/* SECTION 2: SCROLLABLE EVENTS AREA */}
                <View className="flex-1 border-t border-gray-100 mt-1 pt-3">
                    <View className="flex-row justify-between items-center mb-3">
                        <View>
                            <Text variant='medium' className="text-gray-900 text-sm font-bold tracking-tight">Special Occasions</Text>
                            <Text className="text-gray-400 text-[8px] uppercase tracking-[2px]">Lunar Highlights</Text>
                        </View>
                        <View className="bg-green-600 px-2.5 py-0.5 rounded-full shadow-sm">
                            <Text className="text-white text-[9px] font-bold uppercase">{currentMonthEvents.length} Days</Text>
                        </View>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        {currentMonthEvents.length > 0 ? (
                            currentMonthEvents.map((event: any, idx: any) => {
                                const style = eventStyles[event.hDay - currentOffset];
                                return (
                                    <View key={idx}
                                        style={{ backgroundColor: 'white', borderColor: style?.border || '#F3F4F6' }}
                                        className={`flex-row items-center mb-2.5 rounded-[24px] border shadow-xs relative overflow-hidden ${isSmallScreen ? 'p-3' : 'p-4'}`}
                                    >
                                        <View
                                            style={{ backgroundColor: style?.bg || '#F3F4F6' }}
                                            className="w-10 h-10 rounded-xl items-center justify-center mr-3"
                                        >
                                            <Text style={{ color: style?.text || '#9CA3AF' }} className="text-base font-bold">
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
                                <Text className="text-gray-400 text-[9px] uppercase mt-1">No special days</Text>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>

            {/* --- OFFSET MODAL --- */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={isOffsetModalVisible}
                onRequestClose={() => setIsOffsetModalVisible(false)}
            >
                <Pressable
                    className="flex-1 bg-black/40 justify-end"
                    onPress={() => setIsOffsetModalVisible(false)}
                >
                    <View className="bg-white rounded-t-[40px] p-8">
                        <View className="items-center mb-6">
                            <View className="w-12 h-1.5 bg-gray-200 rounded-full mb-6" />
                            <Text variant="semibold" className="text-gray-900 text-xl">Moon Sighting Adjustment</Text>
                            <Text className="text-gray-500 text-center mt-2 px-4">
                                Adjust the Hijri date if it doesn't match your local moon sighting.
                            </Text>
                        </View>

                        <View className="flex-row justify-center items-center bg-gray-50 rounded-3xl p-6 mb-8">
                            <TouchableOpacity
                                onPress={() => updateOffset(-1)}
                                className="w-14 h-14 bg-white rounded-2xl items-center justify-center shadow-sm"
                            >
                                <Icon name="minus" size={24} color="#1B5E20" />
                            </TouchableOpacity>

                            <View className="mx-10 items-center">
                                <Text className="text-4xl font-bold text-green-800">
                                    {currentOffset > 0 ? `+${currentOffset}` : currentOffset}
                                </Text>
                                <Text className="text-gray-400 font-bold text-[10px] uppercase">Days</Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => updateOffset(1)}
                                className="w-14 h-14 bg-white rounded-2xl items-center justify-center shadow-sm"
                            >
                                <Icon name="plus" size={24} color="#1B5E20" />
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            onPress={() => setIsOffsetModalVisible(false)}
                            className="bg-green-700 py-4 rounded-2xl items-center shadow-lg shadow-green-900/30"
                        >
                            <Text variant="semibold" className="text-white text-lg">Apply Settings</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

export default CalenderScreen;
