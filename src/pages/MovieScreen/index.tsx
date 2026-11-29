import type { TabScreenProps } from '../../navigation/types';
import BrowseScreen from '../BrowseScreen';

export default function MovieScreen({ route }: TabScreenProps<'Movies'>) {
  return <BrowseScreen type="movie" title="Filmes" placeholder="Buscar filmes e documentários" preset={route.params} />;
}
