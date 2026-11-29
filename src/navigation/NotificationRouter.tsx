import { createNavigationContainerRef, StackActions } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { useAppDispatch } from '../store/hooks';
import { removeReminder } from '../store/remindersSlice';
import type { MediaType } from '../types/tmdb';
import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

function parseData(data: unknown): { id: number; type: MediaType } | null {
  const { id, type } = (data ?? {}) as { id?: unknown; type?: unknown };
  return typeof id === 'number' && (type === 'movie' || type === 'tv') ? { id, type } : null;
}

/**
 * Abre os Detalhes do título ao tocar num lembrete (inclusive com o app fechado)
 * e tira da lista os lembretes que já dispararam.
 */
export default function NotificationRouter() {
  const dispatch = useAppDispatch();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    if (handled.current === identifier) return;
    handled.current = identifier;

    const target = parseData(content.data);
    if (!target) return;
    dispatch(removeReminder(target));
    if (navigationRef.isReady()) navigationRef.dispatch(StackActions.push('Details', target));
  }, [response, dispatch]);

  // Disparou com o app aberto: o lembrete deixa de estar "ativo".
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      const target = parseData(notification.request.content.data);
      if (target) dispatch(removeReminder(target));
    });
    return () => subscription.remove();
  }, [dispatch]);

  return null;
}
