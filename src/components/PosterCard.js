import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text } from 'react-native';
import { spacing, useAppTheme } from '../theme';
import { getTitle, getYear } from '../utils/media';
import Poster from './Poster';
import PressableScale from './PressableScale';
import RatingBadge from './RatingBadge';

export default function PosterCard({ item, type, width = 128, style }) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const mediaType = item.media_type ?? type;
  const year = getYear(item);

  return (
    <PressableScale
      style={[{ width }, style]}
      onPress={() => navigation.navigate('Details', { id: item.id, type: mediaType, item })}
      accessibilityRole="button"
      accessibilityLabel={`${getTitle(item)}${year ? `, ${year}` : ''}`}
    >
      <Poster path={item.poster_path} style={{ width, height: width * 1.5 }}>
        <RatingBadge value={item.vote_average} style={styles.badge} />
      </Poster>
      <Text numberOfLines={2} style={[styles.title, { color: theme.text }]}>
        {getTitle(item)}
      </Text>
      {!!year && <Text style={[styles.year, { color: theme.textMuted }]}>{year}</Text>}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  year: {
    marginTop: 2,
    fontSize: 12,
  },
});
