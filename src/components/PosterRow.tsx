import { FlashList } from '@shopify/flash-list';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme';
import type { MediaSummary, MediaType } from '../types/tmdb';
import PosterCard from './PosterCard';
import Skeleton from './Skeleton';

const CARD_WIDTH = 128;
const GAP = spacing.md;

interface Props {
  items?: MediaSummary[];
  type?: MediaType;
  loading?: boolean;
  caption?: 'year' | 'date';
  /** Legenda por item no lugar do ano (ex.: próximo episódio). */
  subtitleFor?: (item: MediaSummary) => string | undefined;
}

/** Fileira horizontal de pôsteres. */
export default function PosterRow({ items = [], type, loading, caption, subtitleFor }: Props) {
  if (loading) {
    return (
      <View style={[styles.content, styles.skeletons]}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={CARD_WIDTH} height={CARD_WIDTH * 1.5} />
        ))}
      </View>
    );
  }

  return (
    <FlashList
      horizontal
      data={items}
      keyExtractor={(item) => `${item.media_type ?? type}-${item.id}`}
      renderItem={({ item }) => <PosterCard item={item} type={type} width={CARD_WIDTH} caption={caption} subtitle={subtitleFor?.(item)} />}
      ItemSeparatorComponent={Separator}
      contentContainerStyle={styles.content}
      showsHorizontalScrollIndicator={false}
    />
  );
}

function Separator() {
  return <View style={{ width: GAP }} />;
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
  },
  skeletons: {
    flexDirection: 'row',
    gap: GAP,
    overflow: 'hidden',
  },
});
