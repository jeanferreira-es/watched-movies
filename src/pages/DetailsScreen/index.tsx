import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StackActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { setStatusBarStyle } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { Fragment, type ReactNode, useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ErrorState from '../../components/ErrorState';
import FolderPicker from '../../components/FolderPicker';
import IconButton from '../../components/IconButton';
import LibraryActions from '../../components/LibraryActions';
import Poster from '../../components/Poster';
import PosterRow from '../../components/PosterRow';
import PressableScale from '../../components/PressableScale';
import RatingBadge from '../../components/RatingBadge';
import ReminderButton from '../../components/ReminderButton';
import ShowProgressCard from '../../components/ShowProgressCard';
import type { RootStackScreenProps } from '../../navigation/types';
import { imageUrl } from '../../services/api';
import { useDetails } from '../../services/queries';
import { radius, spacing, useAppTheme } from '../../theme';
import type { CastMember, MediaDetails, MediaSummary, SeasonSummary, WatchProvider } from '../../types/tmdb';
import { seasonLabel, sortSeasons } from '../../utils/episodes';
import {
  crewNames,
  crewPeople,
  formatDate,
  formatRuntime,
  getDate,
  getOriginalTitle,
  getTitle,
  getYear,
  type PersonRef,
  pickTrailer,
} from '../../utils/media';

const REGION = 'BR';

function Section({ title, children, footer }: { title: string; children: ReactNode; footer?: string }) {
  const theme = useAppTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
      {!!footer && <Text style={[styles.sectionFooter, { color: theme.textSubtle }]}>{footer}</Text>}
    </View>
  );
}

type InfoValue = string | PersonRef[];

function InfoRow({ label, value, last }: { label: string; value: InfoValue; last: boolean }) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  return (
    <View style={[styles.infoRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <Text style={[styles.infoLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: theme.text }]}>
        {typeof value === 'string'
          ? value
          : value.map((person, index) => (
              <Fragment key={person.id}>
                <Text
                  style={{ color: theme.primary }}
                  onPress={() => navigation.dispatch(StackActions.push('Person', { id: person.id, name: person.name }))}
                  accessibilityRole="link"
                >
                  {person.name}
                </Text>
                {index < value.length - 1 ? ', ' : ''}
              </Fragment>
            ))}
      </Text>
    </View>
  );
}

function CastCard({ person }: { person: CastMember }) {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const uri = imageUrl(person.profile_path, 'w185');
  return (
    <PressableScale
      style={styles.cast}
      onPress={() => navigation.dispatch(StackActions.push('Person', { id: person.id, name: person.name }))}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${person.character ? `, ${person.character}` : ''}. Ver filmografia`}
    >
      <View style={[styles.castPhoto, { backgroundColor: theme.surfaceAlt }]}>
        {uri ? (
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <MaterialCommunityIcons name="account" size={36} color={theme.textSubtle} />
        )}
      </View>
      <Text numberOfLines={2} style={[styles.castName, { color: theme.text }]}>
        {person.name}
      </Text>
      {!!person.character && (
        <Text numberOfLines={1} style={[styles.castRole, { color: theme.textMuted }]}>
          {person.character}
        </Text>
      )}
    </PressableScale>
  );
}

function SeasonCard({ season, onPress }: { season: SeasonSummary; onPress: () => void }) {
  const theme = useAppTheme();
  const year = season.air_date?.slice(0, 4);
  return (
    <PressableScale
      style={styles.season}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${seasonLabel(season)}, ${season.episode_count} episódios. Ver notas dos episódios`}
    >
      <Poster path={season.poster_path} style={styles.seasonPoster}>
        <RatingBadge value={season.vote_average} style={styles.seasonBadge} />
      </Poster>
      <Text style={[styles.seasonName, { color: theme.text }]} numberOfLines={1}>
        {seasonLabel(season)}
      </Text>
      <Text style={[styles.seasonMeta, { color: theme.textMuted }]} numberOfLines={1}>
        {[`${season.episode_count} ep.`, year].filter(Boolean).join(' · ')}
      </Text>
    </PressableScale>
  );
}

