import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StackActions } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../components/EmptyState';
import FolderNameSheet from '../../components/FolderNameSheet';
import IconButton from '../../components/IconButton';
import Poster from '../../components/Poster';
import { LIST_BY_KEY } from '../../constants/lists';
import type { RootStackScreenProps } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  deleteFolder,
  entriesInFolder,
  entryToSummary,
  type LibraryEntry,
  renameFolder,
  selectEntries,
  toggleInFolder,
} from '../../store/librarySlice';
import { radius, spacing, useAppTheme } from '../../theme';
import { confirmAction } from '../../utils/confirm';

function FolderRow({ entry, onOpen, onRemove }: { entry: LibraryEntry; onOpen: () => void; onRemove: () => void }) {
  const theme = useAppTheme();
  const status = entry.status ? LIST_BY_KEY[entry.status] : null;
  const year = entry.date.slice(0, 4);

  return (
    <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`${entry.title}${status ? `, ${status.action}` : ''}`}
      >
        <Poster path={entry.poster_path} size="w185" radius={radius.sm} style={styles.poster} />
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={2}>
            {entry.title}
          </Text>
          <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
            {[entry.type === 'tv' ? 'Série' : 'Filme', year].filter(Boolean).join(' · ')}
          </Text>
          {status && (
            <View style={[styles.status, { backgroundColor: theme.surfaceAlt }]}>
              <MaterialCommunityIcons name={status.activeIcon} size={14} color={theme[status.color]} />
              <Text style={[styles.statusText, { color: theme.text }]}>{status.action}</Text>
            </View>
          )}
        </View>
      </Pressable>
      <IconButton
        name="folder-remove-outline"
        onPress={onRemove}
        background="transparent"
        color={theme.textMuted}
        accessibilityLabel={`Tirar ${entry.title} da pasta`}
      />
    </View>
  );
}

/** Títulos de uma pasta. Só saem daqui quando o usuário remove. */
export default function FolderScreen({ route, navigation }: RootStackScreenProps<'Folder'>) {
  const { folderId } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const folder = useAppSelector((state) => state.library.folders[folderId]);
  const entries = useAppSelector(selectEntries);
  const items = useMemo(() => entriesInFolder(entries, folderId), [entries, folderId]);
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    if (folder) navigation.setOptions({ title: folder.name });
  }, [folder, navigation]);

  if (!folder) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <EmptyState icon="folder-remove-outline" title="Esta pasta foi excluída" />
      </View>
    );
  }

  const remove = (entry: LibraryEntry) =>
    confirmAction('Tirar da pasta?', `“${entry.title}” sai de “${folder.name}”. As outras listas não mudam.`, 'Tirar', () =>
      dispatch(toggleInFolder({ item: entryToSummary(entry), type: entry.type, folderId })),
    );

  const removeFolder = () =>
    confirmAction(
      `Excluir “${folder.name}”?`,
      'A pasta some, mas os títulos continuam nas suas outras listas (Quero assistir, Favoritos…).',
      'Excluir',
      () => {
        navigation.goBack();
        dispatch(deleteFolder(folderId));
      },
    );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlashList
        data={items}
        keyExtractor={(entry) => `${entry.type}-${entry.id}`}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <FolderRow
              entry={item}
              onOpen={() => navigation.dispatch(StackActions.push('Details', { id: item.id, type: item.type, item: entryToSummary(item) }))}
              onRemove={() => remove(item)}
            />
          </View>
        )}
        ListHeaderComponent={
          items.length ? (
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {items.length === 1 ? '1 título' : `${items.length} títulos`} · ficam aqui até você tirar, mesmo depois de
              assistir.
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="folder-outline"
            title="Pasta vazia"
            message="Abra um filme ou série e toque no nome desta pasta para guardá-lo aqui."
          />
        }
        ListFooterComponent={
          <View style={styles.actions}>
            <Pressable
              onPress={() => setRenaming(true)}
              style={({ pressed }) => [styles.action, { backgroundColor: theme.surfaceAlt, opacity: pressed ? 0.7 : 1 }]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="pencil-outline" size={18} color={theme.text} />
              <Text style={[styles.actionText, { color: theme.text }]}>Renomear</Text>
            </Pressable>
            <Pressable
              onPress={removeFolder}
              style={({ pressed }) => [styles.action, { backgroundColor: theme.surfaceAlt, opacity: pressed ? 0.7 : 1 }]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="trash-can-outline" size={18} color={theme.red} />
              <Text style={[styles.actionText, { color: theme.red }]}>Excluir pasta</Text>
            </Pressable>
          </View>
        }
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: insets.bottom + spacing.xl }}
      />

      {renaming && (
        <FolderNameSheet
          folderId={folderId}
          initialName={folder.name}
          onClose={() => setRenaming(false)}
          onSave={(name) => {
            dispatch(renameFolder({ id: folderId, name }));
            setRenaming(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  cell: {
    paddingBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
  },
  poster: {
    width: 56,
    height: 84,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowMeta: {
    fontSize: 13,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginTop: 2,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  actionText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
