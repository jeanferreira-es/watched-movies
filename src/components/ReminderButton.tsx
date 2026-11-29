import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { cancelReminder, notificationsSupported, requestPermission, scheduleReminder } from '../services/notifications';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { addReminder, removeReminder, selectReminder } from '../store/remindersSlice';
import { radius, spacing, useAppTheme } from '../theme';
import type { MediaDetails, MediaSummary, MediaType } from '../types/tmdb';
import { getTitle } from '../utils/media';
import {
  formatReminderDate,
  formatShortDate,
  quickReminderOptions,
  type ReminderKind,
  reminderContent,
  upcomingEvent,
} from '../utils/reminders';
import PressableScale from './PressableScale';
import Sheet from './Sheet';

interface Props {
  item: MediaSummary;
  details?: MediaDetails;
  type: MediaType;
}

/**
 * Agenda uma notificação local para o título:
 * - se ainda vai estrear (ou a série tem episódio marcado), avisa no dia;
 * - senão, oferece atalhos para "lembrar de assistir".
 */
export default function ReminderButton({ item, details, type }: Props) {
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const reminder = useAppSelector((state) => selectReminder(state, type, item.id));
  const [now] = useState(() => new Date());
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!notificationsSupported) return null;

  const title = getTitle(item);
  const event = details ? upcomingEvent(details, type, now) : null;

  async function schedule(kind: ReminderKind, date: Date) {
    setBusy(true);
    try {
      const permission = await requestPermission();
      if (permission !== 'granted') {
        Alert.alert(
          'Notificações desativadas',
          'Para receber lembretes, permita notificações para o Watched Movies nos ajustes do aparelho.',
          permission === 'blocked'
            ? [
                { text: 'Agora não', style: 'cancel' },
                { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
              ]
            : undefined,
        );
        return;
      }

      if (reminder) await cancelReminder(reminder.notificationId);
      const content = reminderContent(kind, title, type, details?.next_episode_to_air);
      const notificationId = await scheduleReminder({ ...content, date, data: { id: item.id, type } });
      dispatch(addReminder({ id: item.id, type, title, kind, date: date.toISOString(), notificationId }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      Alert.alert('Não foi possível criar o lembrete', 'Tente novamente em instantes.');
    } finally {
      setBusy(false);
    }
  }

  function confirmCancel() {
    if (!reminder) return;
    Alert.alert('Cancelar lembrete?', `Você não vai mais ser avisado sobre ${title}.`, [
      { text: 'Manter', style: 'cancel' },
      {
        text: 'Cancelar lembrete',
        style: 'destructive',
        onPress: async () => {
          await cancelReminder(reminder.notificationId);
          dispatch(removeReminder({ type, id: item.id }));
        },
      },
    ]);
  }

  let label: string;
  let sublabel: string | null = null;
  let onPress: () => void;

  if (reminder) {
    label = 'Lembrete ativo';
    sublabel = formatReminderDate(new Date(reminder.date));
    onPress = confirmCancel;
  } else if (event) {
    label = event.kind === 'release' ? 'Avisar na estreia' : 'Avisar no próximo episódio';
    sublabel = formatShortDate(event.day);
    onPress = () => schedule(event.kind, event.date);
  } else {
    label = 'Lembrar de assistir';
    onPress = () => setOptionsOpen(true);
  }

  const active = !!reminder;

  return (
    <>
      <PressableScale
        onPress={onPress}
        disabled={busy}
        style={[
          styles.button,
          {
            backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
            borderColor: active ? theme.primary : 'transparent',
            opacity: busy ? 0.6 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={sublabel ? `${label}, ${sublabel}` : label}
        accessibilityHint={active ? 'Toque para cancelar o lembrete' : undefined}
      >
        <MaterialCommunityIcons
          name={active ? 'bell-ring' : 'bell-outline'}
          size={20}
          color={active ? theme.primary : theme.text}
        />
        <View style={styles.texts}>
          <Text style={[styles.label, { color: active ? theme.primary : theme.text }]}>{label}</Text>
          {!!sublabel && <Text style={[styles.sublabel, { color: theme.textMuted }]}>{sublabel}</Text>}
        </View>
        <MaterialCommunityIcons
          name={active ? 'close' : 'chevron-right'}
          size={18}
          color={active ? theme.primary : theme.textSubtle}
        />
      </PressableScale>

      {optionsOpen && (
        <Sheet title="Lembrar de assistir" onClose={() => setOptionsOpen(false)}>
          <View style={styles.options}>
            {quickReminderOptions(now).map((option, index, all) => (
              <Pressable
                key={option.key}
                onPress={() => {
                  setOptionsOpen(false);
                  schedule('custom', option.date);
                }}
                style={({ pressed }) => [
                  styles.option,
                  index < all.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
                  pressed && { opacity: 0.6 },
                ]}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="clock-outline" size={20} color={theme.primary} />
                <Text style={[styles.optionLabel, { color: theme.text }]}>{option.label}</Text>
                <Text style={[styles.optionDate, { color: theme.textMuted }]}>{formatReminderDate(option.date)}</Text>
              </Pressable>
            ))}
          </View>
        </Sheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  texts: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  sublabel: {
    marginTop: 1,
    fontSize: 13,
  },
  options: {
    paddingHorizontal: spacing.xl,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  optionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  optionDate: {
    fontSize: 14,
  },
});
