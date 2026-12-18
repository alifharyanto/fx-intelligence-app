import React, { ComponentRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/Icon';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/store/uiStore';

export interface ChatInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onStop: () => void;
  onPressPlus: () => void;
  isGenerating: boolean;
  inputRef?: React.RefObject<ComponentRef<typeof TextInput> | null>;
}

/**
 * Input chat berbentuk pill tanpa kontainer latar di belakangnya.
 * Tumbuh ke atas saat multi-baris hingga ~6 baris atau 35% tinggi layar.
 */
export function ChatInput({
  value,
  onChangeText,
  onSend,
  onStop,
  onPressPlus,
  isGenerating,
  inputRef,
}: ChatInputProps) {
  const colors = useThemeColors();
  const { height: screenHeight } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const [contentHeight, setContentHeight] = useState(24);

  const maxInputHeight = Math.min(144, Math.floor(screenHeight * 0.35));
  const isMultiline = contentHeight > 32 || value.includes('\n');
  const canSend = value.trim().length > 0;

  return (
    <SafeAreaView
      edges={['bottom']}
      pointerEvents="box-none"
      style={styles.transparentWrapper}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.primary : colors.borderStrong,
            borderRadius: isMultiline ? 24 : Radius.full,
          },
        ]}
      >
        <Pressable
          onPress={onPressPlus}
          style={({ pressed }) => [
            styles.circleIconBtn,
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Pintasan tugas"
        >
          <Icon name="plus" variant="solid" size={16} color={colors.textSecondary} />
        </Pressable>

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder="Tanya AI"
          placeholderTextColor={colors.textTertiary}
          multiline
          scrollEnabled={contentHeight >= maxInputHeight}
          maxLength={4000}
          onContentSizeChange={(e) => {
            setContentHeight(e.nativeEvent.contentSize.height);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Tanya AI"
          style={[
            Typography.bodySm,
            styles.input,
            {
              color: colors.textPrimary,
              maxHeight: maxInputHeight,
            },
          ]}
        />

        {isGenerating ? (
          <Pressable
            onPress={onStop}
            style={({ pressed }) => [
              styles.sendBtn,
              { backgroundColor: pressed ? colors.textPrimary : colors.primary },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Hentikan respons AI"
          >
            <Icon name="stop" variant="solid" size={14} color={colors.onPrimary} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onSend}
            disabled={!canSend}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: pressed ? colors.textPrimary : colors.primary,
                opacity: canSend ? 1 : 0.35,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
            accessibilityState={{ disabled: !canSend }}
          >
            <Icon name="arrow-up" variant="solid" size={16} color={colors.onPrimary} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  transparentWrapper: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterSm,
    paddingBottom: Spacing.gutterSm,
    backgroundColor: 'transparent',
  },
  pill: {
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.gutterSm,
  },
  circleIconBtn: {
    width: Layout.minTouchTarget - 4,
    height: Layout.minTouchTarget - 4,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 36,
    paddingVertical: 8,
  },
  sendBtn: {
    width: Layout.minTouchTarget - 4,
    height: Layout.minTouchTarget - 4,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
