import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import EpisodeCard from '../../components/EpisodeCard';
import EpisodeChart from '../../components/EpisodeChart';
import ErrorState from '../../components/ErrorState';
import RatingBadge from '../../components/RatingBadge';
import type { RootStackScreenProps } from '../../navigation/types';
import { useDetails, useSeason } from '../../services/queries';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setHideEpisodeSpoilers } from '../../store/preferencesSlice';
import { radius, spacing, useAppTheme } from '../../theme';
import type { Episode } from '../../types/tmdb';
import { bestEpisode, seasonAverage, seasonLabel, sortSeasons } from '../../utils/episodes';
import { formatRating } from '../../utils/media';

/** Episódios de uma temporada: nota de cada um (lista e gráfico) e sinopses com proteção contra spoiler. */
export default function SeasonScreen({ route, navigation }: RootStackScreenProps<'Season'>) {
  const { tvId, showName } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const hideSpoilers = useAppSelector((state) => state.preferences.hideEpisodeSpoilers);

  const [seasonNumber, setSeasonNumber] = useState(route.params.seasonNumber);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  const [seasonOverviewRevealed, setSeasonOverviewRevealed] = useState(false);
  const [now] = useState(() => new Date());
  const listRef = useRef<FlashListRef<Episode>>(null);

  const show = useDetails('tv', tvId);
  const seasons = useMemo(() => sortSeasons(show.data?.seasons), [show.data]);
  const query = useSeason(tvId, seasonNumber);
  const season = query.data;
  const episodes = useMemo(() => season?.episodes ?? [], [season]);

  useEffect(() => {
    if (!showName && show.data?.name) navigation.setOptions({ title: show.data.name });
  }, [showName, show.data?.name, navigation]);

  const average = seasonAverage(episodes, now);
  const best = bestEpisode(episodes, now);
  const year = season?.air_date?.slice(0, 4);
  const overview = season?.overview?.trim();
  // A 1ª temporada costuma trazer só a premissa; as seguintes podem contar o que aconteceu antes.
  const overviewHidden = hideSpoilers && seasonNumber > 1 && !seasonOverviewRevealed;

  const reveal = (id: number) => setRevealed((prev) => new Set(prev).add(id));

  const header = (
    <View style={styles.header}>
      <View style={[styles.spoilerRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <MaterialCommunityIcons name={hideSpoilers ? 'eye-off-outline' : 'eye-outline'} size={22} color={theme.primary} />
        <View style={styles.spoilerText}>
          <Text style={[styles.spoilerTitle, { color: theme.text }]}>Modo sem spoiler</Text>
          <Text style={[styles.spoilerHint, { color: theme.textMuted }]}>
            Esconde sinopses e imagens dos episódios até você tocar.
          </Text>
        </View>
        <Switch
          value={hideSpoilers}
          onValueChange={(value) => {
            dispatch(setHideEpisodeSpoilers(value));
          }}
          trackColor={{ true: theme.primary, false: theme.surfaceAlt }}
          accessibilityLabel="Modo sem spoiler"
        />
      </View>

      {seasons.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seasonChips}>
          {seasons.map((item) => (
            <Chip
              key={item.id}
              label={seasonLabel(item)}
              selected={item.season_number === seasonNumber}
              onPress={() => {
                setSeasonNumber(item.season_number);
                setSeasonOverviewRevealed(false);
              }}
            />
          ))}
        </ScrollView>
      )}

      {season && (
        <View style={[styles.summary, query.isPlaceholderData && styles.stale]}>
          <Text style={[styles.seasonTitle, { color: theme.text }]} accessibilityRole="header">
            {seasonLabel(season)}
          </Text>
          <Text style={[styles.seasonMeta, { color: theme.textMuted }]}>
            {[year, `${episodes.length} episódios`].filter(Boolean).join(' · ')}
          </Text>

          {average !== null && (
            <View style={styles.stats}>
              <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>Média da temporada</Text>
                <RatingBadge value={average} variant="plain" />
              </View>
              {best && (
                <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.statLabel, { color: theme.textMuted }]}>Melhor episódio</Text>
                  <Text style={[styles.statValue, { color: theme.text }]} numberOfLines={1}>
                    E{best.episode_number} · {formatRating(best.vote_average)}
                  </Text>
                </View>
              )}
            </View>
          )}

          {!!overview &&
            (overviewHidden ? (
              <Pressable
                onPress={() => setSeasonOverviewRevealed(true)}
                style={[styles.reveal, { backgroundColor: theme.surfaceAlt }]}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="eye-off-outline" size={18} color={theme.textMuted} />
                <Text style={[styles.revealText, { color: theme.textMuted }]}>
                  Resumo escondido: pode contar o que houve nas temporadas anteriores. Toque para ver.
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.overview, { color: theme.textMuted }]}>{overview}</Text>
            ))}

          {episodes.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Notas por episódio</Text>
              <EpisodeChart
                episodes={episodes}
                now={now}
                onPressEpisode={(index) => listRef.current?.scrollToIndex({ index, animated: true, viewOffset: 12 })}
              />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Episódios</Text>
            </>
          )}
        </View>
      )}

      {query.isPending && <ActivityIndicator color={theme.primary} style={styles.loader} />}
      {query.isError && !season && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlashList
        ref={listRef}
        data={episodes}
        keyExtractor={(episode) => String(episode.id)}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <EpisodeCard
              episode={item}
              now={now}
              hidden={hideSpoilers && !revealed.has(item.id)}
              onReveal={() => reveal(item.id)}
            />
          </View>
        )}
        extraData={{ hideSpoilers, revealed }}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  spoilerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  spoilerText: {
    flex: 1,
  },
  spoilerTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  spoilerHint: {
    fontSize: 12,
    marginTop: 1,
  },
  seasonChips: {
    gap: spacing.sm,
  },
  summary: {
    gap: spacing.md,
  },
  stale: {
    opacity: 0.5,
  },
  seasonTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  seasonMeta: {
    fontSize: 14,
    marginTop: -spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stat: {
    flex: 1,
    gap: 6,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  overview: {
    fontSize: 15,
    lineHeight: 22,
  },
  reveal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  revealText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: spacing.sm,
  },
  loader: {
    marginVertical: spacing.xxl,
  },
  cell: {
    paddingBottom: spacing.md,
  },
});
