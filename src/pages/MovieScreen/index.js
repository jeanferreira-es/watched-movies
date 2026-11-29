import BrowseScreen from '../BrowseScreen';

export default function MovieScreen() {
  return (
    <BrowseScreen
      type="movie"
      title="Filmes"
      placeholder="Buscar filmes"
      emptyMessage="Tente outro título ou confira a grafia."
    />
  );
}
