import { type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

/** Painel inferior com ordenação, gêneros, época e nota mínima. */
export default function FilterSheet({ type, initial, onApply, onClose }: Props) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const genres = useGenres(type);
  const [draft, setDraft] = useState<MediaFilters>(initial);
  const translateY = useAnimatedValue(height);

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 0,
      speed: 18,
    }).start();
  }, [translateY]);

  const update = (patch: Partial<MediaFilters>) => setDraft((prev) => ({ ...prev, ...patch }));

  const toggleGenre = (id: number) =>
    update({ genres: draft.genres.includes(id) ? draft.genres.filter((g) => g !== id) : [...draft.genres, id] });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: theme.overlay }]} onPress={onClose} accessibilityLabel="Fechar filtros" />

      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: theme.surface, maxHeight: height * 0.85, transform: [{ translateY }] },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Filtros</Text>
          <Pressable onPress={() => setDraft(DEFAULT_FILTERS)} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.reset, { color: theme.primary }]}>Limpar</Text>
          </Pressable>
        </View>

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

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md, borderTopColor: theme.border }]}>
          <PressableScale
            style={[styles.apply, { backgroundColor: theme.primary }]}
            onPress={() => onApply(draft)}
            accessibilityRole="button"
          >
            <Text style={[styles.applyText, { color: theme.onPrimary }]}>Ver resultados</Text>
          </PressableScale>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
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
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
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
