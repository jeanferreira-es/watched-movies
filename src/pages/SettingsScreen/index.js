import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import appConfig from '../../../app.json';
import { setThemeMode } from '../../store/themeSlice';
import { radius, spacing, useAppTheme } from '../../theme';

const MODES = [
  { value: 'system', label: 'Sistema', icon: 'theme-light-dark' },
  { value: 'light', label: 'Claro', icon: 'white-balance-sunny' },
  { value: 'dark', label: 'Escuro', icon: 'weather-night' },
];

function Group({ title, footer, children }) {
  const theme = useAppTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
      {!!footer && <Text style={[styles.groupFooter, { color: theme.textSubtle }]}>{footer}</Text>}
    </View>
  );
}

function Row({ icon, label, value, last }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <View style={[styles.rowIcon, { backgroundColor: theme.primarySoft }]}>
        <MaterialCommunityIcons name={icon} size={18} color={theme.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: theme.textMuted }]}>{value}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const mode = useSelector((state) => state.theme.mode);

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
                style={[styles.segment, selected && { backgroundColor: theme.surface, shadowColor: theme.shadow }, selected && styles.segmentSelected]}
              >
                <MaterialCommunityIcons name={option.icon} size={22} color={selected ? theme.primary : theme.textMuted} />
                <Text style={[styles.segmentText, { color: selected ? theme.text : theme.textMuted }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Group>

      <Group
        title="SOBRE"
        footer="Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB."
      >
        <Row icon="information-outline" label="Versão" value={appConfig.expo.version} />
        <Row icon="database-outline" label="Dados" value="TMDB" last />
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
