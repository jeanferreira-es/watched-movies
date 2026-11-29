import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
  useAnimatedValue,
} from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  scaleTo?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable com leve "encolhida" ao toque e feedback háptico.
 * O estilo (inclusive flex/largura) vai no próprio elemento tocável, para ele
 * participar do layout do pai como qualquer View.
 */
export default function PressableScale({ children, style, onPress, haptic = true, scaleTo = 0.96, ...rest }: Props) {
  const scale = useAnimatedValue(1);

  const animateTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 6 }).start();

  return (
    <AnimatedPressable
      onPressIn={() => animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
      onPress={(event) => {
        if (haptic && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.(event);
      }}
      {...rest}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}
