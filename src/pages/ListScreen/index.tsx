import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Chip from '../../components/Chip';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../components/EmptyState';
import MediaGrid from '../../components/MediaGrid';
import { LIST_BY_KEY } from '../../constants/lists';
import type { RootStackScreenProps } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { entriesForList, entryToSummary, selectEntries, selectFolderMap, sortedFolders } from '../../store/librarySlice';
import { spacing, useAppTheme } from '../../theme';

/** Títulos de uma das listas do usuário (Não finalizados, Quero assistir, Favoritos, Assistidos). */
export default function ListScreen({ route, navigation }: RootStackScreenProps<'List'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const meta = LIST_BY_KEY[route.params.list];
  const entries = useAppSelector(selectEntries);
  const folders = sortedFolders(useAppSelector(selectFolderMap));
  const [folderId, setFolderId] = useState<string | null>(null);
  const activeFolder = folderId && folders.some((folder) => folder.id === folderId) ? folderId : null;

  const items = useMemo(
    () =>
      entriesForList(entries, meta.key)
        .filter((entry) => !activeFolder || entry.folders?.includes(activeFolder))
        .map(entryToSummary),
    [entries, meta.key, activeFolder],
  );

  // Em "Quero assistir", as pastas viram filtros.
  const header =
    meta.key === 'watchlist' && folders.length > 0 ? (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="Todas" selected={!activeFolder} onPress={() => setFolderId(null)} />
        {folders.map((folder) => (
          <Chip
            key={folder.id}
            label={folder.name}
            selected={activeFolder === folder.id}
            onPress={() => setFolderId(folder.id)}
          />
        ))}
      </ScrollView>
    ) : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <MediaGrid
        items={items}
        bottomInset={insets.bottom + spacing.xl}
        header={header}
        empty={
          <EmptyState
            icon={meta.icon}
            title="Nada aqui ainda"
            message={meta.empty}
            actionLabel="Explorar filmes"
            onAction={() => navigation.navigate('Tabs', { screen: 'Movies' })}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.md,
  },
  chips: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
