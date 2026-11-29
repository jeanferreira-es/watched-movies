import { StackActions, useNavigation } from '@react-navigation/native';
import { type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';
import { spacing, useAppTheme } from '../theme';
import type { MediaSummary, MediaType } from '../types/tmdb';
import { getMediaType, getTitle, getYear } from '../utils/media';
import Poster from './Poster';
import PressableScale from './PressableScale';
import RatingBadge from './RatingBadge';

interface Props {
  item: MediaSummary;
  type?: MediaType;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

export default function PosterCard({ item, type, width = 128, style }: Props) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const mediaType = getMediaType(item, type);
  const year = getYear(item);

  return (
    <PressableScale
      style={[{ width }, style]}
      // push (e não navigate) para permitir abrir um título a partir de outro, nas recomendações
      onPress={() => navigation.dispatch(StackActions.push('Details', { id: item.id, type: mediaType, item }))}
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
