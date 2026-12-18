import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { useThemeColors } from '@/store/uiStore';

export type IconVariant = 'solid' | 'regular' | 'brands';

export type IconSize = 12 | 14 | 16 | 20 | 24;

// Daftar lengkap nama ikon FontAwesome6 Free yang digunakan di FX Intelligence
export type IconName =
  | 'bars'
  | 'pen-to-square'
  | 'pen'
  | 'arrow-up'
  | 'arrow-down'
  | 'stop'
  | 'plus'
  | 'copy'
  | 'rotate'
  | 'thumbs-up'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-right'
  | 'check'
  | 'magnifying-glass'
  | 'list-check'
  | 'sliders'
  | 'square'
  | 'square-check'
  | 'clock'
  | 'hourglass-half'
  | 'wand-magic-sparkles'
  | 'user'
  | 'gear'
  | 'moon'
  | 'sun'
  | 'eye'
  | 'eye-slash'
  | 'google'
  | 'arrow-left'
  | 'xmark'
  | 'circle-info'
  | 'right-from-bracket'
  | 'trash-can'
  | 'heart'
  | 'lightbulb'
  | 'square-plus'
  | 'thumbtack'
  | 'ellipsis'
  | 'calendar'
  | 'calendar-days'
  | 'calendar-check'
  | 'bell'
  | 'bolt';

export interface IconProps {
  name: IconName;
  size?: IconSize | number;
  color?: string;
  variant?: IconVariant;
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * Wrapper tunggal FontAwesome6 agar seluruh aplikasi konsisten memakai token warna tema.
 */
export function Icon({
  name,
  size = 20,
  color,
  variant = 'regular',
  style,
  accessibilityLabel,
}: IconProps) {
  const colors = useThemeColors();
  const resolvedColor = color ?? colors.textPrimary;

  return (
    <FontAwesome6
      name={name}
      size={size}
      color={resolvedColor}
      solid={variant === 'solid'}
      regular={variant === 'regular'}
      brand={variant === 'brands'}
      style={style}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
