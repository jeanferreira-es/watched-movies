import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { imageUrl } from '../services/api';
import { radius, spacing, useAppTheme } from '../theme';
import type { Episode } from '../types/tmdb';
import { isAired } from '../utils/episodes';
import { formatRuntime } from '../utils/media';
import { formatShortDate } from '../utils/reminders';
import RatingBadge from './RatingBadge';

interface Props {
  episode: Episode;
  now: Date;
  /** Modo sem spoiler ativo e o usuário ainda não pediu para ver este episódio. */
  hidden: boolean;
  onReveal: () => void;
  /** Marcado como visto pelo usuário. */
  watched?: boolean;
  /** Ausente quando o episódio ainda não pode ser marcado (não exibido ou série carregando). */
  onToggleWatched?: () => void;
}

export default function EpisodeCard({ episode, now, hidden, onReveal, watched = false, onToggleWatched }: Props) {
  const theme = useAppTheme();
  const aired = isAired(episode, now);
  const still = imageUrl(episode.still_path, 'w342');
  const meta = [`E${episode.episode_number}`, formatShortDate(episode.air_date), formatRuntime(episode.runtime)]
    .filter(Boolean)
    .join(' · ');
  const overview = episode.overview?.trim();

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: watched ? theme.green : theme.border }]}>
      <View style={styles.top}>
        <View style={[styles.still, { backgroundColor: theme.surfaceAlt }]}>
          {still ? (
            <Image
              source={{ uri: still }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
              blurRadius={hidden ? 40 : 0}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <MaterialCommunityIcons name="television-classic" size={24} color={theme.textSubtle} />
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.meta, { color: theme.textMuted }]}>{meta}</Text>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
            {episode.name}
          </Text>
          {aired ? (
            episode.vote_count > 0 ? (
              <View style={styles.rating}>
                <RatingBadge value={episode.vote_average} variant="plain" />
                <Text style={[styles.votes, { color: theme.textSubtle }]}>
                  {episode.vote_count === 1 ? '1 voto' : `${episode.vote_count} votos`}
                </Text>
              </View>
            ) : (
              <Text style={[styles.votes, { color: theme.textSubtle }]}>Ainda sem notas</Text>
            )
          ) : (
            <Text style={[styles.upcoming, { color: theme.primary }]}>Ainda não exibido</Text>
          )}
        </View>

        {onToggleWatched && (
          <Pressable
            onPress={onToggleWatched}
            hitSlop={8}
            style={[styles.check, { backgroundColor: watched ? theme.green : theme.surfaceAlt }]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: watched }}
            accessibilityLabel={`Episódio ${episode.episode_number} visto`}
          >
            <MaterialCommunityIcons name="check" size={22} color={watched ? '#0B0B12' : theme.textSubtle} />
          </Pressable>
        )}
      </View>

      {!overview ? (
        <Text style={[styles.overview, { color: theme.textSubtle }]}>Sem sinopse em português.</Text>
      ) : hidden ? (
        <Pressable
          onPress={onReveal}
          style={[styles.reveal, { backgroundColor: theme.surfaceAlt }]}
          accessibilityRole="button"
          accessibilityHint="Mostra a sinopse e a imagem do episódio"
        >
          <MaterialCommunityIcons name="eye-off-outline" size={18} color={theme.textMuted} />
          <Text style={[styles.revealText, { color: theme.textMuted }]}>Sinopse escondida · toque para ver</Text>
        </Pressable>
      ) : (
        <Text style={[styles.overview, { color: theme.textMuted }]}>{overview}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.md,
  },
  top: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  check: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  still: {
    width: 128,
    height: 72,
    borderRadius: radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  votes: {
    fontSize: 12,
  },
  upcoming: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  overview: {
    fontSize: 14,
    lineHeight: 20,
  },
  reveal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
  },
  revealText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
