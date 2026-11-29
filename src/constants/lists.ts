import type { IconName } from '../components/icons';
import type { LibraryListKey } from '../store/librarySlice';
import type { StatusColor } from '../theme/palette';

export interface ListMeta {
  key: LibraryListKey;
  title: string;
  action: string;
  icon: IconName;
  activeIcon: IconName;
  color: StatusColor;
  empty: string;
}

export const LISTS: ListMeta[] = [
  {
    key: 'watching',
    title: 'Não finalizados',
    action: 'Assistindo',
    icon: 'play-circle-outline',
    activeIcon: 'play-circle',
    color: 'yellow',
    empty: 'Marque “Assistindo” em um título que você começou e ainda não terminou.',
  },
  {
    key: 'watchlist',
    title: 'Quero assistir',
    action: 'Quero ver',
    icon: 'bookmark-outline',
    activeIcon: 'bookmark',
    color: 'blue',
    empty: 'Salve aqui o que você quer ver depois.',
  },
  {
    key: 'favorites',
    title: 'Favoritos',
    action: 'Favorito',
    icon: 'heart-outline',
    activeIcon: 'heart',
    color: 'red',
    empty: 'Toque no coração de um título para guardá-lo nos favoritos.',
  },
  {
    key: 'watched',
    title: 'Assistidos',
    action: 'Assisti',
    icon: 'check-circle-outline',
    activeIcon: 'check-circle',
    color: 'green',
    empty: 'Os títulos que você marcar como assistidos aparecem aqui.',
  },
];

export const LIST_BY_KEY = Object.fromEntries(LISTS.map((list) => [list.key, list])) as Record<
  LibraryListKey,
  ListMeta
>;
