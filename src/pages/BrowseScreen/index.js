import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import EmptyState from '../../components/EmptyState';
import PosterCard from '../../components/PosterCard';
import ScreenHeader from '../../components/ScreenHeader';
import SearchBar from '../../components/SearchBar';
import Skeleton from '../../components/Skeleton';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import useMediaList from '../../hooks/useMediaList';
import { spacing, useAppTheme } from '../../theme';

const GAP = spacing.md;
const PADDING = spacing.xl;

function columnsFor(width) {
  if (width >= 1000) return 6;
  if (width >= 700) return 4;
  return 3;
}

/** Tela de navegação/busca compartilhada por Filmes (type 'movie') e Séries (type 'tv'). */
export default function BrowseScreen({ type, title, placeholder, emptyMessage }) {
  const theme = useAppTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();

  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 400);
  const { items, status, loadMore, refresh, retry } = useMediaList(type, query);

  const columns = columnsFor(width);
  const itemWidth = Math.floor((width - PADDING * 2 - GAP * (columns - 1)) / columns);

  const renderEmpty = () => {
    if (status === 'loading') {
      return (
        <View style={styles.skeletonGrid}>
          {Array.from({ length: columns * 3 }).map((_, i) => (
            <Skeleton key={i} width={itemWidth} height={itemWidth * 1.5} />
          ))}
        </View>
      );
    }
    if (status === 'error') {
      return (
        <EmptyState
          icon="wifi-off"
          title="Algo deu errado"
          message="Não conseguimos falar com o TMDB agora."
          actionLabel="Tentar de novo"
          onAction={retry}
        />
      );
    }
    return <EmptyState icon="magnify-close" title="Nada encontrado" message={emptyMessage} />;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title}>
        <SearchBar value={text} onChangeText={setText} placeholder={placeholder} />
      </ScreenHeader>

      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <PosterCard item={item} type={type} width={itemWidth} />}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + spacing.xl }]}
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        ListHeaderComponent={
          items.length ? (
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              {query ? `Resultados para “${query}”` : 'Populares agora'}
            </Text>
          ) : null
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          status === 'loadingMore' ? <ActivityIndicator style={styles.footer} color={theme.primary} /> : null
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl refreshing={status === 'refreshing'} onRefresh={refresh} tintColor={theme.primary} />
        }
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: PADDING,
    flexGrow: 1,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    rowGap: spacing.xl,
  },
  footer: {
    marginVertical: spacing.xl,
  },
});
