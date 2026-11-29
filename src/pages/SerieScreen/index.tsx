import type { TabScreenProps } from '../../navigation/types';
import BrowseScreen from '../BrowseScreen';

export default function SerieScreen({ route }: TabScreenProps<'Series'>) {
  return <BrowseScreen type="tv" title="Séries" placeholder="Buscar séries, realities, docs" preset={route.params} />;
}
