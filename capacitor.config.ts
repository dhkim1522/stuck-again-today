import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dhplay.stuckagaintoday',
  appName: '오늘도 물렸다',
  webDir: 'out/chapters',
  // IndexedDB is scoped to this origin. Keep it stable across app updates.
  server: {
    hostname: 'stuck-again-today.invalid',
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  android: {
    backgroundColor: '#0d0b1a',
  },
  ios: {
    backgroundColor: '#0d0b1a',
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      style: 'DARK',
    },
  },
};

export default config;
