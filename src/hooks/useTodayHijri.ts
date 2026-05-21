// hooks/useTodayHijri.ts
import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';
import { getHijriCalendar } from '../services/calenderApi'; 
import { getHijriOffset } from '../utils/storage';   

export const useTodayHijri = () => {
    const isFocused = useIsFocused();
    const [currentOffset, setCurrentOffset] = useState(() => getHijriOffset());

    // Keep offset synchronized when user navigates back to HomeScreen
    useEffect(() => {
        if (isFocused) {
            setCurrentOffset(getHijriOffset());
        }
    }, [isFocused]);

    // Fetch current month's calendar data (Cached via React Query)
    const { data: globalTodayData, isLoading } = useQuery({
        queryKey: ['hijri-today', currentOffset],
        queryFn: () => getHijriCalendar(
            new Date().getMonth() + 1,
            new Date().getFullYear(),
            12.97,
            77.59
        ),
        staleTime: 1000 * 60 * 60 * 24, // 24 Hours cache lock
    });

    const parsedHijriObject = useMemo(() => {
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

            // Bounds adjustments for the offset shifting
            if (day > 30) {
                day = 1;
                monthName = HIJRI_MONTHS[(monthIndex + 1) % 12];
                if (monthIndex === 11) year++;
            } else if (day < 1) {
                day = 29;
                monthName = HIJRI_MONTHS[(monthIndex - 1 + 12) % 12];
                if (monthIndex === 0) year--;
            }

            return { day, monthName, year: `${year} AH`, isLoading: false };
        }

        return { day: "--", monthName: "Loading...", year: "----", isLoading };
    }, [globalTodayData, currentOffset, isLoading]);

    return parsedHijriObject;
};