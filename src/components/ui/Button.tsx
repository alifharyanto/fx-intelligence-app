import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { Icon, IconName, IconVariant } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export type ButtonVariant = 'primary' | 'secondary' | 'icon' | 'ghost';

export interface ButtonProps {
  label?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  leftIcon?: IconName;
  leftIconVariant?: IconVariant;
  rightIcon?: IconName;
  rightIconVariant?: IconVariant;
  iconSize?: 16 | 20 | 24;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  underline?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Tombol reusable monokrom gaya Vercel Geist.
 * Menjamin area sentuh minimal 44dp untuk aksesibilitas mobile.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  leftIcon,
  leftIconVariant = 'regular',
  rightIcon,
  rightIconVariant = 'regular',
  iconSize = 16,
  disabled = false,
  loading = false,
  fullWidth = false,
  underline = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const colors = useThemeColors();

  const isIconOnly = variant === 'icon';

  const textColor =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'secondary'
        ? colors.onSecondary
        : colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && {
          backgroundColor: pressed ? colors.textPrimary : colors.primary,
          paddingHorizontal: Spacing.gutterLg,
          paddingVertical: Spacing.gutterMd,
          borderRadius: Radius.sm,
        },
        variant === 'secondary' && {
          backgroundColor: pressed ? colors.surfaceElevated : colors.secondary,
          borderColor: colors.borderStrong,
          borderWidth: BorderWidth.hairline,
          paddingHorizontal: Spacing.gutterLg,
          paddingVertical: Spacing.gutterMd,
          borderRadius: Radius.sm,
        },
        variant === 'icon' && {
          width: Layout.minTouchTarget,
          height: Layout.minTouchTarget,
          borderRadius: Radius.sm,
          backgroundColor: pressed ? colors.surfaceElevated : 'transparent',
        },
        variant === 'ghost' && {
          paddingHorizontal: Spacing.gutterSm,
          paddingVertical: Spacing.gutterSm,
          borderRadius: Radius.sm,
          backgroundColor: pressed ? colors.surfaceElevated : 'transparent',
        },
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {leftIcon ? (
            <Icon
              name={leftIcon}
              variant={leftIconVariant}
              size={isIconOnly ? (iconSize ?? 20) : iconSize}
              color={isIconOnly ? colors.textPrimary : textColor}
            />
          ) : null}

          {label && !isIconOnly ? (
            <Text
              style={[
                variant === 'ghost' ? Typography.bodySm : Typography.labelMd,
                { color: textColor },
                underline && styles.underline,
              ]}
            >
              {label}
            </Text>
          ) : null}

          {rightIcon && !isIconOnly ? (
            <Icon
              name={rightIcon}
              variant={rightIconVariant}
              size={iconSize}
              color={textColor}
            />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: Layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.gutterSm,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.45,
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
