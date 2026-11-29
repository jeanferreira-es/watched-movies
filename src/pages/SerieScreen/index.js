import BrowseScreen from '../BrowseScreen';

export default function SerieScreen() {
  return (
    <BrowseScreen
      type="tv"
      title="Séries"
      placeholder="Buscar séries"
      emptyMessage="Tente outro título ou confira a grafia."
    />
  );
}
