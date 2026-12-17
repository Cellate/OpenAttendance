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
    backgroundColor: '#4F46E5',
  },
};

export default config;
