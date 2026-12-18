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
import { GreetingItem, HomeShortcutIcon, HomeShortcutItem } from '@/types';

const LAST_GREETING_KEY = '@fx/last-greeting-text';

function getIconVariant(icon: HomeShortcutIcon): IconVariant {
  if (icon === 'bolt' || icon === 'wand-magic-sparkles' || icon === 'list-check') {
    return 'solid';
  }
  return 'regular';
}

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
  onSendPrompt: (prompt: string) => void;
}

/**
 * Halaman utama saat obrolan belum dimulai:
 * - Sapaan harian dari /home/greetings
 * - Rekomendasi shortcut dinamis dari AI (/home/shortcuts): jumlah bebas (bisa kosong),
 *   dan saat diketuk langsung mengirim prompt ke AI tanpa perlu menekan Enter.
 */
export function EmptyState({ onSendPrompt }: EmptyStateProps) {
  const colors = useThemeColors();
  const userId = useUiStore((state) => state.user.id);
  const timezone = useUiStore((state) => state.user.timezone);

  const [greetingText, setGreetingText] = useState<string>(() => {
    const idx = Math.floor(Math.random() * FALLBACK_GREETINGS.length);
    return FALLBACK_GREETINGS[idx].text;
  });
  const [shortcuts, setShortcuts] = useState<HomeShortcutItem[]>([]);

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
        // Lanjut fetch ke API
      }

      try {
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 1500),
        );
        const apiPromise = apiGet<{
          date: string;
          greetings: GreetingItem[];
          source: 'ai' | 'fallback';
        }>('/home/greetings').then((res) => res.data.greetings);

        const apiItems = await Promise.race([apiPromise, timeoutPromise]);

        void apiPromise
          .then((items) => {
            if (items && items.length > 0) {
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

    async function loadAiShortcuts() {
      try {
        const { data } = await apiGet<{
          shortcuts: HomeShortcutItem[];
          source: 'ai' | 'fallback';
        }>('/home/shortcuts');

        if (!cancelled && Array.isArray(data.shortcuts)) {
          setShortcuts(data.shortcuts);
        }
      } catch {
        if (!cancelled) {
          setShortcuts([]);
        }
      }
    }

    void loadGreeting();
    void loadAiShortcuts();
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

      {/* Rekomendasi Shortcut Dinamis dari AI (boleh 0 item alias kosong) */}
      {shortcuts.length > 0 ? (
        <Animated.View entering={FadeIn.duration(220)} style={styles.groupSection}>
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            REKOMENDASI AI
          </Text>
          <View style={styles.grid}>
            {shortcuts.map((item, idx) => {
              const isOddLast =
                shortcuts.length % 2 === 1 && idx === shortcuts.length - 1;
              return (
                <SuggestionCard
                  key={`${item.label}-${idx}`}
                  text={item.label}
                  icon={item.icon as IconName}
                  iconVariant={getIconVariant(item.icon)}
                  fullWidth={isOddLast}
                  onPress={() => onSendPrompt(item.prompt)}
                />
              );
            })}
          </View>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterXl,
    gap: Spacing.section,
  },
  greetingBlock: {
    alignItems: 'center',
    gap: Spacing.gutterLg,
    paddingHorizontal: Spacing.gutterSm,
  },
  greetingText: {
    textAlign: 'center',
  },
  groupSection: {
    gap: Spacing.gutterSm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterSm,
  },
});
