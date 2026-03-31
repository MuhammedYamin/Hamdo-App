import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';

const SkeletonItem = () => {
    const opacity = useRef(new Animated.Value(0.3)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, {
                    toValue: 0.7,
                    duration: 800,
                    useNativeDriver: true,
                    easing: Easing.inOut(Easing.ease),
                }),
                Animated.timing(opacity, {
                    toValue: 0.3,
                    duration: 800,
                    useNativeDriver: true,
                    easing: Easing.inOut(Easing.ease),
                }),
            ])
        ).start();
    }, []);

    return (
        <Animated.View 
            style={{ opacity }}
            className="w-[14%] aspect-square bg-gray-200 rounded-full mb-4 mx-[0.1%]" 
        />
    );
};

 const CalendarSkeleton = () => {
    const skeletonRows = Array.from({ length: 30 }, (_, i) => i);
    return (
        <View className="flex-row flex-wrap justify-start">
            {skeletonRows.map((i) => (
                <SkeletonItem key={i} />
            ))}
        </View>
    );
};

export default CalendarSkeleton;