import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LIST_BY_KEY } from '../constants/lists';
import type { LibraryEntry } from '../store/librarySlice';
import { radius, spacing, useAppTheme } from '../theme';
import IconButton from './IconButton';
import Poster from './Poster';

interface Props {
  entry: LibraryEntry;
  onOpen: () => void;
  /** Mostra o botão de tirar da pasta. */
  onRemove?: () => void;
  /** Alça de arrastar (vem da ReorderableList). */
  handle?: ReactElement;
  /** Esconde o selo de status (ex.: em listas onde todos têm o mesmo). */
  showStatus?: boolean;
}

/** Linha de um título salvo: pôster, tipo/ano, status e ações. */
export default function EntryRow({ entry, onOpen, onRemove, handle, showStatus = true }: Props) {
  const theme = useAppTheme();
  const status = showStatus && entry.status ? LIST_BY_KEY[entry.status] : null;
  const year = entry.date.slice(0, 4);

  return (
    <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {handle}
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => [styles.rowMain, !!handle && styles.withHandle, pressed && { opacity: 0.7 }]}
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
      {onRemove && (
        <IconButton
          name="folder-remove-outline"
          onPress={onRemove}
          background="transparent"
          color={theme.textMuted}
          accessibilityLabel={`Tirar ${entry.title} da pasta`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  withHandle: {
    paddingLeft: 0,
  },
});
