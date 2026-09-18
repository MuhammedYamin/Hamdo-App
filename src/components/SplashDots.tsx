// src/components/SplashDots.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

interface Props {
  color?: string;
  dotSize?: number;
  gap?: number;
  duration?: number;
}

export const SplashDots: React.FC<Props> = ({
  color = '#059669',
  dotSize = 9,
  gap = 10,
  duration = 1500,        // full cycle for all three bumps
}) => {
  const driver = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(driver, {
        toValue: 1,
        duration,
        easing: Easing.linear,     // linear so phase offsets stay exact
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [driver, duration]);

  // Each dot bumps during its own 1/3 slot of the cycle.
  // driver 0 → 1 covers three bumps: [0, 1/3], [1/3, 2/3], [2/3, 1].
  const phases: Array<{
    inputRange: number[];
    outputRangeY: number[];
    outputRangeO: number[];
  }> = [
    // Dot 1 — bumps in first third (peak at driver 0.166 ≈ 250ms)
    {
      inputRange: [0, 0.166, 0.333, 1],
      outputRangeY: [0, -7, 0, 0],
      outputRangeO: [0.35, 1, 0.35, 0.35],
    },
    // Dot 2 — bumps in second third (peak at driver 0.5 ≈ 750ms)
    {
      inputRange: [0, 0.333, 0.5, 0.666, 1],
      outputRangeY: [0, 0, -7, 0, 0],
      outputRangeO: [0.35, 0.35, 1, 0.35, 0.35],
    },
    // Dot 3 — bumps in final third (peak at driver 0.833 ≈ 1250ms)
    {
      inputRange: [0, 0.666, 0.833, 1],
      outputRangeY: [0, 0, -7, 0],
      outputRangeO: [0.35, 0.35, 1, 0.35],
    },
  ];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {phases.map((p, i) => {
        const translateY = driver.interpolate({
          inputRange: p.inputRange,
          outputRange: p.outputRangeY,
        });
        const opacity = driver.interpolate({
          inputRange: p.inputRange,
          outputRange: p.outputRangeO,
        });

        return (
          <Animated.View
            key={i}
            style={{
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: color,
              marginHorizontal: gap / 2,
              opacity,
              transform: [{ translateY }],
            }}
          />
        );
      })}
    </View>
  );
};
