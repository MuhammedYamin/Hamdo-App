import React, { useEffect, useRef } from "react";
import { View, Animated } from "react-native";

export const QaTypingIndicator = ({ color = "#B45309" }: { color?: string }) => {
  const opacity1 = useRef(new Animated.Value(0.3)).current;
  const opacity2 = useRef(new Animated.Value(0.3)).current;
  const opacity3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const createAnimation = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
        ])
      );

    const a1 = createAnimation(opacity1, 0);
    const a2 = createAnimation(opacity2, 200);
    const a3 = createAnimation(opacity3, 400);

    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [opacity1, opacity2, opacity3]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 }}>
      <Animated.View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: color, opacity: opacity1 }} />
      <Animated.View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: color, opacity: opacity2 }} />
      <Animated.View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: color, opacity: opacity3 }} />
    </View>
  );
};
