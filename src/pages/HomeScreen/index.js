import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import BackdropCard from '../../components/BackdropCard';
import EmptyState from '../../components/EmptyState';
import IconButton from '../../components/IconButton';
import PosterCard from '../../components/PosterCard';
import ScreenHeader from '../../components/ScreenHeader';
import SectionHeader from '../../components/SectionHeader';
import Skeleton from '../../components/Skeleton';
import { fetchList, fetchTrending } from '../../services/api';
import { radius, spacing, useAppTheme } from '../../theme';

const GAP = spacing.md;

async function fetchHome() {
  const [trending, movies, series] = await Promise.all([
    fetchTrending(),
    fetchList({ type: 'movie' }),
    fetchList({ type: 'tv' }),
  ]);
  return { trending: trending.slice(0, 10), movies: movies.results, series: series.results };
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function PosterRow({ items, type, loading }) {
  if (loading) {
    return (
      <View style={[styles.rowContent, { flexDirection: 'row' }]}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={128} height={192} style={{ marginRight: GAP }} />
        ))}
      </View>
    );
  }

  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <PosterCard item={item} type={type} />}
      ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
      contentContainerStyle={styles.rowContent}
      showsHorizontalScrollIndicator={false}
    />
  );
}

const LISTS = [
  { key: 'unfinished', title: 'Não finalizados', icon: 'pause', colorKey: 'yellow' },
  { key: 'unwatched', title: 'Quero assistir', icon: 'bookmark-outline', colorKey: 'blue' },
  { key: 'favorites', title: 'Favoritos', icon: 'heart', colorKey: 'red' },
  { key: 'watched', title: 'Assistidos', icon: 'check', colorKey: 'green' },
];

function MyLists() {
  const theme = useAppTheme();

  return (
    <View style={styles.listGrid}>
      {LISTS.map((list) => (
        <View key={list.key} style={[styles.listTile, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.listIcon, { backgroundColor: theme[list.colorKey] }]}>
            <MaterialCommunityIcons name={list.icon} size={16} color="#11111B" />
          </View>
          <Text style={[styles.listTitle, { color: theme.text }]} numberOfLines={1}>
            {list.title}
          </Text>
          <Text style={[styles.listCount, { color: theme.textMuted }]}>0 títulos</Text>
        </View>
      ))}
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const theme = useAppTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - spacing.xl * 2, 520);

  const [data, setData] = useState({ trending: [], movies: [], series: [] });
  const [status, setStatus] = useState('loading'); // loading | refreshing | error | idle

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchHome()
      .then((result) => {
        if (!active) return;
        setData(result);
        setStatus('idle');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const load = (mode) => {
    setStatus(mode);
    setAttempt((n) => n + 1);
  };

  const loading = status === 'loading';

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: tabBarHeight + spacing.xl }}
      refreshControl={
        <RefreshControl refreshing={status === 'refreshing'} onRefresh={() => load('refreshing')} tintColor={theme.primary} />
      }
    >
      <ScreenHeader
        eyebrow={greeting()}
        title="O que vamos ver hoje?"
        right={<IconButton name="cog-outline" onPress={() => navigation.navigate('Settings')} accessibilityLabel="Configurações" />}
      />

      {status === 'error' && !data.trending.length ? (
        <EmptyState
          icon="wifi-off"
          title="Não foi possível carregar"
          message="Verifique sua conexão e tente novamente."
          actionLabel="Tentar de novo"
          onAction={() => load('loading')}
        />
      ) : (
        <>
          <SectionHeader title="Em alta hoje" style={styles.firstSection} />
          {loading ? (
            <View style={styles.rowContent}>
              <Skeleton width={cardWidth} height={Math.round(cardWidth * 0.6)} radius={radius.xl} />
            </View>
          ) : (
            <FlatList
              horizontal
              data={data.trending}
              keyExtractor={(item) => `${item.media_type}-${item.id}`}
              renderItem={({ item }) => <BackdropCard item={item} width={cardWidth} />}
              ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
              contentContainerStyle={styles.rowContent}
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + GAP}
              snapToAlignment="start"
              decelerationRate="fast"
            />
          )}

          <SectionHeader title="Minhas listas" style={styles.section} />
          <MyLists />

          <SectionHeader title="Filmes populares" onAction={() => navigation.navigate('Movies')} style={styles.section} />
          <PosterRow items={data.movies} type="movie" loading={loading} />

          <SectionHeader title="Séries populares" onAction={() => navigation.navigate('Series')} style={styles.section} />
          <PosterRow items={data.series} type="tv" loading={loading} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  firstSection: {
    marginTop: spacing.sm,
  },
  section: {
    marginTop: spacing.xxl,
  },
  rowContent: {
    paddingHorizontal: spacing.xl,
  },
  listGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.xl,
    gap: GAP,
  },
  listTile: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  listCount: {
    marginTop: 2,
    fontSize: 13,
  },
});
