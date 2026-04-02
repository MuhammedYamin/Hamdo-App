import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient'; // Or react-native-linear-gradient

const { width } = Dimensions.get('window');
const CONTAINER_WIDTH = width - 32; // Adjust based on your padding

const SkeletonItem = () => (
    <View className="w-[14.2%] aspect-square items-center justify-center mb-2">
        <View className="w-10 h-10 bg-gray-200 rounded-2xl" />
        <View className="w-6 h-2 bg-gray-100 rounded-full mt-1" />
    </View>
);

const CalendarSkeleton = () => {
    const translateX = useRef(new Animated.Value(-CONTAINER_WIDTH)).current;

    useEffect(() => {
        Animated.loop(
            Animated.timing(translateX, {
                toValue: CONTAINER_WIDTH,
                duration: 1500,
                easing: Easing.bezier(0.4, 0, 0.2, 1),
                useNativeDriver: true,
            })
        ).start();
    }, []);

    const skeletonItems = Array.from({ length: 35 }, (_, i) => i);

    return (
        <View className="relative overflow-hidden bg-white rounded-3xl p-2 border border-gray-100">
            {/* The Grid of Items */}
            <View className="flex-row flex-wrap">
                {skeletonItems.map((i) => (
                    <SkeletonItem key={i} />
                ))}
            </View>

            {/* The Animated Glow Overlay */}
            <Animated.View
                style={[
                    StyleSheet.absoluteFill,
                    {
                        transform: [{ translateX }],
                        width: CONTAINER_WIDTH,
                    },
                ]}
            >
                <LinearGradient
                    colors={['transparent', 'rgba(255, 255, 255, 0.5)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1 }}
                />
            </Animated.View>
        </View>
    );
};

export default CalendarSkeleton;