import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SuggestionCard } from '@/components/chat/SuggestionCard';
import { IconName, IconVariant } from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/svg/LogoMark';
import { FALLBACK_GREETINGS } from '@/constants/greetingsFallback';
import { Spacing, Typography } from '@/constants/theme';
import { formatLocalYmd } from '@/lib/relativeDate';
import { apiGet } from '@/services/api';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { GreetingItem } from '@/types';

const LAST_GREETING_KEY = '@fx/last-greeting-text';

interface ShortcutDef {
  id: string;
  label: string;
  prompt: string;
  icon: IconName;
  iconVariant: IconVariant;
}

const CREATE_SHORTCUTS: ShortcutDef[] = [
  {
    id: 'create-1',
    label: 'Tambah tugas baru',
    prompt: 'Tambahkan tugas: ',
    icon: 'square-plus',
    iconVariant: 'regular',
  },
  {
    id: 'create-2',
    label: 'Buat jadwal hari ini',
    prompt: 'Buatkan jadwal untuk hari ini: ',
    icon: 'calendar-days',
    iconVariant: 'regular',
  },
  {
    id: 'create-3',
    label: 'Rencanakan minggu ini',
    prompt: 'Rencanakan minggu ini: ',
    icon: 'calendar-check',
    iconVariant: 'regular',
  },
];

const ANALYZE_SHORTCUTS: ShortcutDef[] = [
  {
    id: 'ana-1',
    label: 'Tugas mana yang dikerjakan dulu?',
    prompt: 'Tugas mana yang dikerjakan dulu?',
    icon: 'bolt',
    iconVariant: 'solid',
  },
  {
    id: 'ana-2',
    label: 'Analisis tugasku',
    prompt: 'Analisis tugasku',
    icon: 'wand-magic-sparkles',
    iconVariant: 'solid',
  },
  {
    id: 'ana-3',
    label: 'Apa yang paling mepet?',
    prompt: 'Apa yang paling mepet?',
    icon: 'clock',
    iconVariant: 'regular',
  },
  {
    id: 'ana-4',
    label: 'Ringkas jadwal besok',
    prompt: 'Ringkas jadwal besok',
    icon: 'list-check',
    iconVariant: 'solid',
  },
];

function pickDifferentGreeting(
  items: GreetingItem[],
  lastText: string | null,
): string {
  const pool = items.filter((g) => g.text !== lastText);
  const candidates = pool.length > 0 ? pool : items;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return chosen?.text ?? FALLBACK_GREETINGS[0].text;
}

export interface EmptyStateProps {
  hasTodos: boolean;
  onFillPrompt: (prefix: string) => void;
  onSendPrompt: (prompt: string) => void;
  onOpenFirstTodo: () => void;
}

/**
 * Halaman utama saat obrolan belum dimulai:
 * Sapaan harian dari /home/greetings (cache AsyncStorage per tanggal lokal) + 2 kelompok shortcut.
 */
export function EmptyState({
  hasTodos,
  onFillPrompt,
  onSendPrompt,
  onOpenFirstTodo,
}: EmptyStateProps) {
  const colors = useThemeColors();
  const userId = useUiStore((state) => state.user.id);
  const timezone = useUiStore((state) => state.user.timezone);

  const [greetingText, setGreetingText] = useState<string>(() => {
    const idx = Math.floor(Math.random() * FALLBACK_GREETINGS.length);
    return FALLBACK_GREETINGS[idx].text;
  });

  useEffect(() => {
    let cancelled = false;
    const localDate = formatLocalYmd(new Date(), timezone);
    const cacheKey = `@fx/greetings:${userId || 'anon'}:${localDate}`;

    async function loadGreeting() {
      const lastText = await AsyncStorage.getItem(LAST_GREETING_KEY).catch(() => null);

      try {
        const cachedRaw = await AsyncStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cachedItems = JSON.parse(cachedRaw) as GreetingItem[];
          if (Array.isArray(cachedItems) && cachedItems.length > 0 && !cancelled) {
            const chosen = pickDifferentGreeting(cachedItems, lastText);
            setGreetingText(chosen);
            void AsyncStorage.setItem(LAST_GREETING_KEY, chosen).catch(() => {});
            return;
          }
        }
      } catch {
        // Lanjut ambil dari server
      }

      if (!userId) return;

      // Ambil dari API dengan batas tunggu 1.5 detik agar tidak terasa berkedip jika terlambat
      try {
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 1500),
        );
        const fetchPromise = apiGet<{ date: string; greetings: GreetingItem[] }>(
          '/home/greetings',
        ).then((res) => res.data.greetings);

        const apiItems = await Promise.race([fetchPromise, timeoutPromise]);

        // Tetap simpan ke cache bila fetch selesai belakangan
        void fetchPromise
          .then((items) => {
            if (Array.isArray(items) && items.length > 0) {
              return AsyncStorage.setItem(cacheKey, JSON.stringify(items));
            }
            return undefined;
          })
          .catch(() => {});

        if (apiItems && apiItems.length > 0 && !cancelled) {
          const chosen = pickDifferentGreeting(apiItems, lastText);
          setGreetingText(chosen);
          void AsyncStorage.setItem(LAST_GREETING_KEY, chosen).catch(() => {});
        }
      } catch {
        // Gunakan sapaan fallback lokal yang sudah tampil
      }
    }

    void loadGreeting();
    return () => {
      cancelled = true;
    };
  }, [userId, timezone]);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* LogoMark + Sapaan AI */}
      <Animated.View entering={FadeIn.duration(280)} style={styles.greetingBlock}>
        <LogoMark size={40} />
        <Text
          style={[
            Typography.headlineMd,
            styles.greetingText,
            { color: colors.textPure },
          ]}
        >
          {greetingText}
        </Text>
      </Animated.View>

      {/* Kelompok 1: Buat tugas */}
      <View style={styles.groupSection}>
        <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
          BUAT TUGAS
        </Text>
        <View style={styles.grid}>
          {CREATE_SHORTCUTS.map((item, idx) => (
            <SuggestionCard
              key={item.id}
              text={item.label}
              icon={item.icon}
              iconVariant={item.iconVariant}
              fullWidth={idx === CREATE_SHORTCUTS.length - 1}
              onPress={() => onFillPrompt(item.prompt)}
            />
          ))}
        </View>
      </View>

      {/* Kelompok 2: Tanya dan analisis (sembunyikan bila todo kosong) */}
      {hasTodos ? (
        <View style={styles.groupSection}>
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            TANYA DAN ANALISIS
          </Text>
          <View style={styles.grid}>
            {ANALYZE_SHORTCUTS.map((item) => (
              <SuggestionCard
                key={item.id}
                text={item.label}
                icon={item.icon}
                iconVariant={item.iconVariant}
                onPress={() => onSendPrompt(item.prompt)}
              />
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.groupSection}>
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            MULAI CEPAT
          </Text>
          <SuggestionCard
            text="Tambah tugas pertamamu"
            icon="list-check"
            iconVariant="solid"
            fullWidth
            onPress={onOpenFirstTodo}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.section,
    gap: Spacing.section,
  },
  greetingBlock: {
    alignItems: 'center',
    gap: Spacing.gutterMd,
    paddingHorizontal: Spacing.gutterSm,
  },
  greetingText: {
    textAlign: 'center',
    fontSize: 21,
    lineHeight: 30,
  },
  groupSection: {
    gap: Spacing.gutterSm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.gutterSm,
  },
});
