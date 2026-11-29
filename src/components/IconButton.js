import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '../theme';
import PressableScale from './PressableScale';

export default function IconButton({ name, onPress, size = 22, color, background, style, accessibilityLabel }) {
  const theme = useAppTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, { backgroundColor: background ?? theme.surfaceAlt }, style]}
    >
      <MaterialCommunityIcons name={name} size={size} color={color ?? theme.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
