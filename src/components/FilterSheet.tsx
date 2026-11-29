import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useGenres } from '../services/queries';
import { radius, spacing, useAppTheme } from '../theme';
import type { MediaType } from '../types/tmdb';
import {
  DEFAULT_FILTERS,
  type MediaFilters,
  PERIOD_OPTIONS,
  RATING_OPTIONS,
  SORT_OPTIONS,
} from '../utils/filters';
import Chip from './Chip';
import PressableScale from './PressableScale';
import Sheet from './Sheet';

interface Props {
  type: MediaType;
  initial: MediaFilters;
  onApply: (filters: MediaFilters) => void;
  onClose: () => void;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.text }]}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

/** Painel com ordenação, gêneros, época e nota mínima. */
export default function FilterSheet({ type, initial, onApply, onClose }: Props) {
  const theme = useAppTheme();
  const genres = useGenres(type);
  const [draft, setDraft] = useState<MediaFilters>(initial);

  const update = (patch: Partial<MediaFilters>) => setDraft((prev) => ({ ...prev, ...patch }));

  const toggleGenre = (id: number) =>
    update({ genres: draft.genres.includes(id) ? draft.genres.filter((g) => g !== id) : [...draft.genres, id] });

  return (
    <Sheet
      title="Filtros"
      onClose={onClose}
      headerAction={
        <Pressable onPress={() => setDraft({ ...DEFAULT_FILTERS, category: draft.category })} hitSlop={10} accessibilityRole="button">
          <Text style={[styles.reset, { color: theme.primary }]}>Limpar</Text>
        </Pressable>
      }
      footer={
        <PressableScale
          style={[styles.apply, { backgroundColor: theme.primary }]}
          onPress={() => onApply(draft)}
          accessibilityRole="button"
        >
          <Text style={[styles.applyText, { color: theme.onPrimary }]}>Ver resultados</Text>
        </PressableScale>
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Group title="Ordenar por">
          {SORT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.sortBy === option.value}
              onPress={() => update({ sortBy: option.value })}
            />
          ))}
        </Group>

        <Group title="Gêneros">
          {genres.isPending ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            genres.data?.map((genre) => (
              <Chip
                key={genre.id}
                label={genre.name}
                selected={draft.genres.includes(genre.id)}
                onPress={() => toggleGenre(genre.id)}
              />
            ))
          )}
        </Group>

        <Group title="Lançamento">
          {PERIOD_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.period === option.value}
              onPress={() => update({ period: option.value })}
            />
          ))}
        </Group>

        <Group title="Nota mínima">
          {RATING_OPTIONS.map((option) => (
            <Chip
              key={option.label}
              label={option.label}
              selected={draft.minRating === option.value}
              onPress={() => update({ minRating: option.value })}
            />
          ))}
        </Group>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reset: {
    fontSize: 15,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  group: {
    gap: spacing.md,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  apply: {
    alignItems: 'center',
    paddingVertical: spacing.lg - 2,
    borderRadius: radius.pill,
  },
  applyText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
