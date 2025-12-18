// global.d.ts
import 'react-native';

declare module 'react-native' {
  interface Global {
    Expo: any;
    ExpoModules: any;
    __expo: any;
  }
}

declare global {
  var Expo: any;
  var ExpoModules: any;
  var __expo: any;
}