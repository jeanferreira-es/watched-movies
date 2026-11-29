import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { LibraryListKey } from '../store/librarySlice';
import type { Category, PeriodKey } from '../utils/filters';
import type { MediaSummary, MediaType } from '../types/tmdb';

/** Abre a aba com um período pré-selecionado; `at` diferencia navegações repetidas. */
export type BrowsePreset =
  | { preset?: Extract<PeriodKey, 'upcoming' | 'nextYear'>; category?: Category; at?: number }
  | undefined;

export type TabParamList = {
  Home: undefined;
  Movies: BrowsePreset;
  Series: BrowsePreset;
  Shared: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Details: { id: number; type: MediaType; item?: MediaSummary };
  List: { list: LibraryListKey };
  Folder: { folderId: string };
  Person: { id: number; name?: string };
  Season: { tvId: number; seasonNumber: number; showName?: string; /** Rola até este episódio ao abrir. */ episodeNumber?: number };
  Settings: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
