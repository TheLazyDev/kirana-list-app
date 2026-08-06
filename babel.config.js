module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [

      // Reanimated v4: worklets plugin replaces react-native-reanimated/plugin
      'react-native-worklets/plugin',
      // Unistyles v3: Babel plugin must process all files under src/
      // It transforms StyleSheet.create calls into Unistyles-aware versions
      ['react-native-unistyles/plugin', { root: 'src' }],
      ["inline-import", { "extensions": [".sql"] }],
    ],
  };
};
