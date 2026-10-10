/* eslint-env jest */
// jest.setup.js
// Mocks for native-only libraries that can't run in the Jest environment.
// Loaded via jest.config.js setupFiles — applies to every test suite.

// ─── Reanimated + worklets ───
// Reanimated 4 split the worklet runtime into its own package. Both try to
// load a native module at import time, which crashes under Jest. We replace
// them with lightweight stubs that preserve the public API surface used by
// the app (shared values, animated styles, entering/exiting presets).
jest.mock('react-native-worklets', () => ({
  createSerializable: (fn) => fn,
  createSynchronizable: (v) => v,
  isShareableRef: () => false,
  makeShareableCloneRecursive: (v) => v,
  makeShareableCloneOnUIRecursive: (v) => v,
  runOnJS: (fn) => fn,
  runOnUI: (fn) => fn,
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const {
    View,
    Text,
    Image,
    ScrollView,
    FlatList,
    TouchableOpacity,
  } = require('react-native');

  // Animated component wrapper — returns the underlying RN component
  // so tests can still findTestID / getByText etc.
  const createAnimatedComponent = (C) => C;

  const noopEasing = () => 0;
  const noopEasingFactory = () => noopEasing;

  const ReanimatedMock = {
    __esModule: true,
    default: {
      View,
      Text,
      Image,
      ScrollView,
      FlatList,
      TouchableOpacity,
      createAnimatedComponent,
      call: () => {},
    },
    View,
    Text,
    Image,
    ScrollView,
    FlatList,
    TouchableOpacity,
    createAnimatedComponent,
    useSharedValue: (init) => ({ value: init }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useDerivedValue: (fn) => ({ value: fn() }),
    useAnimatedRef: () => React.createRef(),
    useAnimatedGestureHandler: () => ({}),
    useAnimatedScrollHandler: () => ({}),
    withTiming: (toValue) => toValue,
    withSpring: (toValue) => toValue,
    withDecay: (cfg) => cfg,
    withDelay: (_delay, value) => value,
    withSequence: (...values) => values[values.length - 1],
    withRepeat: (value) => value,
    cancelAnimation: () => {},
    interpolate: () => 0,
    Extrapolate: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    Easing: {
      linear: noopEasing,
      ease: noopEasing,
      quad: noopEasing,
      cubic: noopEasing,
      poly: noopEasingFactory,
      sin: noopEasing,
      circle: noopEasing,
      exp: noopEasing,
      bezier: noopEasingFactory,
      in: (e) => e,
      out: (e) => e,
      inOut: (e) => e,
    },
    // Entering/exiting animation presets — the app uses these with
    // `<Animated.View entering={FadeIn.duration(n)}>`.
    FadeIn: { duration: () => ({}) },
    FadeOut: { duration: () => ({}) },
    FadeInDown: { duration: () => ({}) },
    FadeInUp: { duration: () => ({}) },
    FadeOutDown: { duration: () => ({}) },
    FadeOutUp: { duration: () => ({}) },
    SlideInRight: { duration: () => ({}) },
    SlideOutRight: { duration: () => ({}) },
    runOnJS: (fn) => fn,
    runOnUI: (fn) => fn,
  };

  return ReanimatedMock;
});

// ─── Safe area context ───
// Provides deterministic insets so screens can render without needing a
// <SafeAreaProvider> wrapper in every test. Values are device-agnostic
// placeholders — tests never assert on inset values, they just need the
// hook to return something to avoid a "No safe area value available" crash.
jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };

  return {
    __esModule: true,
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    SafeAreaConsumer: ({ children }) => children(inset),
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets: inset, frame },
  };
});
