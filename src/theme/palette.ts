export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

const status = {
  yellow: '#FBBF24',
  blue: '#38BDF8',
  red: '#FB7185',
  green: '#4ADE80',
  star: '#FACC15',
};

export type StatusColor = 'yellow' | 'blue' | 'red' | 'green';

export const lightTheme = {
  dark: false as boolean,
  background: '#F5F5FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EAEAF2',
  border: 'rgba(17, 17, 27, 0.08)',
  text: '#11111B',
  textMuted: 'rgba(17, 17, 27, 0.62)',
  textSubtle: 'rgba(17, 17, 27, 0.4)',
  primary: '#7C3AED',
  primarySoft: 'rgba(124, 58, 237, 0.12)',
  onPrimary: '#FFFFFF',
  tabBar: 'rgba(255, 255, 255, 0.92)',
  shadow: 'rgba(17, 17, 27, 0.12)',
  overlay: 'rgba(10, 10, 18, 0.45)',
  ...status,
};

export type AppTheme = typeof lightTheme;

export const darkTheme: AppTheme = {
  dark: true,
  background: '#0B0B12',
  surface: '#15151F',
  surfaceAlt: '#1E1E2A',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F4F4F8',
  textMuted: 'rgba(244, 244, 248, 0.64)',
  textSubtle: 'rgba(244, 244, 248, 0.4)',
  primary: '#A78BFA',
  primarySoft: 'rgba(167, 139, 250, 0.16)',
  onPrimary: '#0B0B12',
  tabBar: 'rgba(21, 21, 31, 0.94)',
  shadow: 'rgba(0, 0, 0, 0.5)',
  overlay: 'rgba(0, 0, 0, 0.6)',
  ...status,
};