function ProviderGroup({ label, providers }: { label: string; providers: WatchProvider[] }) {
  const theme = useAppTheme();
  if (!providers.length) return null;
  return (
    <View style={styles.providerGroup}>
      <Text style={[styles.providerLabel, { color: theme.textMuted }]}>{label}</Text>
      <View style={styles.providerLogos}>
        {providers.map((provider) => (
          <View key={provider.provider_id} accessible accessibilityLabel={provider.provider_name}>
            <Image
              source={{ uri: imageUrl(provider.logo_path, 'w92') ?? undefined }}
              style={[styles.providerLogo, { backgroundColor: theme.surfaceAlt }]}
              contentFit="cover"
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function WatchProviders({ details }: { details: MediaDetails }) {
  const theme = useAppTheme();
  const region = details['watch/providers']?.results?.[REGION];
  const byPriority = (list: WatchProvider[] = []) => [...list].sort((a, b) => a.display_priority - b.display_priority);
  const streaming = byPriority([...(region?.flatrate ?? []), ...(region?.free ?? []), ...(region?.ads ?? [])]);
  const rent = byPriority(region?.rent);
  const buy = byPriority(region?.buy);
  const hasAny = streaming.length + rent.length + buy.length > 0;

  return (
    <Section title="Onde assistir" footer={hasAny ? 'Disponibilidade no Brasil · dados JustWatch' : undefined}>
      {hasAny ? (
        <Pressable
          onPress={() => region?.link && WebBrowser.openBrowserAsync(region.link)}
          disabled={!region?.link}
          style={[styles.card, styles.providersCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="link"
          accessibilityHint="Abre a página com todas as opções"
        >
          <ProviderGroup label="Streaming" providers={streaming} />
          <ProviderGroup label="Alugar" providers={rent} />
          <ProviderGroup label="Comprar" providers={buy} />
        </Pressable>
      ) : (
        <Text style={[styles.muted, { color: theme.textMuted }]}>Não está disponível em streaming no Brasil no momento.</Text>
      )}
    </Section>
  );
}

export default function DetailsScreen({ route, navigation }: RootStackScreenProps<'Details'>) {
  const { id, type, item: initial } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const query = useDetails(type, id);
  const details = query.data;

  // Status bar clara sobre a imagem; volta ao padrão do tema ao sair da tela.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(theme.dark ? 'light' : 'dark');
    }, [theme.dark]),
  );

  const data: MediaSummary = details ?? initial ?? { id, poster_path: null, backdrop_path: null };
  const isMovie = type === 'movie';
  const heroHeight = Math.min(Math.round(width * 0.78), 460);
  const backdrop = imageUrl(data.backdrop_path ?? data.poster_path, 'w1280');

  const runtime = formatRuntime(isMovie ? details?.runtime : details?.episode_run_time?.[0]);
  const seasons = !isMovie && details?.number_of_seasons ? `${details.number_of_seasons} temp.` : null;
  const meta = [getYear(data), runtime, seasons].filter(Boolean).join('  •  ');

  const trailer = pickTrailer(details?.videos?.results);
  const direction: PersonRef[] = isMovie
    ? crewPeople(details, ['Director'])
    : (details?.created_by ?? []).map(({ id: personId, name }) => ({ id: personId, name }));
  const seasonList = sortSeasons(details?.seasons);
  const cast = details?.credits?.cast?.slice(0, 15) ?? [];
  const recommendations = details?.recommendations?.results?.length
    ? details.recommendations.results
    : (details?.similar?.results ?? []);
  const originalTitle = getOriginalTitle(data);

  const info = (
    [
      originalTitle !== getTitle(data) ? ['Título original', originalTitle] : null,
      [isMovie ? 'Lançamento' : 'Estreia', formatDate(getDate(data))],
      [isMovie ? 'Direção' : 'Criação', direction],
      ['Roteiro', crewPeople(details, ['Screenplay', 'Writer', 'Story', 'Novel'])],
      ['Fotografia', crewNames(details, ['Director of Photography'])],
      !isMovie && details?.number_of_episodes ? ['Episódios', String(details.number_of_episodes)] : null,
      details?.vote_count ? ['Avaliações', `${details.vote_count.toLocaleString('pt-BR')} votos`] : null,
    ] as ([string, InfoValue | null] | null)[]
  ).filter((row): row is [string, InfoValue] => !!row && !!row[1] && row[1].length > 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }} showsVerticalScrollIndicator={false}>
        <View style={{ height: heroHeight }}>
          {backdrop && <Image source={{ uri: backdrop }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />}
          <LinearGradient
            colors={['rgba(0, 0, 0, 0.45)', 'transparent', theme.background]}
            locations={[0, 0.4, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={styles.body}>
          <View style={styles.headline}>
            <Poster path={data.poster_path} style={[styles.poster, { borderColor: theme.background }]} />
            <View style={styles.headlineText}>
              <Text style={[styles.title, { color: theme.text }]}>{getTitle(data)}</Text>
              {!!meta && <Text style={[styles.meta, { color: theme.textMuted }]}>{meta}</Text>}
              <RatingBadge value={data.vote_average} variant="plain" style={styles.rating} />
            </View>
          </View>

          {!!details?.genres?.length && (
            <View style={styles.chips}>
              {details.genres.map((genre) => (
                <View key={genre.id} style={[styles.chip, { backgroundColor: theme.primarySoft }]}>
                  <Text style={[styles.chipText, { color: theme.primary }]}>{genre.name}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.actions}>
            <LibraryActions item={data} type={type} />
            <FolderPicker item={data} type={type} />
            <ReminderButton item={data} details={details} type={type} />
            {!isMovie && details && <ShowProgressCard show={details} />}
            {trailer && (
              <PressableScale
                style={[styles.trailer, { backgroundColor: theme.primary }]}
                onPress={() => WebBrowser.openBrowserAsync(`https://www.youtube.com/watch?v=${trailer.key}`)}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="play" size={22} color={theme.onPrimary} />
                <Text style={[styles.trailerText, { color: theme.onPrimary }]}>Assistir trailer</Text>
              </PressableScale>
            )}
          </View>

          {!!details?.tagline && <Text style={[styles.tagline, { color: theme.textMuted }]}>“{details.tagline}”</Text>}

          <Section title="Sinopse">
            <Text style={[styles.overview, { color: theme.textMuted }]}>
              {data.overview || 'A sinopse deste título ainda não está disponível em português.'}
            </Text>
          </Section>

          {seasonList.length > 0 && (
            <Section title="Temporadas" footer="Toque numa temporada para ver a nota de cada episódio.">
              <View style={styles.bleed}>
                <FlashList
                  horizontal
                  data={seasonList}
                  keyExtractor={(season) => String(season.id)}
                  renderItem={({ item }) => (
                    <SeasonCard
                      season={item}
                      onPress={() =>
                        navigation.dispatch(
                          StackActions.push('Season', {
                            tvId: id,
                            seasonNumber: item.season_number,
                            showName: getTitle(data),
                          }),
                        )
                      }
                    />
                  )}
                  ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bleedContent}
                />
              </View>
            </Section>
          )}

          {query.isPending && <ActivityIndicator color={theme.primary} style={styles.loader} />}

          {query.isError && !details && (
            <ErrorState error={query.error} onRetry={() => query.refetch()} style={styles.error} />
          )}

          {details && (
            <>
              <WatchProviders details={details} />

              {!!info.length && (
                <Section title="Ficha técnica">
                  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    {info.map(([label, value], index) => (
                      <InfoRow key={label} label={label} value={value} last={index === info.length - 1} />
                    ))}
                  </View>
                </Section>
              )}

              {!!cast.length && (
                <Section title="Elenco">
                  <View style={styles.bleed}>
                    <FlashList
                      horizontal
                      data={cast}
                      keyExtractor={(person) => person.credit_id}
                      renderItem={({ item }) => <CastCard person={item} />}
                      ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.bleedContent}
                    />
                  </View>
                </Section>
              )}
            </>
          )}
        </View>

        {recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, styles.rowTitle, { color: theme.text }]} accessibilityRole="header">
              Você também pode gostar
            </Text>
            <PosterRow items={recommendations.slice(0, 15)} type={type} />
          </View>
        )}

        <Text style={[styles.attribution, { color: theme.textSubtle }]}>Dados e imagens: The Movie Database (TMDB)</Text>
      </ScrollView>

      <View style={[styles.back, { top: insets.top + spacing.sm }]}>
        <BlurView intensity={40} tint="dark" style={styles.backBlur}>
          <IconButton
            name="arrow-left"
            color="#FFFFFF"
            background="rgba(0, 0, 0, 0.25)"
            onPress={() => navigation.goBack()}
            accessibilityLabel="Voltar"
          />
        </BlurView>
      </View>
    </View>
  );
}

const POSTER_WIDTH = 116;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    paddingHorizontal: spacing.xl,
    marginTop: -POSTER_WIDTH,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.lg,
  },
  poster: {
    width: POSTER_WIDTH,
    height: POSTER_WIDTH * 1.5,
    borderWidth: 3,
  },
  headlineText: {
    flex: 1,
    paddingBottom: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  meta: {
    marginTop: spacing.xs,
    fontSize: 14,
    fontWeight: '500',
  },
  rating: {
    marginTop: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  trailer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.pill,
  },
  trailerText: {
    fontSize: 16,
    fontWeight: '700',
  },
  tagline: {
    marginTop: spacing.xl,
    fontSize: 15,
    fontStyle: 'italic',
  },
  section: {
    marginTop: spacing.xxl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  sectionFooter: {
    marginTop: spacing.sm,
    fontSize: 12,
  },
  rowTitle: {
    paddingHorizontal: spacing.xl,
  },
  overview: {
    fontSize: 15,
    lineHeight: 23,
  },
  muted: {
    fontSize: 14,
  },
  loader: {
    marginTop: spacing.xxl,
  },
  error: {
    paddingVertical: spacing.xxl,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
  },
  providersCard: {
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  providerGroup: {
    gap: spacing.sm,
  },
  providerLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  providerLogos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  providerLogo: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: spacing.md,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  bleed: {
    marginHorizontal: -spacing.xl,
  },
  bleedContent: {
    paddingHorizontal: spacing.xl,
  },
  cast: {
    width: 84,
  },
  castPhoto: {
    width: 84,
    height: 84,
    borderRadius: 42,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  castName: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  season: {
    width: 104,
  },
  seasonPoster: {
    width: 104,
    height: 156,
  },
  seasonBadge: {
    position: 'absolute',
    top: spacing.xs + 2,
    left: spacing.xs + 2,
  },
  seasonName: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: '700',
  },
  seasonMeta: {
    marginTop: 1,
    fontSize: 12,
  },
  castRole: {
    marginTop: 2,
    fontSize: 12,
    textAlign: 'center',
  },
  attribution: {
    marginTop: spacing.xxl,
    fontSize: 12,
    textAlign: 'center',
  },
  back: {
    position: 'absolute',
    left: spacing.lg,
  },
  backBlur: {
    borderRadius: 23,
    overflow: 'hidden',
  },
});
