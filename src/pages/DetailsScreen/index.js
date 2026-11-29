import { useFocusEffect } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../components/EmptyState';
import IconButton from '../../components/IconButton';
import Poster from '../../components/Poster';
import RatingBadge from '../../components/RatingBadge';
import { fetchDetails, imageUrl, isCancel } from '../../services/api';
import { radius, spacing, useAppTheme } from '../../theme';
import { crewNames, formatDate, formatRuntime, getDate, getOriginalTitle, getTitle, getYear } from '../../utils/media';

function Section({ title, children }) {
  const theme = useAppTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function InfoRow({ label, value, last }) {
  const theme = useAppTheme();
  if (!value) return null;
  return (
    <View style={[styles.infoRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <Text style={[styles.infoLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function CastMember({ person }) {
  const theme = useAppTheme();
  const uri = imageUrl(person.profile_path, 'w185');
  return (
    <View style={styles.cast}>
      <View style={[styles.castPhoto, { backgroundColor: theme.surfaceAlt }]}>
        {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
      </View>
      <Text numberOfLines={2} style={[styles.castName, { color: theme.text }]}>
        {person.name}
      </Text>
      {!!person.character && (
        <Text numberOfLines={1} style={[styles.castRole, { color: theme.textMuted }]}>
          {person.character}
        </Text>
      )}
    </View>
  );
}

export default function DetailsScreen({ route, navigation }) {
  const { id, type, item: initial } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [details, setDetails] = useState(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchDetails({ type, id, signal: controller.signal })
      .then((data) => {
        setDetails(data);
        setStatus('idle');
      })
      .catch((error) => {
        if (!isCancel(error)) setStatus('error');
      });
    return () => controller.abort();
  }, [type, id, attempt]);

  // Status bar clara sobre a imagem; volta ao padrão do tema ao sair da tela.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(theme.dark ? 'light' : 'dark');
    }, [theme.dark]),
  );

  const data = details ?? initial ?? {};
  const isMovie = type === 'movie';
  const heroHeight = Math.min(Math.round(width * 0.78), 460);
  const backdrop = imageUrl(data.backdrop_path ?? data.poster_path, 'w1280');

  const runtime = formatRuntime(isMovie ? data.runtime : data.episode_run_time?.[0]);
  const meta = [getYear(data), runtime, isMovie ? null : data.number_of_seasons && `${data.number_of_seasons} temp.`]
    .filter(Boolean)
    .join('  •  ');

  const direction = isMovie
    ? crewNames(details, ['Director'])
    : details?.created_by?.map((person) => person.name).join(', ') || null;
  const writing = crewNames(details, ['Screenplay', 'Writer', 'Story', 'Novel']);
  const photography = crewNames(details, ['Director of Photography']);
  const cast = details?.credits?.cast?.slice(0, 15) ?? [];
  const originalTitle = getOriginalTitle(data);

  const info = [
    originalTitle && originalTitle !== getTitle(data) && ['Título original', originalTitle],
    [isMovie ? 'Lançamento' : 'Estreia', formatDate(getDate(data))],
    [isMovie ? 'Direção' : 'Criação', direction],
    ['Roteiro', writing],
    ['Fotografia', photography],
    !isMovie && data.number_of_episodes && ['Episódios', String(data.number_of_episodes)],
    data.vote_count && ['Avaliações', `${data.vote_count.toLocaleString('pt-BR')} votos`],
  ].filter((row) => row && row[1]);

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

          {!!details?.tagline && <Text style={[styles.tagline, { color: theme.textMuted }]}>“{details.tagline}”</Text>}

          <Section title="Sinopse">
            <Text style={[styles.overview, { color: theme.textMuted }]}>
              {data.overview || 'A sinopse deste título ainda não está disponível em português.'}
            </Text>
          </Section>

          {status === 'loading' && <ActivityIndicator color={theme.primary} style={styles.loader} />}

          {status === 'error' && (
            <EmptyState
              icon="wifi-off"
              title="Não carregamos todos os detalhes"
              actionLabel="Tentar de novo"
              onAction={() => {
                setStatus('loading');
                setAttempt((n) => n + 1);
              }}
              style={styles.error}
            />
          )}

          {status === 'idle' && (
            <>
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
                  <FlatList
                    horizontal
                    data={cast}
                    keyExtractor={(person) => `${person.id}-${person.credit_id}`}
                    renderItem={({ item }) => <CastMember person={item} />}
                    ItemSeparatorComponent={() => <View style={{ width: spacing.md }} />}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.castList}
                    style={styles.castScroller}
                  />
                </Section>
              )}
            </>
          )}

          <Text style={[styles.attribution, { color: theme.textSubtle }]}>Dados e imagens: The Movie Database (TMDB)</Text>
        </View>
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
  tagline: {
    marginTop: spacing.lg,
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
  overview: {
    fontSize: 15,
    lineHeight: 23,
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
  castScroller: {
    marginHorizontal: -spacing.xl,
  },
  castList: {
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
  },
  castName: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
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
    borderRadius: 21,
    overflow: 'hidden',
  },
});
