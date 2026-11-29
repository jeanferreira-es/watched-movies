import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { FlashList } from '@shopify/flash-list';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import BackdropCard from '../../components/BackdropCard';
import EmptyState from '../../components/EmptyState';
import IconButton from '../../components/IconButton';
import PosterRow from '../../components/PosterRow';
import PressableScale from '../../components/PressableScale';
import ScreenHeader from '../../components/ScreenHeader';
import SectionHeader from '../../components/SectionHeader';
import Skeleton from '../../components/Skeleton';
import { LISTS } from '../../constants/lists';
import type { TabScreenProps } from '../../navigation/types';
import { usePopular, usePullToRefresh, useTrending, useUpcoming } from '../../services/queries';
import { useAppSelector } from '../../store/hooks';
import { entriesForList, entryToSummary, selectEntries } from '../../store/librarySlice';
import { radius, spacing, useAppTheme } from '../../theme';

const GAP = spacing.md;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function MyLists({ onOpen }: { onOpen: (list: (typeof LISTS)[number]['key']) => void }) {
  const theme = useAppTheme();
  const entries = useAppSelector(selectEntries);
  const counts = useMemo(
    () => Object.fromEntries(LISTS.map((list) => [list.key, entriesForList(entries, list.key).length])),
    [entries],
  );

  return (
    <View style={styles.listGrid}>
      {[LISTS.slice(0, 2), LISTS.slice(2, 4)].map((row, index) => (
        <View key={index} style={styles.listRow}>
          {row.map((list) => {
            const count = counts[list.key] ?? 0;
            return (
              <PressableScale
                key={list.key}
                onPress={() => onOpen(list.key)}
                style={[styles.listTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
                accessibilityRole="button"
                accessibilityLabel={`${list.title}, ${count} títulos`}
              >
                <View style={[styles.listIcon, { backgroundColor: theme[list.color] }]}>
                  <MaterialCommunityIcons name={list.activeIcon} size={16} color="#11111B" />
                </View>
                <Text style={[styles.listTitle, { color: theme.text }]} numberOfLines={1}>
                  {list.title}
                </Text>
                <Text style={[styles.listCount, { color: theme.textMuted }]}>
                  {count === 1 ? '1 título' : `${count} títulos`}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export default function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const theme = useAppTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - spacing.xl * 2, 520);

  const trending = useTrending();
  const movies = usePopular('movie');
  const series = usePopular('tv');
  const upcoming = useUpcoming();

  const entries = useAppSelector(selectEntries);
  const continueWatching = useMemo(() => entriesForList(entries, 'watching').map(entryToSummary), [entries]);

  const { refreshing, onRefresh } = usePullToRefresh(() =>
    Promise.all([trending.refetch(), movies.refetch(), series.refetch(), upcoming.refetch()]),
  );

  const allFailed = trending.isError && movies.isError && series.isError;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: tabBarHeight + spacing.xl }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
    >
      <ScreenHeader
        eyebrow={greeting()}
        title="O que vamos ver hoje?"
        right={
          <IconButton name="cog-outline" onPress={() => navigation.navigate('Settings')} accessibilityLabel="Configurações" />
        }
      />

      {allFailed ? (
        <EmptyState
          icon="wifi-off"
          title="Não foi possível carregar"
          message="Verifique sua conexão e tente novamente."
          actionLabel="Tentar de novo"
          onAction={onRefresh}
        />
      ) : (
        <>
          <SectionHeader title="Em alta hoje" style={styles.firstSection} />
          {trending.isPending ? (
            <View style={styles.rowContent}>
              <Skeleton width={cardWidth} height={Math.round(cardWidth * 0.6)} radius={radius.xl} />
            </View>
          ) : (
            <FlashList
              horizontal
              data={trending.data ?? []}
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

          {continueWatching.length > 0 && (
            <>
              <SectionHeader
                title="Continuar assistindo"
                onAction={() => navigation.navigate('List', { list: 'watching' })}
                style={styles.section}
              />
              <PosterRow items={continueWatching} />
            </>
          )}

          <SectionHeader title="Minhas listas" style={styles.section} />
          <MyLists onOpen={(list) => navigation.navigate('List', { list })} />

          <SectionHeader
            title="Estreias em breve"
            onAction={() => navigation.navigate('Movies', { preset: 'upcoming', at: Date.now() })}
            style={styles.section}
          />
          <PosterRow items={upcoming.data} type="movie" loading={upcoming.isPending} caption="date" />

          <SectionHeader title="Filmes populares" onAction={() => navigation.navigate('Movies')} style={styles.section} />
          <PosterRow items={movies.data} type="movie" loading={movies.isPending} />

          <SectionHeader title="Séries populares" onAction={() => navigation.navigate('Series')} style={styles.section} />
          <PosterRow items={series.data} type="tv" loading={series.isPending} />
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
    paddingHorizontal: spacing.xl,
    gap: GAP,
  },
  listRow: {
    flexDirection: 'row',
    gap: GAP,
  },
  listTile: {
    flex: 1,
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
