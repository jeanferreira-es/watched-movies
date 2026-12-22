import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { FlashList } from '@shopify/flash-list';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import BackdropCard from '../../components/BackdropCard';
import ErrorState from '../../components/ErrorState';
import FolderNameSheet from '../../components/FolderNameSheet';
import FolderTile from '../../components/FolderTile';
import IconButton from '../../components/IconButton';
import PosterRow from '../../components/PosterRow';
import PressableScale from '../../components/PressableScale';
import ScreenHeader from '../../components/ScreenHeader';
import SectionHeader from '../../components/SectionHeader';
import Skeleton from '../../components/Skeleton';
import { LISTS } from '../../constants/lists';
import type { TabScreenProps } from '../../navigation/types';
import { useCategory, usePopular, usePullToRefresh, useTrending, useUpcoming } from '../../services/queries';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  createFolder,
  entriesForList,
  entriesInFolder,
  selectOrders,
  entryToSummary,
  selectEntries,
  selectFolderMap,
  sortedFolders,
} from '../../store/librarySlice';
import { episodeCode, nextEpisode, selectShows } from '../../store/progressSlice';
import { radius, spacing, useAppTheme } from '../../theme';
import type { MediaSummary } from '../../types/tmdb';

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

/** Pastas do usuário em grade de 2 colunas, com um bloco para criar outra no fim. */
function Folders({ onOpen }: { onOpen: (folderId: string) => void }) {
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const entries = useAppSelector(selectEntries);
  const orders = useAppSelector(selectOrders);
  const folders = sortedFolders(useAppSelector(selectFolderMap));
  const [creating, setCreating] = useState(false);

  const tiles: (string | null)[] = [...folders.map((folder) => folder.id), null]; // null = "Nova pasta"
  const rows: (string | null)[][] = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));

  return (
    <View style={styles.listGrid}>
      {rows.map((row, index) => (
        <View key={index} style={styles.listRow}>
          {row.map((folderId) => {
            const folder = folderId ? folders.find((item) => item.id === folderId) : undefined;
            return folder ? (
              <FolderTile key={folder.id} folder={folder} entries={entriesInFolder(entries, folder.id, orders[`folder:${folder.id}`])} onPress={() => onOpen(folder.id)} />
            ) : (
              <PressableScale
                key="new"
                onPress={() => setCreating(true)}
                style={[styles.newFolder, { borderColor: theme.border }]}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="folder-plus-outline" size={26} color={theme.primary} />
                <Text style={[styles.listTitle, { color: theme.primary }]}>Nova pasta</Text>
                {folders.length === 0 && (
                  <Text style={[styles.listCount, { color: theme.textMuted }]}>Ex.: Ver com amigos</Text>
                )}
              </PressableScale>
            );
          })}
          {row.length === 1 && <View style={styles.spacer} />}
        </View>
      ))}

      {creating && (
        <FolderNameSheet
          onClose={() => setCreating(false)}
          onSave={(name) => {
            const { payload } = dispatch(createFolder(name));
            setCreating(false);
            onOpen(payload.id);
          }}
        />
      )}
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
  const realities = useCategory('tv', 'reality');
  const documentaries = useCategory('movie', 'documentary');

  const entries = useAppSelector(selectEntries);
  const orders = useAppSelector(selectOrders);
  const shows = useAppSelector(selectShows);

  // Séries com episódios marcados (mais recentes primeiro) + o resto da lista "Assistindo".
  const { continueWatching, nextLabels } = useMemo(() => {
    const labels = new Map<string, string>();
    const tracked: MediaSummary[] = Object.values(shows)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((show) => {
        const next = nextEpisode(show);
        labels.set(`tv-${show.tvId}`, next ? `Próximo: ${episodeCode(next)}` : 'Em dia');
        return {
          id: show.tvId,
          media_type: 'tv',
          name: show.name,
          poster_path: show.poster_path,
          backdrop_path: show.backdrop_path,
        };
      });
    const rest = entriesForList(entries, 'watching', orders.watching)
      .filter((entry) => !labels.has(`${entry.type}-${entry.id}`))
      .map(entryToSummary);
    return { continueWatching: [...tracked, ...rest], nextLabels: labels };
  }, [shows, entries, orders]);

  const { refreshing, onRefresh } = usePullToRefresh(() =>
    Promise.all([
      trending.refetch(),
      movies.refetch(),
      series.refetch(),
      upcoming.refetch(),
      realities.refetch(),
      documentaries.refetch(),
    ]),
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
        <ErrorState error={trending.error} onRetry={onRefresh} />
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
              <PosterRow
                items={continueWatching}
                subtitleFor={(item) => nextLabels.get(`${item.media_type}-${item.id}`)}
              />
            </>
          )}

          <SectionHeader title="Minhas listas" style={styles.section} />
          <MyLists onOpen={(list) => navigation.navigate('List', { list })} />

          <SectionHeader title="Pastas" style={styles.section} />
          <Folders onOpen={(folderId) => navigation.navigate('Folder', { folderId })} />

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

          <SectionHeader
            title="Realities em alta"
            onAction={() => navigation.navigate('Series', { category: 'reality', at: Date.now() })}
            style={styles.section}
          />
          <PosterRow items={realities.data} type="tv" loading={realities.isPending} />

          <SectionHeader
            title="Documentários"
            onAction={() => navigation.navigate('Movies', { category: 'documentary', at: Date.now() })}
            style={styles.section}
          />
          <PosterRow items={documentaries.data} type="movie" loading={documentaries.isPending} />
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
  newFolder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 132,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  spacer: {
    flex: 1,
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
