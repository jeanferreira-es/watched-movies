import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../components/EmptyState';
import MediaGrid from '../../components/MediaGrid';
import { LIST_BY_KEY } from '../../constants/lists';
import type { RootStackScreenProps } from '../../navigation/types';
import { useAppSelector } from '../../store/hooks';
import { entriesForList, entryToSummary, selectEntries } from '../../store/librarySlice';
import { spacing, useAppTheme } from '../../theme';

/** Títulos de uma das listas do usuário (Não finalizados, Quero assistir, Favoritos, Assistidos). */
export default function ListScreen({ route, navigation }: RootStackScreenProps<'List'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const meta = LIST_BY_KEY[route.params.list];
  const entries = useAppSelector(selectEntries);
  const items = useMemo(() => entriesForList(entries, meta.key).map(entryToSummary), [entries, meta.key]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <MediaGrid
        items={items}
        bottomInset={insets.bottom + spacing.xl}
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
});
