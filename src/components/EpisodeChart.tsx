import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { radius, spacing, useAppTheme } from '../theme';
import type { Episode } from '../types/tmdb';
import { isAired, type RatingTone, ratingTone } from '../utils/episodes';
import { formatRating } from '../utils/media';

const CHART_HEIGHT = 120;
const BAR_WIDTH = 24;
const MIN_SCALE = 4; // notas abaixo de 4 ficam com a barra mínima
const MAX_SCALE = 10;

interface Props {
  episodes: Episode[];
  now: Date;
  onPressEpisode?: (index: number) => void;
}

/** Barras com a nota de cada episódio, para ver de relance os altos e baixos da temporada. */
export default function EpisodeChart({ episodes, now, onPressEpisode }: Props) {
  const theme = useAppTheme();

  const toneColor: Record<RatingTone, string> = {
    great: theme.green,
    good: theme.primary,
    ok: theme.yellow,
    low: theme.red,
    none: theme.surfaceAlt,
  };

  const legend: { tone: RatingTone; label: string }[] = [
    { tone: 'great', label: '8,5+' },
    { tone: 'good', label: '7,5+' },
    { tone: 'ok', label: '6,5+' },
    { tone: 'low', label: 'abaixo' },
  ];

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bars}>
        {episodes.map((episode, index) => {
          const aired = isAired(episode, now);
          const tone = aired ? ratingTone(episode.vote_average, episode.vote_count) : 'none';
          const clamped = Math.min(Math.max(episode.vote_average, MIN_SCALE), MAX_SCALE);
          const height =
            tone === 'none' ? 6 : 8 + ((clamped - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * (CHART_HEIGHT - 8);
          const label =
            tone === 'none'
              ? `Episódio ${episode.episode_number}, ${aired ? 'sem nota' : 'ainda não exibido'}`
              : `Episódio ${episode.episode_number}, nota ${formatRating(episode.vote_average)}`;

          return (
            <Pressable
              key={episode.id}
              onPress={() => onPressEpisode?.(index)}
              style={styles.column}
              accessibilityRole="button"
              accessibilityLabel={label}
            >
              <Text style={[styles.value, { color: theme.textMuted }]}>
                {tone === 'none' ? '–' : formatRating(episode.vote_average)}
              </Text>
              <View style={styles.track}>
                <View style={[styles.bar, { height, backgroundColor: toneColor[tone] }]} />
              </View>
              <Text style={[styles.episode, { color: theme.textSubtle }]}>{episode.episode_number}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.legend}>
        {legend.map((item) => (
          <View key={item.tone} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: toneColor[item.tone] }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  bars: {
    paddingHorizontal: spacing.md,
    gap: 6,
  },
  column: {
    width: BAR_WIDTH,
    alignItems: 'center',
    gap: 4,
  },
  value: {
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: CHART_HEIGHT,
    justifyContent: 'flex-end',
  },
  bar: {
    width: BAR_WIDTH - 6,
    borderRadius: 6,
  },
  episode: {
    fontSize: 11,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
  },
});
