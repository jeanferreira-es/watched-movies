import { fireEvent, screen } from '@testing-library/react-native';
import LibraryActions from '../src/components/LibraryActions';
import { Text, View } from 'react-native';
import RatingBadge from '../src/components/RatingBadge';
import ReorderableList from '../src/components/ReorderableList';
import type { MediaSummary } from '../src/types/tmdb';
import { renderWithStore } from '../testing/renderWithStore';

const dune: MediaSummary = { id: 438631, title: 'Duna', poster_path: null, backdrop_path: null };

describe('RatingBadge', () => {
  it('mostra a nota com uma casa decimal', async () => {
    await renderWithStore(<RatingBadge value={7.86} />);
    expect(screen.getByText('7.9')).toBeTruthy();
  });

  it('não renderiza sem nota', async () => {
    await renderWithStore(<RatingBadge value={0} />);
    expect(screen.queryByText('–')).toBeNull();
  });
});

describe('LibraryActions', () => {
  it('coloca e tira o título das listas', async () => {
    const { store } = await renderWithStore(<LibraryActions item={dune} type="movie" />);

    await fireEvent.press(screen.getByLabelText('Quero ver'));
    expect(store.getState().library.entries['movie:438631']?.status).toBe('watchlist');

    await fireEvent.press(screen.getByLabelText('Assisti'));
    expect(store.getState().library.entries['movie:438631']?.status).toBe('watched');

    await fireEvent.press(screen.getByLabelText('Favorito'));
    expect(store.getState().library.entries['movie:438631']?.favorite).toBe(true);
    expect(screen.getByLabelText('Favorito').props.accessibilityState).toMatchObject({ selected: true });
  });
});

describe('ReorderableList', () => {
  it('mostra uma alça por linha e reordena pelos gestos de acessibilidade', async () => {
    const onReorder = jest.fn();
    await renderWithStore(
      <ReorderableList
        data={['Duna', 'Barbie', 'Wicked']}
        keyExtractor={(title) => title}
        labelFor={(title) => title}
        onReorder={onReorder}
        renderItem={({ item, handle }) => (
          <View>
            <Text>{item}</Text>
            {handle}
          </View>
        )}
      />,
    );

    expect(screen.getByText('Barbie')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Mover Barbie'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(onReorder).toHaveBeenLastCalledWith(['Barbie', 'Duna', 'Wicked']);
    await fireEvent(screen.getByLabelText('Mover Barbie'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(onReorder).toHaveBeenLastCalledWith(['Duna', 'Wicked', 'Barbie']);
  });
});
