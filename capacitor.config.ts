import type {CapacitorConfig} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cellate.openattendance',
  appName: 'OpenAttendance',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    path: 'android',
    allowMixedContent: false,
    backgroundColor: '#020617',
  },
};

export default config;
