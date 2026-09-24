module.exports = {
  preset: 'react-native',
  moduleNameMapper: {
    '\\.(css)$': '<rootDir>/__mocks__/styleMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(' +
      'react-native|' +
      '@react-native|' +
      '@react-native-community|' +
      '@react-navigation|' +
      'react-native-.*|' +
      'react-native-keychain|' +
      '@notifee|' +
      '@testing-library/react-native' +
    ')/)',
  ],
};
