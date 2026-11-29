import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { type ImageSize, imageUrl } from '../services/api';
import { radius as radii, useAppTheme } from '../theme';

interface Props {
  path?: string | null;
  size?: ImageSize;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export default function Poster({ path, size = 'w342', radius = radii.md, style, children }: Props) {
  const theme = useAppTheme();
  const uri = imageUrl(path, size);

  return (
    <View style={[styles.base, { backgroundColor: theme.surfaceAlt, borderRadius: radius }, style]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} recyclingKey={uri} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]}>
          <MaterialCommunityIcons name="image-off-outline" size={28} color={theme.textSubtle} />
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
