import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';
import DetailsScreen from './pages/DetailsScreen';
import SettingsScreen from './pages/SettingsScreen';
import TabScreen from './pages/TabScreen';
import { useAppTheme } from './theme';

const Stack = createNativeStackNavigator();

export default function Routes() {
  const theme = useAppTheme();
  const hydrated = useSelector((state) => state.theme.hydrated);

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

  // Evita "piscar" o tema errado enquanto a preferência salva é carregada.
  if (!hydrated) return null;

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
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
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Configurações', headerLargeTitle: true }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
