import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { type AppStore, makeStore, type RootState } from '../src/store';

/** Renderiza com uma store Redux própria (isolada por teste). */
export async function renderWithStore(ui: ReactElement, preloadedState?: Partial<RootState>) {
  const store: AppStore = makeStore(preloadedState);
  const result = await render(<Provider store={store}>{ui}</Provider>);
  return { store, ...result };
}
