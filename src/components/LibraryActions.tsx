import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { LISTS } from '../constants/lists';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectEntry, toggleFavorite, toggleStatus } from '../store/librarySlice';
import { radius, spacing, useAppTheme } from '../theme';
import type { MediaSummary, MediaType } from '../types/tmdb';
import PressableScale from './PressableScale';

const ORDER = ['watchlist', 'watching', 'watched', 'favorites'] as const;

/** Botões para colocar o título nas listas do usuário. */
export default function LibraryActions({ item, type }: { item: MediaSummary; type: MediaType }) {
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const entry = useAppSelector((state) => selectEntry(state, type, item.id));

  return (
    <View style={styles.row}>
      {ORDER.map((key) => {
        const meta = LISTS.find((list) => list.key === key)!;
        const active = key === 'favorites' ? !!entry?.favorite : entry?.status === key;
        const color = active ? theme[meta.color] : theme.textMuted;

        return (
          <PressableScale
            key={key}
            style={[
              styles.button,
              { backgroundColor: active ? theme.surface : theme.surfaceAlt, borderColor: active ? color : 'transparent' },
            ]}
            onPress={() =>
              dispatch(key === 'favorites' ? toggleFavorite({ item, type }) : toggleStatus({ item, type, status: key }))
            }
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={meta.action}
          >
            <MaterialCommunityIcons name={active ? meta.activeIcon : meta.icon} size={22} color={color} />
            <Text style={[styles.label, { color: active ? theme.text : theme.textMuted }]} numberOfLines={1}>
              {meta.action}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
