import { StackActions, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing } from '../theme';
import type { MediaSummary } from '../types/tmdb';
import { getMediaType, getTitle, getYear } from '../utils/media';
import Poster from './Poster';
import PressableScale from './PressableScale';
import RatingBadge from './RatingBadge';

export default function BackdropCard({ item, width }: { item: MediaSummary; width: number }) {
  const navigation = useNavigation();
  const height = Math.round(width * 0.6);
  const type = getMediaType(item);
  const year = getYear(item);

  return (
    <PressableScale
      style={{ width }}
      scaleTo={0.98}
      onPress={() => navigation.dispatch(StackActions.push('Details', { id: item.id, type, item }))}
      accessibilityRole="button"
      accessibilityLabel={getTitle(item)}
    >
      <Poster path={item.backdrop_path ?? item.poster_path} size="w780" radius={radius.xl} style={{ width, height }}>
        <LinearGradient
          colors={['transparent', 'rgba(5, 5, 10, 0.15)', 'rgba(5, 5, 10, 0.88)']}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.content}>
          <View style={styles.meta}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{type === 'tv' ? 'Série' : 'Filme'}</Text>
            </View>
            <RatingBadge value={item.vote_average} />
            {!!year && <Text style={styles.year}>{year}</Text>}
          </View>
          <Text numberOfLines={2} style={styles.title}>
            {getTitle(item)}
          </Text>
        </View>
      </Poster>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    gap: spacing.sm,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tag: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  year: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
