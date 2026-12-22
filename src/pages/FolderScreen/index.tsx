import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StackActions } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../components/EmptyState';
import EntryRow from '../../components/EntryRow';
import FolderNameSheet from '../../components/FolderNameSheet';
import ReorderableList from '../../components/ReorderableList';
import type { RootStackScreenProps } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  deleteFolder,
  entriesInFolder,
  entryKey,
  entryToSummary,
  folderOrderKey,
  type LibraryEntry,
  renameFolder,
  reorderList,
  selectEntries,
  toggleInFolder,
} from '../../store/librarySlice';
import { radius, spacing, useAppTheme } from '../../theme';
import { confirmAction } from '../../utils/confirm';

/** Títulos de uma pasta. Só saem daqui quando o usuário remove. */
export default function FolderScreen({ route, navigation }: RootStackScreenProps<'Folder'>) {
  const { folderId } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const folder = useAppSelector((state) => state.library.folders[folderId]);
  const entries = useAppSelector(selectEntries);
  const order = useAppSelector((state) => state.library.orders[folderOrderKey(folderId)]);
  const items = useMemo(() => entriesInFolder(entries, folderId, order), [entries, folderId, order]);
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
      <ReorderableList
        data={items}
        keyExtractor={(entry) => entryKey(entry.type, entry.id)}
        labelFor={(entry) => entry.title}
        onReorder={(keys) => dispatch(reorderList({ list: folderOrderKey(folderId), keys }))}
        renderItem={({ item, handle }) => (
          <View style={styles.cell}>
            <EntryRow
              entry={item}
              handle={items.length > 1 ? handle : undefined}
              onOpen={() => navigation.dispatch(StackActions.push('Details', { id: item.id, type: item.type, item: entryToSummary(item) }))}
              onRemove={() => remove(item)}
            />
          </View>
        )}
        header={
          items.length ? (
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {items.length === 1 ? '1 título' : `${items.length} títulos`} · ficam aqui até você tirar, mesmo depois de
              assistir.{items.length > 1 ? ' Arraste pela alça ≡ para reorganizar.' : ''}
            </Text>
          ) : null
        }
        empty={
          <EmptyState
            icon="folder-outline"
            title="Pasta vazia"
            message="Abra um filme ou série e toque no nome desta pasta para guardá-lo aqui."
          />
        }
        footer={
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
