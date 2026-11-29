import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { radius, useAppTheme } from '../theme';
import { formatRating } from '../utils/media';

interface Props {
  value?: number | null;
  /** 'overlay' fica sobre imagens; 'plain' fica sobre a superfície do tema. */
  variant?: 'overlay' | 'plain';
  style?: StyleProp<ViewStyle>;
}

export default function RatingBadge({ value, variant = 'overlay', style }: Props) {
  const theme = useAppTheme();
  if (!value) return null;

  const overlay = variant === 'overlay';

  return (
    <View
      style={[styles.badge, { backgroundColor: overlay ? 'rgba(10, 10, 18, 0.72)' : theme.surfaceAlt }, style]}
      accessibilityLabel={`Nota ${formatRating(value)}`}
    >
      <MaterialCommunityIcons name="star" size={12} color={theme.star} />
      <Text style={[styles.text, { color: overlay ? '#FFFFFF' : theme.text }]}>{formatRating(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
