import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

const PULSE_MIN = 0.35;
const PULSE_MAX = 0.75;

interface BarProps {
  width: number | string;
  height: number;
  radius?: number;
  className?: string;
  style?: any;
}

// Reusable skeleton bar
const Bar: React.FC<BarProps> = ({
  width,
  height,
  radius = 8,
  className = '',
  style,
}) => (
  <View
    className={`bg-gray-200 ${className}`}
    style={[
      {
        width,
        height,
        borderRadius: radius,
      },
      style,
    ]}
  />
);

export const PrayerScreenSkeleton: React.FC = () => {
  const pulse = useRef(new Animated.Value(PULSE_MIN)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: PULSE_MAX,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: PULSE_MIN,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [pulse]);

  const rows = [0, 1, 2, 3, 4, 5];

  return (
    <Animated.View className="flex-1" style={{ opacity: pulse }}>
      {/* TOP / COUNTDOWN */}
      <View className="items-center pt-6">
        {/* "Next: Fajr" label */}
        <Bar width={100} height={12} radius={6} />

        {/* Countdown digits */}
        <Bar
          width={190}
          height={40}
          radius={10}
          className="mt-2.5"
        />
      </View>

      {/* ARC AREA */}
      <View className="h-[180px] items-center justify-center mt-5">
        <View
          className="w-[260px] h-[130px] border-[6px] border-gray-200 border-b-0 rounded-t-[130px]"
        />
      </View>

      {/* DATE */}
      <Bar
        width={220}
        height={16}
        radius={8}
        className="mt-3 self-center"
      />

      {/* PRAYER ROWS */}
      <View className="px-8 mt-5">
        {rows.map(i => (
          <Bar
            key={i}
            width="100%"
            height={56}
            radius={28}
            className="mb-3"
          />
        ))}
      </View>

      {/* FOOTER */}
      <View className="mt-auto flex-row items-center justify-between px-8 py-6">
        <Bar width={80} height={16} radius={8} />
        <Bar width={60} height={12} radius={6} />
        <Bar width={70} height={16} radius={8} />
      </View>
    </Animated.View>
  );
};
