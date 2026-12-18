import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Radius, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface AvatarProps {
  name: string;
  size?: 32 | 44 | 64;
  style?: StyleProp<ViewStyle>;
}

/**
 * Avatar inisial bulat monokrom berbasis View + Text (tanpa gambar eksternal).
 */
export function Avatar({ name, size = 32, style }: AvatarProps) {
  const colors = useThemeColors();
  const initial = (name.trim().charAt(0) || 'U').toUpperCase();

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: Radius.full,
          backgroundColor: colors.primary,
        },
        style,
      ]}
      accessibilityLabel={`Avatar ${name}`}
    >
      <Text
        style={[
          size >= 64 ? Typography.headlineMd : Typography.labelMd,
          { color: colors.onPrimary },
        ]}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
