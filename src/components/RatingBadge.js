import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { radius, useAppTheme } from '../theme';
import { formatRating } from '../utils/media';

/** variant 'overlay' fica sobre imagens; 'plain' fica sobre a superfície do tema. */
export default function RatingBadge({ value, variant = 'overlay', style }) {
  const theme = useAppTheme();
  if (!value) return null;

  const overlay = variant === 'overlay';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: overlay ? 'rgba(10, 10, 18, 0.72)' : theme.surfaceAlt },
        style,
      ]}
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
