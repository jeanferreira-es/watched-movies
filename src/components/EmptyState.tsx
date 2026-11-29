import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { radius, spacing, useAppTheme } from '../theme';
import type { IconName } from './icons';
import PressableScale from './PressableScale';

interface Props {
  icon?: IconName;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({ icon = 'movie-open-outline', title, message, actionLabel, onAction, style }: Props) {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.primarySoft }]}>
        <MaterialCommunityIcons name={icon} size={32} color={theme.primary} />
      </View>
      {!!title && <Text style={[styles.title, { color: theme.text }]}>{title}</Text>}
      {!!message && <Text style={[styles.message, { color: theme.textMuted }]}>{message}</Text>}
      {!!actionLabel && (
        <PressableScale
          onPress={onAction}
          style={[styles.button, { backgroundColor: theme.primary }]}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.onPrimary }]}>{actionLabel}</Text>
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl * 2,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    marginTop: spacing.sm,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
