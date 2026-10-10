import React, { useEffect, useMemo } from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  ImageSourcePropType,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

import Text from '../TextWrapper';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// ─── Geometry ───
const SVG_SIZE = 116;
const DISC_SIZE = 92;
const RING_STROKE = 4;
const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const CENTER = SVG_SIZE / 2;

const RING_COLORS = ['#F97316', '#FB923C', '#FBBF24'];

let ringIdCounter = 0;

type Props = {
  tint: string;
  icon?: ImageSourcePropType;
  emoji?: string;
  value: string | number;
  label: string;
  delay?: number;
  replayKey?: number;
  /** Optional. When provided, the circle becomes tappable. */
  onPress?: () => void;
};

export const StatCircle: React.FC<Props> = ({
  tint,
  icon,
  emoji,
  value,
  label,
  delay = 0,
  replayKey = 0,
  onPress,
}) => {
  const gradientId = useMemo(
    () => `ringGrad-${++ringIdCounter}-${Math.random().toString(36).slice(2, 6)}`,
    [],
  );

  const drawProgress = useSharedValue(0);

  useEffect(() => {
    drawProgress.value = 0;
    const timer = setTimeout(() => {
      drawProgress.value = withDelay(
        delay,
        withTiming(1, {
          duration: 1600,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        }),
      );
    }, 40);
    return () => clearTimeout(timer);
  }, [replayKey, delay, drawProgress]);

  const ringAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - drawProgress.value),
  }));

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      disabled={!onPress}
      onPress={onPress}
      style={styles.wrap}
    >
      <View style={styles.circleWrapper}>
        <Svg
          width={SVG_SIZE}
          height={SVG_SIZE}
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          style={styles.ringSvg}
        >
          <Defs>
            <SvgLinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={RING_COLORS[0]} />
              <Stop offset="0.5" stopColor={RING_COLORS[1]} />
              <Stop offset="1" stopColor={RING_COLORS[2]} />
            </SvgLinearGradient>
          </Defs>

          <Circle
            cx={CENTER}
            cy={CENTER}
            r={RING_RADIUS}
            stroke="rgba(0,0,0,0.05)"
            strokeWidth={RING_STROKE}
            fill="transparent"
          />

          <AnimatedCircle
            cx={CENTER}
            cy={CENTER}
            r={RING_RADIUS}
            stroke={`url(#${gradientId})`}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={[RING_CIRCUMFERENCE, RING_CIRCUMFERENCE]}
            strokeDashoffset={RING_CIRCUMFERENCE}
            animatedProps={ringAnimatedProps}
            rotation={-90}
            origin={`${CENTER}, ${CENTER}`}
          />
        </Svg>

        <View style={[styles.innerDisc, { backgroundColor: tint }]}>
          {emoji ? (
            <Text style={styles.emoji}>{emoji}</Text>
          ) : icon ? (
            <Image source={icon} style={styles.icon} resizeMode="contain" />
          ) : null}
          <Text variant="semibold" style={styles.value}>
            {value}
          </Text>
        </View>
      </View>

      <Text variant="regular" style={styles.label}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
  },
  circleWrapper: {
    width: SVG_SIZE,
    height: SVG_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  innerDisc: {
    width: DISC_SIZE,
    height: DISC_SIZE,
    borderRadius: DISC_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 40,
    height: 40,
    marginBottom: 1,
  },
  emoji: {
    fontSize: 38,
    lineHeight: 44,
    marginBottom: 1,
  },
  value: {
    color: '#111827',
    fontSize: 16,
    letterSpacing: -0.3,
  },
  label: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 8,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
