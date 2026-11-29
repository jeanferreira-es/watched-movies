import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import appConfig from '../../../app.json';
import type { IconName } from '../../components/icons';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { clearLibrary, selectEntries } from '../../store/librarySlice';
import { setHideEpisodeSpoilers } from '../../store/preferencesSlice';
import { selectReminders } from '../../store/remindersSlice';
import { setThemeMode, type ThemeMode } from '../../store/themeSlice';
import { radius, spacing, useAppTheme } from '../../theme';

const MODES: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'system', label: 'Sistema', icon: 'theme-light-dark' },
  { value: 'light', label: 'Claro', icon: 'white-balance-sunny' },
  { value: 'dark', label: 'Escuro', icon: 'weather-night' },
];

function Group({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
      {!!footer && <Text style={[styles.groupFooter, { color: theme.textSubtle }]}>{footer}</Text>}
    </View>
  );
}

interface RowProps {
  icon: IconName;
  label: string;
  value?: string;
  last?: boolean;
  destructive?: boolean;
  onPress?: () => void;
}

function Row({ icon, label, value, last, destructive, onPress }: RowProps) {
  const theme = useAppTheme();
  const tint = destructive ? theme.red : theme.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
        pressed && { opacity: 0.6 },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: destructive ? 'rgba(251, 113, 133, 0.14)' : theme.primarySoft }]}>
        <MaterialCommunityIcons name={icon} size={18} color={tint} />
      </View>
      <Text style={[styles.rowLabel, { color: destructive ? theme.red : theme.text }]}>{label}</Text>
      {!!value && <Text style={[styles.rowValue, { color: theme.textMuted }]}>{value}</Text>}
    </Pressable>
  );
}

function confirm(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Apagar', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function SettingsScreen() {
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);
  const hideSpoilers = useAppSelector((state) => state.preferences.hideEpisodeSpoilers);
  const total = Object.keys(useAppSelector(selectEntries)).length;
  const reminders = Object.keys(useAppSelector(selectReminders)).length;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Group title="APARÊNCIA" footer="“Sistema” acompanha o modo claro/escuro do seu aparelho.">
        <View style={[styles.segmented, { backgroundColor: theme.surfaceAlt }]} accessibilityRole="radiogroup">
          {MODES.map((option) => {
            const selected = option.value === mode;
            return (
              <Pressable
                key={option.value}
                onPress={() => dispatch(setThemeMode(option.value))}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[
                  styles.segment,
                  selected && { backgroundColor: theme.surface, shadowColor: theme.shadow },
                  selected && styles.segmentSelected,
                ]}
              >
                <MaterialCommunityIcons name={option.icon} size={22} color={selected ? theme.primary : theme.textMuted} />
                <Text style={[styles.segmentText, { color: selected ? theme.text : theme.textMuted }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Group>

      <Group title="SÉRIES" footer="Esconde sinopses e imagens dos episódios até você tocar em cada um.">
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: theme.primarySoft }]}>
            <MaterialCommunityIcons name="eye-off-outline" size={18} color={theme.primary} />
          </View>
          <Text style={[styles.rowLabel, { color: theme.text }]}>Modo sem spoiler</Text>
          <Switch
            value={hideSpoilers}
            onValueChange={(value) => {
              dispatch(setHideEpisodeSpoilers(value));
            }}
            trackColor={{ true: theme.primary, false: theme.surfaceAlt }}
            accessibilityLabel="Modo sem spoiler"
          />
        </View>
      </Group>

      <Group title="MINHAS LISTAS" footer="Suas listas ficam salvas só neste aparelho.">
        <Row icon="playlist-check" label="Títulos salvos" value={String(total)} />
        <Row icon="bell-outline" label="Lembretes agendados" value={String(reminders)} />
        <Row
          icon="trash-can-outline"
          label="Apagar minhas listas"
          destructive
          last
          onPress={
            total
              ? () =>
                  confirm('Apagar minhas listas?', 'Todos os títulos salvos e as suas pastas serão removidos. Isso não pode ser desfeito.', () =>
                    dispatch(clearLibrary()),
                  )
              : undefined
          }
        />
      </Group>

      <Group title="SOBRE" footer="Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.">
        <Row icon="information-outline" label="Versão" value={appConfig.expo.version} />
        <Row icon="database-outline" label="Catálogo" value="TMDB" />
        <Row icon="television-play" label="Onde assistir" value="JustWatch" last />
      </Group>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  group: {
    gap: spacing.sm,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: spacing.xs,
  },
  groupFooter: {
    fontSize: 12,
    lineHeight: 17,
    marginHorizontal: spacing.xs,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
  },
  segmentSelected: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 15,
  },
});
