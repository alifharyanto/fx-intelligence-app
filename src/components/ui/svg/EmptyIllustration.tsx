import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { useThemeColors } from '@/store/uiStore';

export interface EmptyIllustrationProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Ilustrasi garis geometris monokrom sederhana untuk empty state (tanpa warna aksen).
 */
export function EmptyIllustration({ size = 72, style }: EmptyIllustrationProps) {
  const colors = useThemeColors();

  return (
    <View style={[{ width: size, height: size }, style]} accessible={false}>
      <Svg width={size} height={size} viewBox="0 0 72 72" fill="none">
        <Rect
          x={10}
          y={14}
          width={52}
          height={44}
          rx={8}
          stroke={colors.borderStrong}
          strokeWidth={1.5}
        />
        <Line
          x1={22}
          y1={28}
          x2={50}
          y2={28}
          stroke={colors.textSecondary}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Line
          x1={22}
          y1={36}
          x2={42}
          y2={36}
          stroke={colors.textTertiary}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <Circle
          cx={50}
          cy={44}
          r={4}
          stroke={colors.textPrimary}
          strokeWidth={1.5}
        />
      </Svg>
    </View>
  );
}
