import React, { useMemo } from 'react';
import {
    Modal,
    View,
    TouchableOpacity,
    FlatList,
    StatusBar,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { generateMonthlyTimetable } from '../utils/generatePrayerConfigs';
import Text from "../components/TextWrapper";


interface MonthlyTimetableModalProps {
    isVisible: boolean;
    onClose: () => void;
    settings: any;
    locationInfo: any;
    cityName: string;
}

export const MonthlyTimetableModal: React.FC<MonthlyTimetableModalProps> = ({
    isVisible,
    onClose,
    settings,
    locationInfo,
    cityName,
}) => {
    const insets = useSafeAreaInsets();

    const current = new Date();
    const todayDay = current.getDate();

    const currentMonthName = current.toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    const timetableData = useMemo(() => {
        if (!isVisible) return [];
        return generateMonthlyTimetable(settings, locationInfo);
    }, [isVisible, settings, locationInfo]);

    const renderRow = ({ item }: { item: any }) => {
        const isToday = item.dayString === todayDay;

        const dayOfWeek = item.dateObject.toLocaleString('en-US', {
            weekday: 'short',
        });

        return (
            <View
                className={`
                    flex-row items-center
                    py-3 px-2 mb-2
                    rounded-2xl
                    border
                    ${isToday
                        ? 'bg-[#104832] border-[#0B3323] shadow-md shadow-emerald-900/20'
                        : 'bg-white/90 border-[#EAE7DF]'
                    }
                `}
            >
                {/* DATE COLUMN (Matches Header Width: 22%) */}
                <View className="w-[22%] flex-row items-center pl-1">
                    <View
                        className={`w-8 h-8 rounded-xl items-center justify-center ${
                            isToday ? 'bg-white/20' : 'bg-[#F2EFE9]'
                        }`}
                    >
                        <Text
                            className={`text-sm font-extrabold ${
                                isToday ? 'text-white' : 'text-[#2D312E]'
                            }`}
                        >
                            {item.dayString}
                        </Text>
                    </View>
                    <Text
                        className={`text-[11px] font-bold uppercase tracking-wider ml-1.5 ${
                            isToday ? 'text-emerald-200' : 'text-[#8C827A]'
                        }`}
                    >
                        {dayOfWeek}
                    </Text>
                </View>

                {/* PRAYER TIMES COLUMNS (Matches Header Widths) */}
                {item.prayers.map((prayer: any, idx: number) => {
                    const cleanTime = prayer.time.replace(/\s?(AM|PM)/gi, '');
                    return (
                        <View key={idx} className="flex-1 items-center justify-center px-0.5">
                            <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                className={`
                                    text-[12px] font-bold tracking-tight text-center
                                    ${isToday ? 'text-white' : 'text-[#1C201D]'}
                                `}
                            >
                                {cleanTime}
                            </Text>
                        </View>
                    );
                })}
            </View>
        );
    };

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
            statusBarTranslucent={true}
        >
            <StatusBar
                barStyle="dark-content"
                backgroundColor="transparent"
                translucent={true}
            />

            <View
                style={{
                    flex: 1,
                    backgroundColor: '#FAF9F5',
                    paddingTop: insets.top,
                }}
            >
                {/* HEADER SECTION */}
                <View className="bg-[#FAF9F5] px-4 pt-3 pb-3">
                    {/* TOP ACTION BAR */}
                    <View className="flex-row justify-between items-center pb-2">
                        <View className="flex-row items-center bg-[#EFECE6] px-3 py-1 rounded-full border border-[#E2DDD3]">
                            <Icon name="map-pin" size={12} color="#655E56" />
                            <Text className="text-xs font-bold text-[#655E56] ml-1.5 uppercase tracking-wider">
                                {cityName || 'Local Time'}
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.7}
                            className="w-9 h-9 rounded-full bg-[#EFECE6] items-center justify-center border border-[#E2DDD3]"
                        >
                            <Icon name="x" size={18} color="#2D312E" />
                        </TouchableOpacity>
                    </View>

                    {/* TITLE & MONTH DISPLAY */}
                    <View className="mt-1.5 flex-row justify-between items-end">
                        <View>
                            <Text className="text-[11px] font-extrabold uppercase tracking-[2px] text-[#104832]">
                                Monthly Timetable
                            </Text>
                            <Text className="text-2xl font-black text-[#1C201D] mt-0.5 tracking-tight">
                                {currentMonthName}
                            </Text>
                        </View>

                        <View className="bg-[#104832]/10 px-3 py-1 rounded-lg border border-[#104832]/20">
                            <Text className="text-xs font-bold text-[#104832]">
                                30 Days
                            </Text>
                        </View>
                    </View>

                    {/* STICKY COLUMN HEADERS */}
                    <View className="flex-row items-center mt-4 bg-[#EFECE6] px-2 py-3 rounded-2xl border border-[#E2DDD3]">
                        {/* DATE COLUMN HEADER (22% Width) */}
                        <View className="w-[22%] pl-2">
                <Text
                  variant='semibold'
                  className="text-[10px]  text-[#7A7268] uppercase tracking-wider">
                                Date
                            </Text>
                        </View>

                        {/* PRAYER NAME HEADERS */}
                        {['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name, i) => (
                            <View key={i} className="flex-1 items-center justify-center px-0.5">
                                <Text
                              numberOfLines={1}
                              variant='semibold'
                                    className="text-[9.5px]  text-[#7A7268] uppercase  text-center"
                                >
                                    {name}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* TIMETABLE LIST */}
                <FlatList
                    data={timetableData}
                    keyExtractor={(item) => item.dayString.toString()}
                    renderItem={renderRow}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 12,
                        paddingTop: 4,
                        /* EDGE-TO-EDGE NAV BAR PADDING */
                        paddingBottom: Math.max(insets.bottom + 20, 36),
                    }}
                    initialScrollIndex={todayDay > 4 ? todayDay - 3 : 0}
                    getItemLayout={(_, index) => ({
                        length: 64,
                        offset: 64 * index,
                        index,
                    })}
                />
            </View>
        </Modal>
    );
};
