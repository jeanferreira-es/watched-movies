import * as Haptics from 'expo-haptics';
import { Animated, Platform, Pressable, useAnimatedValue } from 'react-native';

/** Pressable com leve "encolhida" ao toque e feedback háptico. */
export default function PressableScale({ children, style, onPress, haptic = true, scaleTo = 0.96, ...rest }) {
  const scale = useAnimatedValue(1);

  const animateTo = (toValue) =>
    Animated.spring(scale, { toValue, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 6 }).start();

  return (
    <Pressable
      onPressIn={() => animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
      onPress={(event) => {
        if (haptic && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.(event);
      }}
      {...rest}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
