import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { spacing, useAppTheme } from '../theme';

interface Props {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function SectionHeader({ title, actionLabel = 'Ver todos', onAction, style }: Props) {
  const theme = useAppTheme();

  return (
    <View style={[styles.row, style]}>
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      {onAction && (
        <Pressable onPress={onAction} hitSlop={10} style={styles.action} accessibilityRole="button">
          <Text style={[styles.actionText, { color: theme.primary }]}>{actionLabel}</Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={theme.primary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
