import { StyleSheet, View } from 'react-native';
import EmptyState from '../../components/EmptyState';
import ScreenHeader from '../../components/ScreenHeader';
import { useAppTheme } from '../../theme';

export default function SharedScreen() {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Indicados" subtitle="O que te recomendaram para assistir" />
      <EmptyState
        icon="account-heart-outline"
        title="Nenhuma indicação ainda"
        message="Quando alguém te indicar um filme ou uma série, ele aparece aqui."
        style={styles.empty}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 120,
  },
});
