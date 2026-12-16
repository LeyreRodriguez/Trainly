import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { ProfileProvider } from '@/features/profile/profile-context';
import { migrateDatabase } from '@/lib/database/migrations';
import '@/lib/i18n';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="trainly.db" onInit={migrateDatabase}>
        <ProfileProvider>
          <AnimatedSplashOverlay />
          <AppTabs />
        </ProfileProvider>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
