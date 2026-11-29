import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useAppTheme } from '../theme';
import type { IconName } from './icons';
import PressableScale from './PressableScale';

interface Props {
  name: IconName;
  onPress?: () => void;
  size?: number;
  color?: string;
  background?: string;
  /** Número exibido num selo no canto (ex.: filtros ativos). */
  badge?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
}

export default function IconButton({ name, onPress, size = 22, color, background, badge, style, accessibilityLabel }: Props) {
  const theme = useAppTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${accessibilityLabel} (${badge} ativos)` : accessibilityLabel}
      style={[styles.button, { backgroundColor: background ?? theme.surfaceAlt }, style]}
    >
      <MaterialCommunityIcons name={name} size={size} color={color ?? theme.text} />
      {!!badge && (
        <View style={[styles.badge, { backgroundColor: theme.primary, borderColor: theme.background }]}>
          <Text style={[styles.badgeText, { color: theme.onPrimary }]}>{badge}</Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
