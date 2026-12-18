import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BorderWidth, Radius } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel?: string;
}

/**
 * Switch monokrom dengan animasi Reanimated (150ms) sesuai ProfileSettings.html.
 */
export function Toggle({ value, onValueChange, accessibilityLabel }: ToggleProps) {
  const colors = useThemeColors();
  const translateX = useSharedValue(value ? 20 : 0);

  useEffect(() => {
    translateX.value = withTiming(value ? 20 : 0, { duration: 150 });
  }, [value, translateX]);

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={10}
      style={[
        styles.track,
        value
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surfaceElevated, borderColor: colors.borderStrong },
      ]}
    >
      <Animated.View
        style={[
          styles.knob,
          { backgroundColor: value ? colors.onPrimary : colors.primary },
          knobStyle,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 44,
    height: 24,
    borderRadius: Radius.full,
    borderWidth: BorderWidth.hairline,
    padding: 2,
    justifyContent: 'center',
  },
  knob: {
    width: 18,
    height: 18,
    borderRadius: Radius.full,
  },
});
