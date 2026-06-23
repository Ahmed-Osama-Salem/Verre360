module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    './babel-plugin-disable-font-scaling.js',
    'react-native-worklets/plugin',
  ],
};
