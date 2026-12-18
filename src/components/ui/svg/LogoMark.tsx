import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useThemeColors } from '@/store/uiStore';

export interface LogoMarkProps {
  /** Ukuran diameter lingkaran logo dalam dp */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Logo FX Intelligence:
 * Lingkaran solid warna primer (putih di dark, hitam di light) dengan bintang sparkle empat sudut di tengah.
 */
export function LogoMark({ size = 24, style }: LogoMarkProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={12} fill={colors.primary} />
        <Path
          d="M12 4C12.6 8.6 15.4 11.4 20 12C15.4 12.6 12.6 15.4 12 20C11.4 15.4 8.6 12.6 4 12C8.6 11.4 11.4 8.6 12 4Z"
          fill={colors.onPrimary}
        />
      </Svg>
    </View>
  );
}
