import React, { useState, useMemo, useEffect } from 'react';
import { View, TouchableOpacity, Dimensions, Modal, Pressable } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/Feather';
import Text from '../../../components/TextWrapper';
import { getHijriCalendar } from '../../../services/calenderApi';
import { getHijriOffset, saveHijriOffset } from '../../../utils/storage'; // Added saveHijriOffset


const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CalenderScreen = () => {
    const navigation = useNavigation();
    const isFocused = useIsFocused();
    const queryClient = useQueryClient(); // Initialize it here
    

    // States
    const [viewDate, setViewDate] = useState(new Date());
const [currentOffset, setCurrentOffset] = useState(() => {
    const saved = getHijriOffset();
    console.log("Initializing Screen with Offset:", saved); 
    return saved;
});
    const [isOffsetModalVisible, setIsOffsetModalVisible] = useState(false);

    // Sync offset from MMKV when screen focuses
    useEffect(() => {
        if (isFocused) setCurrentOffset(getHijriOffset());
    }, [isFocused]);

    const { data, isLoading, refetch } = useQuery({
queryKey: ['hijri-calendar', viewDate.getMonth() + 1, viewDate.getFullYear(), currentOffset],
        queryFn: () => getHijriCalendar(
            viewDate.getMonth() + 1,
            viewDate.getFullYear(),
            12.97,
            77.59
        ),
        staleTime: 1000 * 60 * 60 * 24,
    });


    // change month 
    const changeMonth = (direction: 'prev' | 'next') => {
        const newDate = new Date(viewDate);
        newDate.setMonth(viewDate.getMonth() + (direction === 'next' ? 1 : -1));
        setViewDate(newDate);
    };

    // Handle Offset Change
const updateOffset = (val: number) => {
  setCurrentOffset((prev) => {
        const newOffset = prev + val; // Increment/Decrement existing value
        
        // 1. Save the NEW calculated value to MMKV
        saveHijriOffset(newOffset);
        
        // 2. Return the new value to update UI state
        return newOffset;
    });
    // 3. Force React Query to re-calculate everything immediately
    queryClient.invalidateQueries({ queryKey: ['hijri-calendar'] });
    queryClient.invalidateQueries({ queryKey: ['hijri-today'] });
};


    const isToday = (dateStr: string) => {
        const today = new Date().toISOString().split('T')[0];
        return dateStr === today;
    };

    // Logic for Hero Card and Grid (unchanged but using updated currentOffset)

    const { data: todayData } = useQuery({
    queryKey: ['hijri-today'],
    queryFn: () => getHijriCalendar(
        new Date().getMonth() + 1, 
        new Date().getFullYear(), 
        12.97, 77.59
    ),
    staleTime: 1000 * 60 * 60 * 12, // Cache for 12 hours
});



const todayHijriString = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    // We look specifically in 'todayData', not the grid 'data'
    const match = todayData?.find((item: any) => item.date === todayStr);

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
            if (monthIndex === 11) year++; // Year rollover
        } else if (day < 1) {
            day = 29; 
            monthName = HIJRI_MONTHS[(monthIndex - 1 + 12) % 12];
            if (monthIndex === 0) year--; // Year roll-back
        }
        return `${day} ${monthName} ${year}`;
    }
    return "Loading..."; 
}, [todayData, currentOffset]);

    const displayMonthTitle = useMemo(() => {
        if (!data || data.length === 0) return "Loading...";
        const firstMonth = data[0].m;
        const lastMonth = data[data.length - 1].m;
        return firstMonth === lastMonth ? firstMonth : `${firstMonth} / ${lastMonth}`;
    }, [data]);

    const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const paddingSlots = useMemo(() => {
        if (!data || data.length === 0) return [];
        const index = weekDays.findIndex(d => data[0].weekday.startsWith(d));
        return Array.from({ length: index }, (_, i) => i);
    }, [data]);

    return (
        <View className="flex-1 bg-[#121212]">
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }} end={{ x: 1.2, y: 0.5 }}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.6 }}
            />

            {/* Header */}
            <View className="flex-row justify-between items-center px-6 pt-3 mt-10">
                <TouchableOpacity onPress={() => navigation.goBack()} className="w-10 h-10 bg-white/20 rounded-full items-center justify-center">
                    <Icon name="arrow-left" size={24} color="white" />
                </TouchableOpacity>
                <Text variant='semibold' className="text-white text-xl">Hijri Calendar</Text>

                {/* Offset Settings Trigger */}
                <TouchableOpacity
                    onPress={() => setIsOffsetModalVisible(true)}
                    className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                >
                    <Icon name="settings" size={20} color="white" />
                </TouchableOpacity>
            </View>

            {/* Hero Section */}
            <View className="px-6 pb-4 mt-4">
                <View className="bg-white/10 p-5 rounded-[30px] border border-white/20 backdrop-blur-md">
                    <Text className="text-green-300 text-xs font-bold tracking-widest mb-1 uppercase">Today</Text>
                    <Text variant='semibold' className="text-white text-3xl">{todayHijriString}</Text>
                    <View className="flex-row items-center mt-1">
                        <Icon name="calendar" size={14} color="#A7F3D0" />
                        <Text className="text-green-100/70 ml-2 text-sm">
                            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Calendar Sheet */}
            {/* Calendar White Sheet */}
            <View className="flex-1 bg-[#F8FAFC] rounded-t-[45px] shadow-2xl mt-4 px-6 pt-8">
                {/* Month Navigator */}
                <View className="flex-row justify-between items-center mb-8 bg-gray-50 p-2 rounded-2xl">
                    <TouchableOpacity onPress={() => changeMonth('prev')} className="bg-white p-3 rounded-xl shadow-sm">
                        <Icon name="chevron-left" size={20} color="#1B5E20" />
                    </TouchableOpacity>

                    <View className="items-center">
                        <Text className="text-gray-900 font-bold text-lg">{displayMonthTitle}</Text>
                        {currentOffset !== 0 && (
                            <Text className="text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full mt-1">
                                MOON ADJ: {currentOffset > 0 ? `+${currentOffset}` : currentOffset}D
                            </Text>
                        )}
                    </View>

                    <TouchableOpacity onPress={() => changeMonth('next')} className="bg-white p-3 rounded-xl shadow-sm">
                        <Icon name="chevron-right" size={20} color="#1B5E20" />
                    </TouchableOpacity>
                </View>

                {/* Week Headers */}
                <View className="flex-row justify-between mb-4 px-2">
                    {weekDays.map(day => (
                        <Text key={day} className="text-gray-400 text-[10px] font-bold tracking-widest w-[14.2%] text-center">{day}</Text>
                    ))}
                </View>

                {/* The Grid */}
                {isLoading ? (
                    <View className="flex-1 justify-center items-center"><Text>Loading...</Text></View>
                ) : (
                    <View className="flex-row flex-wrap">
                        {paddingSlots.map((_, idx) => (
                            <View key={`pad-${idx}`} className="w-[14.2%] aspect-square" />
                        ))}

                        {data.map((item: any, index: number) => {
                            const today = isToday(item.date);
                            const isNewMonth = index > 0 && item.m !== data[index - 1].m;
                            const displayHijri = (item.h + currentOffset) > 30 ? 1 : (item.h + currentOffset) < 1 ? 30 : (item.h + currentOffset);

                            return (
                                <TouchableOpacity key={item.date} className="w-[14.2%] aspect-square items-center justify-center relative mb-2">
                                    {/* Month Transition Label */}
                                    {isNewMonth && (
                                        <View className="absolute -top-3 left-0 right-0 items-center">
                                            <Text className="text-[7px] font-bold text-green-600 bg-green-50 px-1 rounded-sm uppercase">{item.m}</Text>
                                        </View>
                                    )}

                                    {/* Today's Circle */}
                                    {today && (
                                        <View className="absolute inset-1 bg-green-600 rounded-2xl shadow-lg shadow-green-900/40" />
                                    )}

                                    <Text className={`text-lg font-bold ${today ? 'text-white' : 'text-gray-800'}`}>{displayHijri}</Text>
                                    <Text className={`text-[9px] font-medium ${today ? 'text-green-100' : 'text-gray-400'}`}>{item.g}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}

                {/* Subtle Footer */}
                <View className="mt-auto mb-10 items-center">
                    <View className="h-1.5 w-12 bg-gray-200 rounded-full overflow-hidden">
                        <View className="h-full w-1/3 bg-green-600 rounded-full" />
                    </View>
                </View>
            </View>

            {/* --- PREMIUM OFFSET MODAL --- */}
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