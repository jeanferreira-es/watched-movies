import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StackActions, useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { useAppSelector } from '../store/hooks';
import { episodeCode, lastWatched, nextEpisode, progressCounts, selectShowProgress } from '../store/progressSlice';
import { radius, spacing, useAppTheme } from '../theme';
import type { MediaDetails } from '../types/tmdb';
import { formatShortDate } from '../utils/reminders';
import PressableScale from './PressableScale';

/** "Onde parei" de uma série: último visto, barra de progresso e atalho para o próximo episódio. */
export default function ShowProgressCard({ show }: { show: MediaDetails }) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const progress = useAppSelector((state) => selectShowProgress(state, show.id));
  const name = show.name ?? '';

  const firstSeason = (show.seasons ?? []).find((season) => season.season_number > 0 && season.episode_count > 0);
  const last = lastWatched(progress);
  const next = progress ? nextEpisode(progress) : firstSeason ? { season: firstSeason.season_number, episode: 1 } : null;
  const { watched, aired } = progressCounts(progress);
  const upToDate = !!progress && !next;
  const upcoming = show.next_episode_to_air;

  const open = (season: number, episode?: number) =>
    navigation.dispatch(StackActions.push('Season', { tvId: show.id, seasonNumber: season, showName: name, episodeNumber: episode }));

  if (!firstSeason) return null;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.top}>
        <MaterialCommunityIcons name="progress-check" size={22} color={theme.primary} />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: theme.text }]}>
            {last ? `Você parou em ${episodeCode(last)}` : 'Acompanhe esta série'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {!progress
              ? 'Marque os episódios que já viu para saber sempre onde parou.'
              : upToDate
                ? upcoming
                  ? `Em dia! Próximo episódio sai em ${formatShortDate(upcoming.air_date)}.`
                  : 'Em dia com todos os episódios lançados.'
                : `${watched} de ${aired} episódios vistos`}
          </Text>
        </View>
      </View>

      {!!progress && aired > 0 && (
        <View
          style={[styles.track, { backgroundColor: theme.surfaceAlt }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: aired, now: watched }}
        >
          <View style={[styles.fill, { backgroundColor: theme.green, width: `${Math.min(watched / aired, 1) * 100}%` }]} />
        </View>
      )}

      {next ? (
        <PressableScale
          onPress={() => open(next.season, next.episode)}
          style={[styles.button, { backgroundColor: theme.primary }]}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="play" size={20} color={theme.onPrimary} />
          <Text style={[styles.buttonText, { color: theme.onPrimary }]}>
            {progress ? `Continuar: ${episodeCode(next)}` : 'Começar a marcar episódios'}
          </Text>
        </PressableScale>
      ) : (
        last && (
          <PressableScale
            onPress={() => open(last.season, last.episode)}
            style={[styles.button, { backgroundColor: theme.surfaceAlt }]}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, { color: theme.text }]}>Ver episódios</Text>
          </PressableScale>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  top: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
