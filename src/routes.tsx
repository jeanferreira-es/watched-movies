import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { LIST_BY_KEY } from './constants/lists';
import NotificationRouter, { navigationRef } from './navigation/NotificationRouter';
import type { RootStackParamList } from './navigation/types';
import DetailsScreen from './pages/DetailsScreen';
import FolderScreen from './pages/FolderScreen';
import ListScreen from './pages/ListScreen';
import PersonScreen from './pages/PersonScreen';
import SeasonScreen from './pages/SeasonScreen';
import SettingsScreen from './pages/SettingsScreen';
import TabScreen from './pages/TabScreen';
import { notificationsSupported } from './services/notifications';
import { useAppSelector } from './store/hooks';
import { useAppTheme } from './theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function Routes() {
  const theme = useAppTheme();
  const hydrated = useAppSelector(
    (state) => state.theme.hydrated && state.library.hydrated && state.reminders.hydrated &&
      state.preferences.hydrated &&
      state.progress.hydrated,
  );
  const [navigationReady, setNavigationReady] = useState(false);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.background).catch(() => {});
  }, [theme.background]);

  const navigationTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.primary,
        background: theme.background,
        card: theme.surface,
        text: theme.text,
        border: theme.border,
        notification: theme.primary,
      },
    };
  }, [theme]);

  // Evita "piscar" o tema errado enquanto os dados salvos são carregados.
  if (!hydrated) return null;

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme} onReady={() => setNavigationReady(true)}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {notificationsSupported && navigationReady && <NotificationRouter />}
      <Stack.Navigator
        screenOptions={{
          headerShadowVisible: false,
          headerTintColor: theme.text,
          headerStyle: { backgroundColor: theme.background },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="Tabs" component={TabScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="Details"
          component={DetailsScreen}
          options={{ headerShown: false, animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default' }}
        />
        <Stack.Screen
          name="List"
          component={ListScreen}
          options={({ route }) => ({ title: LIST_BY_KEY[route.params.list].title, headerLargeTitle: true })}
        />
        <Stack.Screen name="Folder" component={FolderScreen} options={{ title: 'Pasta', headerLargeTitle: true }} />
        <Stack.Screen
          name="Person"
          component={PersonScreen}
          options={({ route }) => ({ title: route.params.name ?? '' })}
        />
        <Stack.Screen
          name="Season"
          component={SeasonScreen}
          options={({ route }) => ({ title: route.params.showName ?? 'Temporada' })}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Configurações', headerLargeTitle: true }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
