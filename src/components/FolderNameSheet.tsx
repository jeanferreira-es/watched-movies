import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppSelector } from '../store/hooks';
import { FOLDER_NAME_MAX, folderNameTaken, selectFolderMap } from '../store/librarySlice';
import { radius, spacing, useAppTheme } from '../theme';
import Chip from './Chip';
import PressableScale from './PressableScale';
import Sheet from './Sheet';

const SUGGESTIONS = ['Ver com amigos', 'Assistir com a família', 'Maratona de fim de semana', 'Para ver sozinho'];

interface Props {
  /** Pasta sendo renomeada; ausente = criar uma nova. */
  folderId?: string;
  initialName?: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

/** Painel para dar nome a uma pasta nova ou renomear uma existente. */
export default function FolderNameSheet({ folderId, initialName = '', onSave, onClose }: Props) {
  const theme = useAppTheme();
  const folders = useAppSelector(selectFolderMap);
  const [name, setName] = useState(initialName);

  const trimmed = name.trim();
  const taken = !!trimmed && folderNameTaken(folders, trimmed, folderId);
  const canSave = !!trimmed && !taken && trimmed !== initialName.trim();
  const suggestions = folderId ? [] : SUGGESTIONS.filter((suggestion) => !folderNameTaken(folders, suggestion));

  return (
    <Sheet
      title={folderId ? 'Renomear pasta' : 'Nova pasta'}
      onClose={onClose}
      footer={
        <PressableScale
          onPress={() => canSave && onSave(trimmed)}
          disabled={!canSave}
          style={[styles.save, { backgroundColor: theme.primary, opacity: canSave ? 1 : 0.4 }]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
        >
          <Text style={[styles.saveText, { color: theme.onPrimary }]}>{folderId ? 'Salvar' : 'Criar pasta'}</Text>
        </PressableScale>
      }
    >
      <View style={styles.content}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Nome da pasta"
          placeholderTextColor={theme.textSubtle}
          selectionColor={theme.primary}
          maxLength={FOLDER_NAME_MAX}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => canSave && onSave(trimmed)}
          style={[styles.input, { backgroundColor: theme.surfaceAlt, color: theme.text }]}
          accessibilityLabel="Nome da pasta"
        />
        {taken && <Text style={[styles.error, { color: theme.red }]}>Já existe uma pasta com esse nome.</Text>}
        {suggestions.length > 0 && (
          <View style={styles.suggestions}>
            {suggestions.map((suggestion) => (
              <Chip key={suggestion} label={suggestion} selected={trimmed === suggestion} onPress={() => setName(suggestion)} />
            ))}
          </View>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  input: {
    height: 50,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
  },
  error: {
    fontSize: 13,
    fontWeight: '600',
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  save: {
    alignItems: 'center',
    paddingVertical: spacing.lg - 2,
    borderRadius: radius.pill,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
