import { useColorScheme } from 'react-native';
import { useSelector } from 'react-redux';
import { darkTheme, lightTheme } from './palette';

export * from './palette';

/** Resolve o tema atual a partir da preferência salva ('system' | 'light' | 'dark'). */
export function useAppTheme() {
  const mode = useSelector((state) => state.theme.mode);
  const systemScheme = useColorScheme();
  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
  return isDark ? darkTheme : lightTheme;
}
