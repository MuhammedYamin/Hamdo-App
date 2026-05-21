import React, { useMemo } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { generateMonthlyTimetable } from '../utils/generatePrayerConfigs';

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
        py-4 px-4 mb-2
        rounded-3xl
        border
        ${isToday
                        ? 'bg-black border-black'
                        : 'bg-white border-gray-100'
                    }
      `}
            >
                {/* DATE */}
                <View className="w-[18%]">
                    <Text
                        className={`
            text-lg font-bold
            ${isToday ? 'text-white' : 'text-black'}
          `}
                    >
                        {item.dayString}
                    </Text>

                    <Text
                        className={`
            text-xs mt-0.5 uppercase tracking-wider
            ${isToday ? 'text-gray-300' : 'text-gray-400'}
          `}
                    >
                        {dayOfWeek}
                    </Text>
                </View>

                {/* PRAYER TIMES */}
                {item.prayers.map((prayer: any, idx: number) => {
                    const cleanTime = prayer.time.replace(/\s?(AM|PM)/gi, '');
                    return (
                        <View key={idx} className="flex-1 items-center">
                            <Text
                                className={`
                text-[13px] font-semibold
                ${isToday ? 'text-white' : 'text-gray-800'}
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
        >
            <View
                style={{
                    flex: 1,
                    backgroundColor: '#F6F6F7',
                    paddingTop: insets.top,
                }}
            >
                <View className="bg-white border-b border-gray-100 px-4 pt-2 pb-5">

                    {/* TOP HEADER */}
                    <View className="flex-row justify-between items-start px-2 pt-2">
                        <View className="flex-1 pr-4">
                            <Text className="text-[30px] font-black tracking-tight text-black">
                                Prayer Times
                            </Text>

                            <Text className="text-base font-semibold text-gray-700 mt-1">
                                {currentMonthName}
                            </Text>

                            <Text className="text-sm text-gray-400 mt-1">
                                {cityName}
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            className="
        w-11 h-11
        rounded-full
        bg-gray-100
        items-center
        justify-center
        border border-gray-200
      "
                        >
                            <Icon name="x" size={20} color="#111" />
                        </TouchableOpacity>
                    </View>

                    {/* COLUMN HEADERS */}
                    <View
                        className="
      flex-row items-center
      mt-5
      bg-gray-50
      px-4 py-4
      rounded-3xl
      border border-gray-100
    "
                    >
                        <View className="w-[18%]">
                            <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">
                                Date
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Fajr
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Sunrise
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Dhuhr
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Asr
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Maghrib
                            </Text>
                        </View>

                        <View className="flex-1 items-center">
                            <Text className="text-[11px] font-bold text-gray-500 uppercase">
                                Isha
                            </Text>
                        </View>
                    </View>
                </View>

                {/* LIST */}
                <FlatList
                    data={timetableData}
                    keyExtractor={(item) => item.dayString.toString()}
                    renderItem={renderRow}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 12,
                        paddingBottom: insets.bottom + 24,
                        paddingTop: 6,
                    }}
                    initialScrollIndex={todayDay > 4 ? todayDay - 3 : 0}
                    getItemLayout={(_, index) => ({
                        length: 74,
                        offset: 74 * index,
                        index,
                    })}
                />
            </View>
        </Modal>
    );
};