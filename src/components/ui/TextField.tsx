import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  isPassword?: boolean;
  leftIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Input teks monokrom dengan border hairline, fokus kontras tinggi,
 * opsi toggle show/hide password, dan pesan validasi monokrom.
 */
export function TextField({
  label,
  error,
  isPassword = false,
  leftIcon,
  containerStyle,
  ...inputProps
}: TextFieldProps) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error
    ? colors.primary
    : focused
      ? colors.primary
      : colors.borderStrong;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={[Typography.labelMd, { color: colors.textPrimary }]}>{label}</Text>
      ) : null}

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderRadius: Radius.md,
          },
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}

        <TextInput
          {...inputProps}
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor={colors.textTertiary}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[
            Typography.bodySm,
            styles.input,
            { color: colors.textPure },
          ]}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setRevealed((prev) => !prev)}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Sembunyikan password' : 'Tampilkan password'}
            accessibilityState={{ selected: revealed }}
          >
            <Icon
              name={revealed ? 'eye-slash' : 'eye'}
              variant="regular"
              size={16}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={styles.errorRow}>
          <Icon name="circle-info" variant="solid" size={14} color={colors.textSecondary} />
          <Text style={[Typography.monoXs, { color: colors.textSecondary, flex: 1 }]}>
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.gutterXs,
  },
  inputBox: {
    minHeight: Layout.minTouchTarget,
    borderWidth: BorderWidth.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.gutterMd,
    paddingRight: Spacing.gutterSm,
  },
  leftIcon: {
    marginRight: Spacing.gutterSm,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.gutterSm,
  },
  eyeButton: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterXs,
    paddingTop: 2,
  },
});
