import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createFolder, selectEntry, selectFolderMap, sortedFolders, toggleInFolder } from '../store/librarySlice';
import { radius, spacing, useAppTheme } from '../theme';
import type { MediaSummary, MediaType } from '../types/tmdb';
import FolderNameSheet from './FolderNameSheet';

/**
 * Pastas opcionais do título (ex.: "Ver com amigos"). Um toque põe ou tira da pasta;
 * marcar como assistido ou sair do "Quero ver" não tira o título de nenhuma pasta.
 */
export default function FolderPicker({ item, type }: { item: MediaSummary; type: MediaType }) {
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const folders = sortedFolders(useAppSelector(selectFolderMap));
  const entry = useAppSelector((state) => selectEntry(state, type, item.id));
  const [creating, setCreating] = useState(false);

  const inFolders = entry?.folders ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="folder-outline" size={18} color={theme.textMuted} />
        <Text style={[styles.title, { color: theme.textMuted }]}>
          {folders.length ? 'Pastas' : 'Organize em pastas (opcional)'}
        </Text>
      </View>

      <View style={styles.chips}>
        {folders.map((folder) => {
          const selected = inFolders.includes(folder.id);
          return (
            <Pressable
              key={folder.id}
              onPress={() => dispatch(toggleInFolder({ item, type, folderId: folder.id }))}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: selected ? theme.primarySoft : theme.surfaceAlt,
                  borderColor: selected ? theme.primary : 'transparent',
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`Pasta ${folder.name}`}
            >
              <MaterialCommunityIcons
                name={selected ? 'folder-check' : 'folder-outline'}
                size={16}
                color={selected ? theme.primary : theme.textMuted}
              />
              <Text style={[styles.chipText, { color: selected ? theme.primary : theme.text }]} numberOfLines={1}>
                {folder.name}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => setCreating(true)}
          style={({ pressed }) => [styles.chip, styles.newChip, { borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="folder-plus-outline" size={16} color={theme.primary} />
          <Text style={[styles.chipText, { color: theme.primary }]}>Nova pasta</Text>
        </Pressable>
      </View>

      {creating && (
        <FolderNameSheet
          onClose={() => setCreating(false)}
          onSave={(name) => {
            const { payload } = dispatch(createFolder(name));
            dispatch(toggleInFolder({ item, type, folderId: payload.id }));
            setCreating(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    maxWidth: '100%',
  },
  newChip: {
    borderStyle: 'dashed',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
});
