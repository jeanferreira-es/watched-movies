import { useColorScheme } from 'react-native';
import { useAppSelector } from '../store/hooks';
import { type AppTheme, darkTheme, lightTheme } from './palette';

export * from './palette';

/** Resolve o tema atual a partir da preferência salva ('system' | 'light' | 'dark'). */
export function useAppTheme(): AppTheme {
  const mode = useAppSelector((state) => state.theme.mode);
  const systemScheme = useColorScheme();
  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
  return isDark ? darkTheme : lightTheme;
}
