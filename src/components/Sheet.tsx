import { type ReactNode, useEffect } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useAnimatedValue,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing, useAppTheme } from '../theme';

interface Props {
  title: string;
  onClose: () => void;
  /** Ação à direita do título (ex.: "Limpar"). */
  headerAction?: ReactNode;
  /** Área fixa no rodapé (ex.: botão principal). */
  footer?: ReactNode;
  children: ReactNode;
}

/** Painel que sobe da parte de baixo da tela. Monte-o só quando for exibido. */
export default function Sheet({ title, onClose, headerAction, footer, children }: Props) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const translateY = useAnimatedValue(height);

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 0,
      speed: 18,
    }).start();
  }, [translateY]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.overlay }]}
        onPress={onClose}
        accessibilityLabel="Fechar"
      />

      <Animated.View
        style={[styles.sheet, { backgroundColor: theme.surface, maxHeight: height * 0.85, transform: [{ translateY }] }]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            {title}
          </Text>
          {headerAction}
        </View>

        <View style={[styles.body, !footer && { paddingBottom: insets.bottom + spacing.md }]}>{children}</View>

        {footer && (
          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md, borderTopColor: theme.border }]}>
            {footer}
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  body: {
    flexShrink: 1,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
