import { StackActions } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import EmptyState from '../../components/EmptyState';
import EntryRow from '../../components/EntryRow';
import MediaGrid from '../../components/MediaGrid';
import ReorderableList from '../../components/ReorderableList';
import { LIST_BY_KEY } from '../../constants/lists';
import type { RootStackScreenProps } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  entriesForList,
  entryKey,
  entryToSummary,
  reorderList,
  selectEntries,
  selectFolderMap,
  sortedFolders,
} from '../../store/librarySlice';
import { spacing, useAppTheme } from '../../theme';

/** Títulos de uma das listas do usuário (Não finalizados, Quero assistir, Favoritos, Assistidos). */
export default function ListScreen({ route, navigation }: RootStackScreenProps<'List'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const meta = LIST_BY_KEY[route.params.list];
  const entries = useAppSelector(selectEntries);
  const order = useAppSelector((state) => state.library.orders[meta.key]);
  const [organizeMode, setOrganizing] = useState(false);
  const folders = sortedFolders(useAppSelector(selectFolderMap));
  const [folderId, setFolderId] = useState<string | null>(null);
  const activeFolder = folderId && folders.some((folder) => folder.id === folderId) ? folderId : null;

  const listEntries = useMemo(
    () => entriesForList(entries, meta.key, order).filter((entry) => !activeFolder || entry.folders?.includes(activeFolder)),
    [entries, meta.key, order, activeFolder],
  );
  const items = useMemo(() => listEntries.map(entryToSummary), [listEntries]);
  const canOrganize = listEntries.length > 1;
  const organizing = organizeMode && canOrganize;

  // "Organizar" no cabeçalho troca a grade por uma lista com alças de arrastar.
  useEffect(() => {
    navigation.setOptions({
      headerRight: canOrganize
        ? () => (
            <Pressable
              onPress={() => setOrganizing(!organizing)}
              hitSlop={8}
              accessibilityRole="button"
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Text style={[styles.headerAction, { color: theme.primary }]}>{organizing ? 'Concluir' : 'Organizar'}</Text>
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, canOrganize, organizing, theme.primary]);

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
      {organizing ? (
        <ReorderableList
          data={listEntries}
          keyExtractor={(entry) => entryKey(entry.type, entry.id)}
          labelFor={(entry) => entry.title}
          onReorder={(keys) => dispatch(reorderList({ list: meta.key, keys }))}
          header={
            <>
              {header}
              <Text style={[styles.hint, { color: theme.textMuted }]}>Arraste pela alça ≡ para mudar a ordem.</Text>
            </>
          }
          renderItem={({ item, handle }) => (
            <View style={styles.cell}>
              <EntryRow
                entry={item}
                handle={handle}
                showStatus={meta.key === 'favorites'}
                onOpen={() =>
                  navigation.dispatch(StackActions.push('Details', { id: item.id, type: item.type, item: entryToSummary(item) }))
                }
              />
            </View>
          )}
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing.xl }}
        />
      ) : (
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.md,
  },
  headerAction: {
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  cell: {
    paddingBottom: spacing.sm,
  },
  chips: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
