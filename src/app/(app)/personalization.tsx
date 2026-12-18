import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { BorderWidth, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { ApiError } from '@/services/api';
import { DEFAULT_AI_PERSONALIZATION, useThemeColors, useUiStore } from '@/store/uiStore';
import { AiEmojiLevel, AiLanguageStyle, AiPersonalization } from '@/types';

const STYLE_OPTIONS: { value: AiLanguageStyle; label: string }[] = [
  { value: 'seimbang', label: 'Seimbang' },
  { value: 'formal', label: 'Formal' },
  { value: 'santai', label: 'Santai' },
  { value: 'ringkas', label: 'Ringkas' },
  { value: 'suportif', label: 'Suportif' },
];

const EMOJI_OPTIONS: { value: AiEmojiLevel; label: string }[] = [
  { value: 'tidak_ada', label: 'Tanpa Emoji' },
  { value: 'sedikit', label: 'Seperlunya' },
  { value: 'banyak', label: 'Banyak Emoji' },
];

function formatImportedMemoryJson(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (Array.isArray(parsed)) {
      const lines = parsed
        .map((item) => {
          if (typeof item === 'string') return `- ${item.trim()}`;
          if (item && typeof item === 'object') {
            const obj = item as Record<string, unknown>;
            const text =
              obj.content ?? obj.memory ?? obj.fact ?? obj.text ?? obj.value;
            if (typeof text === 'string' && text.trim()) {
              return `- ${text.trim()}`;
            }
            return `- ${JSON.stringify(obj)}`;
          }
          return '';
        })
        .filter(Boolean);
      return lines.join('\n').slice(0, 4000);
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.importedMemory === 'string') {
        return obj.importedMemory.trim().slice(0, 4000);
      }
      return JSON.stringify(parsed, null, 2).slice(0, 4000);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Layar Personalisasi AI:
 * - Custom nama asisten AI
 * - Pilihan gaya bahasa & intensitas emoji di balasan chat
 * - Custom user prompt
 * - Impor & ekspor memori dari AI lain dalam format Teks atau JSON
 */
export default function PersonalizationScreen() {
  const colors = useThemeColors();
  const saved = useUiStore((state) => state.aiPersonalization);
  const fetchPersonalization = useUiStore((state) => state.fetchPersonalization);
  const savePersonalization = useUiStore((state) => state.savePersonalization);
  const resetPersonalization = useUiStore((state) => state.resetPersonalization);

  const [draft, setDraft] = useState<Partial<AiPersonalization>>({});
  const aiName = draft.aiName ?? saved.aiName;
  const languageStyle = draft.languageStyle ?? saved.languageStyle;
  const emojiLevel = draft.emojiLevel ?? saved.emojiLevel;
  const customPrompt = draft.customPrompt ?? saved.customPrompt;
  const importedMemory = draft.importedMemory ?? saved.importedMemory;

  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(
    null,
  );

  useEffect(() => {
    void fetchPersonalization();
  }, [fetchPersonalization]);

  const handleSave = async () => {
    const cleanName = aiName.trim();
    if (!cleanName) {
      setFeedback({ text: 'Nama AI tidak boleh kosong.', isError: true });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await savePersonalization({
        aiName: cleanName,
        languageStyle,
        emojiLevel,
        customPrompt: customPrompt.trim(),
        importedMemory: importedMemory.trim(),
      });
      setDraft({});
      setFeedback({ text: 'Pengaturan personalisasi berhasil disimpan.' });
    } catch (err) {
      setFeedback({
        text: err instanceof ApiError ? err.message : 'Gagal menyimpan personalisasi.',
        isError: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setFeedback(null);
    try {
      await resetPersonalization();
      setDraft({});
      setFeedback({ text: 'Personalisasi dikembalikan ke default.' });
    } catch (err) {
      setFeedback({
        text: err instanceof ApiError ? err.message : 'Gagal mereset personalisasi.',
        isError: true,
      });
    } finally {
      setResetting(false);
    }
  };

  const handleFormatJsonMemory = () => {
    const formatted = formatImportedMemoryJson(importedMemory);
    if (!formatted) {
      setFeedback({
        text: 'Teks memori bukan format JSON valid. Kamu tetap bisa menyimpannya sebagai teks biasa.',
        isError: true,
      });
      return;
    }
    setDraft((prev) => ({ ...prev, importedMemory: formatted }));
    setFeedback({ text: 'Memori JSON berhasil dirapikan menjadi daftar teks.' });
  };

  const handleExportText = async () => {
    const lines = [
      `Nama AI: ${aiName.trim() || DEFAULT_AI_PERSONALIZATION.aiName}`,
      `Gaya Bahasa: ${languageStyle}`,
      `Preferensi Emoji: ${emojiLevel}`,
      customPrompt.trim() ? `\nCustom Prompt:\n${customPrompt.trim()}` : '',
      importedMemory.trim() ? `\nMemori:\n${importedMemory.trim()}` : '',
    ].filter(Boolean);

    await Clipboard.setStringAsync(lines.join('\n'));
    setFeedback({ text: 'Profil & memori disalin ke clipboard (format Teks).' });
  };

  const handleExportJson = async () => {
    const payload = {
      aiName: aiName.trim() || DEFAULT_AI_PERSONALIZATION.aiName,
      languageStyle,
      emojiLevel,
      customPrompt: customPrompt.trim(),
      importedMemory: importedMemory.trim(),
      exportedAt: new Date().toISOString(),
    };
    await Clipboard.setStringAsync(JSON.stringify(payload, null, 2));
    setFeedback({ text: 'Profil & memori disalin ke clipboard (format JSON).' });
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.navigate('/(app)/profile')}
          style={({ pressed }) => [
            styles.headerIconBtn,
            { borderRadius: Radius.sm },
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke Profil"
        >
          <Icon name="arrow-left" variant="solid" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[Typography.titleSm, { color: colors.textPure }]}>
          Personalisasi AI
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Nama AI */}
          <TextField
            label="NAMA ASISTEN AI"
            value={aiName}
            onChangeText={(value) => setDraft((prev) => ({ ...prev, aiName: value }))}
            placeholder="Contoh: FX Intelligence, Luna, AsistenKu"
            maxLength={40}
          />

          {/* Gaya Bahasa */}
          <View style={styles.section}>
            <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
              GAYA BAHASA
            </Text>
            <View style={styles.chipWrap}>
              {STYLE_OPTIONS.map((opt) => {
                const selected = languageStyle === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setDraft((prev) => ({ ...prev, languageStyle: opt.value }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.textPure : colors.surface,
                        borderColor: selected ? colors.textPure : colors.borderStrong,
                        borderRadius: Radius.full,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        Typography.bodySm,
                        { color: selected ? colors.background : colors.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Preferensi Emoji di Chat */}
          <View style={styles.section}>
            <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
              PENGGUNAAN EMOJI DI BALASAN AI
            </Text>
            <View style={styles.chipWrap}>
              {EMOJI_OPTIONS.map((opt) => {
                const selected = emojiLevel === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setDraft((prev) => ({ ...prev, emojiLevel: opt.value }))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.textPure : colors.surface,
                        borderColor: selected ? colors.textPure : colors.borderStrong,
                        borderRadius: Radius.full,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        Typography.bodySm,
                        { color: selected ? colors.background : colors.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Custom User Prompt */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
                CUSTOM USER PROMPT
              </Text>
              <Text style={[Typography.monoXs, { color: colors.textTertiary }]}>
                {customPrompt.length}/1500
              </Text>
            </View>
            <TextInput
              value={customPrompt}
              onChangeText={(value) =>
                setDraft((prev) => ({ ...prev, customPrompt: value }))
              }
              placeholder="Contoh: Panggil aku Alif. Aku mahasiswa teknik informatika, jelaskan hal teknis dengan analogi sederhana dan langsung ke solusi."
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={1500}
              textAlignVertical="top"
              style={[
                styles.multilineInput,
                Typography.bodyMd,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  borderRadius: Radius.md,
                },
              ]}
            />
          </View>

          {/* Impor / Ekspor Memori dari AI Lain */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
                MEMORI DARI AI LAIN (TEKS / JSON)
              </Text>
              <Text style={[Typography.monoXs, { color: colors.textTertiary }]}>
                {importedMemory.length}/4000
              </Text>
            </View>
            <Text style={[Typography.bodySm, { color: colors.textSecondary }]}>
              Tempel memori atau preferensi dari AI lain (ChatGPT, Claude, Gemini) dalam bentuk teks atau JSON, atau ekspor memori saat ini.
            </Text>
            <TextInput
              value={importedMemory}
              onChangeText={(value) =>
                setDraft((prev) => ({ ...prev, importedMemory: value }))
              }
              placeholder={'Contoh teks atau JSON:\n["Sedang skripsi sistem AI", "Fokus kerja pagi 08.00-12.00"]'}
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={4000}
              textAlignVertical="top"
              style={[
                styles.multilineInput,
                styles.memoryInput,
                Typography.monoXs,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  borderRadius: Radius.md,
                },
              ]}
            />

            <View style={styles.memoryActions}>
              <Button
                label="Rapikan JSON"
                variant="secondary"
                leftIcon="sliders"
                iconSize={16}
                onPress={handleFormatJsonMemory}
              />
              <Button
                label="Ekspor Teks"
                variant="secondary"
                leftIcon="copy"
                leftIconVariant="regular"
                iconSize={16}
                onPress={() => void handleExportText()}
              />
              <Button
                label="Ekspor JSON"
                variant="secondary"
                leftIcon="copy"
                leftIconVariant="regular"
                iconSize={16}
                onPress={() => void handleExportJson()}
              />
            </View>
          </View>

          {feedback ? (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: feedback.isError ? colors.textPure : colors.borderStrong,
                  borderRadius: Radius.sm,
                },
              ]}
            >
              <Icon
                name={feedback.isError ? 'circle-info' : 'check'}
                variant="solid"
                size={16}
                color={colors.textPrimary}
              />
              <Text style={[Typography.bodySm, styles.flex, { color: colors.textPrimary }]}>
                {feedback.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.submitRow}>
            <Button
              label={saving ? 'Menyimpan...' : 'Simpan Personalisasi'}
              variant="primary"
              fullWidth
              disabled={saving || resetting}
              onPress={() => void handleSave()}
            />
            <Button
              label={resetting ? 'Mereset...' : 'Reset ke Default'}
              variant="ghost"
              fullWidth
              disabled={saving || resetting}
              onPress={() => void handleReset()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    height: Layout.headerHeight,
    paddingHorizontal: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: BorderWidth.hairline,
  },
  headerIconBtn: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
  },
  scrollContent: {
    padding: Spacing.gutterLg,
    gap: Spacing.gutterLg,
    paddingBottom: Spacing.section,
  },
  section: {
    gap: Spacing.gutterSm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterXs,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multilineInput: {
    minHeight: 112,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterMd,
  },
  memoryInput: {
    minHeight: 132,
  },
  memoryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
  },
  feedbackBox: {
    borderWidth: BorderWidth.hairline,
    padding: Spacing.gutterMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  submitRow: {
    gap: Spacing.gutterSm,
    marginTop: Spacing.gutterXs,
  },
});
