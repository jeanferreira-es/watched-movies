import { useEffect } from 'react';
import { Animated, Platform, useAnimatedValue } from 'react-native';
import { radius as radii, useAppTheme } from '../theme';

/** Bloco pulsante usado como placeholder enquanto o conteúdo carrega. */
export default function Skeleton({ width, height, radius = radii.md, style }) {
  const theme = useAppTheme();
  const opacity = useAnimatedValue(0.5);

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, backgroundColor: theme.surfaceAlt, opacity }, style]}
    />
  );
}
