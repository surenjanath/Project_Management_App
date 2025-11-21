module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Required for expo-router

      // Required for reanimated
      'react-native-reanimated/plugin',
    ],
  };
}; 