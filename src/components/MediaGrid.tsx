import { FlashList } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';
import { spacing, useAppTheme } from '../theme';
import type { MediaSummary, MediaType } from '../types/tmdb';
import PosterCard from './PosterCard';
import Skeleton from './Skeleton';

export const GRID_PADDING = spacing.xl;
const GAP = spacing.md;

export function columnsFor(width: number) {
  if (width >= 1000) return 6;
  if (width >= 700) return 4;
  return 3;
}

interface Props {
  items: MediaSummary[];
  type?: MediaType;
  /** Legenda por item no lugar do ano (ex.: personagem na filmografia). */
  subtitleFor?: (item: MediaSummary) => string;
  bottomInset: number;
  header?: ReactElement | null;
  empty?: ReactElement | null;
  loading?: boolean;
  loadingMore?: boolean;
  onEndReached?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** Grade responsiva de pôsteres com FlashList (reciclagem de células). */
export default function MediaGrid({
  items,
  type,
  subtitleFor,
  bottomInset,
  header,
  empty,
  loading,
  loadingMore,
  onEndReached,
  refreshing = false,
  onRefresh,
}: Props) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const columns = columnsFor(width);
  // Cada célula ocupa 1/columns da largura útil; o espaçamento vem do padding interno da célula.
  const cellWidth = (width - (GRID_PADDING - GAP / 2) * 2) / columns;
  const cardWidth = Math.floor(cellWidth - GAP);

  const skeleton = (
    <View style={styles.skeletonGrid}>
      {Array.from({ length: columns * 3 }).map((_, i) => (
        <Skeleton key={i} width={cardWidth} height={cardWidth * 1.5} />
      ))}
    </View>
  );

  return (
    <FlashList
      key={columns}
      data={items}
      numColumns={columns}
      keyExtractor={(item) => `${item.media_type ?? type}-${item.id}`}
      renderItem={({ item }) => (
        <View style={styles.cell}>
          <PosterCard item={item} type={type} width={cardWidth} subtitle={subtitleFor?.(item)} />
        </View>
      )}
      contentContainerStyle={{ paddingHorizontal: GRID_PADDING - GAP / 2, paddingBottom: bottomInset }}
      ListHeaderComponent={header ? <View style={styles.inset}>{header}</View> : null}
      ListEmptyComponent={loading ? skeleton : empty}
      ListFooterComponent={loadingMore ? <ActivityIndicator style={styles.footer} color={theme.primary} /> : null}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} /> : undefined
      }
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  cell: {
    paddingHorizontal: GAP / 2,
    paddingBottom: spacing.lg,
  },
  inset: {
    paddingHorizontal: GAP / 2,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    rowGap: spacing.xl,
    paddingHorizontal: GAP / 2,
  },
  footer: {
    marginVertical: spacing.xl,
  },
});
