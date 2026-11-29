import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import type { ComponentType } from 'react';
import { Platform, StyleSheet } from 'react-native';
import type { IconName } from '../../components/icons';
import type { TabParamList } from '../../navigation/types';
import { useAppTheme } from '../../theme';
import HomeScreen from '../HomeScreen';
import MovieScreen from '../MovieScreen';
import SerieScreen from '../SerieScreen';
import SharedScreen from '../SharedScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const TABS: { name: keyof TabParamList; title: string; component: ComponentType<any>; icon: [IconName, IconName] }[] = [
  { name: 'Home', title: 'Início', component: HomeScreen, icon: ['home-variant', 'home-variant-outline'] },
  { name: 'Movies', title: 'Filmes', component: MovieScreen, icon: ['movie-open', 'movie-open-outline'] },
  { name: 'Series', title: 'Séries', component: SerieScreen, icon: ['television-classic', 'television'] },
  { name: 'Shared', title: 'Indicados', component: SharedScreen, icon: ['account-heart', 'account-heart-outline'] },
];

export default function TabScreen() {
  const theme = useAppTheme();
  const isIOS = Platform.OS === 'ios';

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSubtle,
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          position: 'absolute',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.border,
          backgroundColor: isIOS ? 'transparent' : theme.tabBar,
          elevation: 0,
        },
        tabBarBackground: isIOS
          ? () => (
              <BlurView
                tint={theme.dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
                intensity={90}
                style={StyleSheet.absoluteFill}
              />
            )
          : undefined,
      }}
    >
      {TABS.map(({ name, title, component, icon }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            title,
            tabBarIcon: ({ focused, color, size }) => (
              <MaterialCommunityIcons name={focused ? icon[0] : icon[1]} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});
