import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';

type Props = { gridWidth: number };

const ROWS = 6;
const COLS = 7;

export default function CalendarSkeleton({ gridWidth }: Props) {
  const shimmer = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cellSize = gridWidth / COLS;

  return (
    <View
      style={{
        width: gridWidth,
        height: cellSize * ROWS,
        overflow: 'hidden',
        backgroundColor: '#F1F5F9', // slate-100
        borderRadius: 20,
      }}
    >
      {Array.from({ length: ROWS }).map((_, r) => (
        <View key={`r-${r}`} style={{ flexDirection: 'row' }}>
          {Array.from({ length: COLS }).map((__, c) => (
            <View
              key={`c-${r}-${c}`}
              style={{
                width: cellSize,
                height: cellSize,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#E2E8F0', // slate-200 — clearly visible
                }}
              />
              <View
                style={{
                  width: 20,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: '#E2E8F0',
                  marginTop: 4,
                }}
              />
            </View>
          ))}
        </View>
      ))}

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              {
                translateX: shimmer.interpolate({
                  inputRange: [-1, 1],
                  outputRange: [-gridWidth, gridWidth],
                }),
              },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.75)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: gridWidth, flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}
