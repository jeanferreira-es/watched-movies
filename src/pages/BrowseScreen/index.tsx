import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Chip from '../../components/Chip';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import FilterSheet from '../../components/FilterSheet';
import IconButton from '../../components/IconButton';
import MediaGrid from '../../components/MediaGrid';
import ScreenHeader from '../../components/ScreenHeader';
import SearchBar from '../../components/SearchBar';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import { useMediaInfinite, usePullToRefresh } from '../../services/queries';
import type { BrowsePreset } from '../../navigation/types';
import { spacing, useAppTheme } from '../../theme';
import type { MediaType } from '../../types/tmdb';
import {
  type Category,
  categoryOptions,
  countActiveFilters,
  DEFAULT_FILTERS,
  type MediaFilters,
  SORT_OPTIONS,
} from '../../utils/filters';

const CATEGORY_CAPTION: Record<Category, string> = {
  all: 'Populares agora',
  documentary: 'Documentários populares',
  reality: 'Realities populares',
};

interface Props {
  type: MediaType;
  title: string;
  placeholder: string;
  preset?: BrowsePreset;
}

/** Tela de navegação/busca compartilhada por Filmes ('movie') e Séries ('tv'). */
export default function BrowseScreen({ type, title, placeholder, preset }: Props) {
  const theme = useAppTheme();
  const tabBarHeight = useBottomTabBarHeight();

  const [text, setText] = useState('');
  const [filters, setFilters] = useState<MediaFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Veio de um atalho (ex.: "Estreias em breve" na Início): aplica o período uma vez por navegação.
  const [appliedPreset, setAppliedPreset] = useState<number | undefined>();
  if (preset?.at !== appliedPreset) {
    setAppliedPreset(preset?.at);
    if (preset?.preset || preset?.category) {
      setText('');
      setFilters({ ...DEFAULT_FILTERS, period: preset.preset ?? 'any', category: preset.category ?? 'all' });
    }
  }

  const query = useDebouncedValue(text.trim(), 400);
  const list = useMediaInfinite(type, query, filters);
  const { refreshing, onRefresh } = usePullToRefresh(list.refetch);

  const activeFilters = countActiveFilters(filters);
  const sortLabel = SORT_OPTIONS.find((option) => option.value === filters.sortBy)?.label ?? 'Populares';

  let caption: string;
  if (query) caption = `Resultados para “${query}”`;
  else if (activeFilters) caption = `${sortLabel} · ${activeFilters} ${activeFilters === 1 ? 'filtro' : 'filtros'}`;
  else caption = CATEGORY_CAPTION[filters.category ?? 'all'];

  const category = filters.category ?? 'all';
  const setCategory = (value: Category) => setFilters((prev) => ({ ...prev, category: value }));

  const empty = list.isError ? (
    <ErrorState error={list.error} onRetry={() => list.refetch()} />
  ) : (
    <EmptyState
      icon="magnify-close"
      title="Nada encontrado"
      message={query ? 'Tente outro título ou confira a grafia.' : 'Nenhum título com esses filtros. Que tal afrouxar algum?'}
      actionLabel={!query && activeFilters ? 'Limpar filtros' : undefined}
      onAction={() => setFilters({ ...DEFAULT_FILTERS, category })}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title}>
        <View style={styles.searchRow}>
          <SearchBar value={text} onChangeText={setText} placeholder={placeholder} />
          <IconButton
            name="tune-variant"
            badge={activeFilters}
            onPress={() => setFiltersOpen(true)}
            accessibilityLabel="Filtros"
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categoryOptions(type).map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={category === option.value}
              onPress={() => setCategory(option.value)}
            />
          ))}
        </ScrollView>
      </ScreenHeader>

      <MediaGrid
        items={list.items}
        type={type}
        bottomInset={tabBarHeight + spacing.xl}
        loading={list.isPending}
        loadingMore={list.isFetchingNextPage}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage && !list.isPlaceholderData) list.fetchNextPage();
        }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        empty={empty}
        header={
          list.items.length ? (
            <View style={styles.captionWrap}>
              <Text style={[styles.caption, { color: theme.textMuted }]}>{caption}</Text>
              {!!query && activeFilters > 0 && (
                <Text style={[styles.hint, { color: theme.textSubtle }]}>Os filtros não se aplicam à busca por nome.</Text>
              )}
            </View>
          ) : null
        }
      />

      {filtersOpen && (
        <FilterSheet
          type={type}
          initial={filters}
          onClose={() => setFiltersOpen(false)}
          onApply={(next) => {
            setFilters(next);
            setFiltersOpen(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categories: {
    gap: spacing.sm,
  },
  captionWrap: {
    marginBottom: spacing.md,
    gap: 2,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
  },
});
