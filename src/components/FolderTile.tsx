import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { imageUrl } from '../services/api';
import type { Folder, LibraryEntry } from '../store/librarySlice';
import { radius, spacing, useAppTheme } from '../theme';
import PressableScale from './PressableScale';

/** Bloco de uma pasta na Início: capas dos títulos mais recentes, nome e quantidade. */
export default function FolderTile({ folder, entries, onPress }: { folder: Folder; entries: LibraryEntry[]; onPress: () => void }) {
  const theme = useAppTheme();
  const covers = entries.slice(0, 3);

  return (
    <PressableScale
      onPress={onPress}
      style={[styles.tile, { backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityRole="button"
      accessibilityLabel={`Pasta ${folder.name}, ${entries.length} títulos`}
    >
      <View style={styles.covers}>
        {covers.length ? (
          covers.map((entry, index) => {
            const uri = imageUrl(entry.poster_path, 'w185');
            return (
              <View
                key={`${entry.type}-${entry.id}`}
                style={[
                  styles.cover,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.surface, marginLeft: index ? -14 : 0, zIndex: 3 - index },
                ]}
              >
                {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />}
              </View>
            );
          })
        ) : (
          <View style={[styles.cover, styles.emptyCover, { backgroundColor: theme.primarySoft, borderColor: theme.surface }]}>
            <MaterialCommunityIcons name="folder-outline" size={20} color={theme.primary} />
          </View>
        )}
      </View>
      <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
        {folder.name}
      </Text>
      <Text style={[styles.count, { color: theme.textMuted }]}>
        {entries.length === 1 ? '1 título' : `${entries.length} títulos`}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  covers: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  cover: {
    width: 38,
    height: 57,
    borderRadius: 6,
    borderWidth: 2,
    overflow: 'hidden',
  },
  emptyCover: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  count: {
    marginTop: 2,
    fontSize: 13,
  },
});
