import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import Routes from './routes';
import { configureNotifications } from './services/notifications';
import { queryClient, setupFocusManager } from './services/queryClient';
import { loadPersistedState, store } from './store';

configureNotifications();

export default function App() {
  useEffect(() => {
    loadPersistedState();
    return setupFocusManager();
  }, []);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <Routes />
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}
