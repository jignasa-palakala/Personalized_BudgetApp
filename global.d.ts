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

// Victory Native type declarations
declare module 'victory-native' {
  export * from 'victory';
    export { default as VictoryArea } from 'victory-native/lib/victory-area';
    export { default as VictoryAxis } from 'victory-native/lib/victory-axis';
    export { default as VictoryBar } from 'victory-native/lib/victory-bar';
    export { default as VictoryChart } from 'victory-native/lib/victory-chart';
    export { default as VictoryLine } from 'victory-native/lib/victory-line';
    export { default as VictoryTheme } from 'victory-native/lib/victory-theme';
}