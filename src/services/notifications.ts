import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';
import type { MediaType } from '../types/tmdb';

/** Notificações locais agendadas não existem na web. */
export const notificationsSupported = Platform.OS !== 'web';

const CHANNEL_ID = 'reminders';

export interface ReminderData extends Record<string, unknown> {
  id: number;
  type: MediaType;
}

/** Chamar uma vez na inicialização do app. */
export function configureNotifications() {
  if (!notificationsSupported) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembretes de filmes e séries',
      importance: AndroidImportance.HIGH,
    }).catch(() => {});
  }
}

export type PermissionResult = 'granted' | 'denied' | 'blocked';

/** Pede permissão só quando o usuário cria o primeiro lembrete. */
export async function requestPermission(): Promise<PermissionResult> {
  const isGranted = (status: Notifications.NotificationPermissionsStatus) =>
    status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;

  const current = await Notifications.getPermissionsAsync();
  if (isGranted(current)) return 'granted';
  if (!current.canAskAgain) return 'blocked';

  const next = await Notifications.requestPermissionsAsync();
  if (isGranted(next)) return 'granted';
  return next.canAskAgain ? 'denied' : 'blocked';
}

export function scheduleReminder(args: { title: string; body: string; date: Date; data: ReminderData }) {
  return Notifications.scheduleNotificationAsync({
    content: { title: args.title, body: args.body, data: args.data, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: args.date,
      channelId: CHANNEL_ID,
    },
  });
}

export function cancelReminder(notificationId: string) {
  return Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
}
