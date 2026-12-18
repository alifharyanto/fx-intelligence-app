import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import React, { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Markdown, {
  MarkdownAstNode,
  MarkdownRuleRenderer,
  MarkdownStyleMap,
} from 'react-native-markdown-display';
import Animated, { FadeIn } from 'react-native-reanimated';
import { MessageActions } from '@/components/chat/MessageActions';
import { ProposedTodosCard } from '@/components/chat/ProposedTodosCard';
import { PriorityAnalysisMessage } from '@/components/priority/PriorityAnalysisMessage';
import { Icon } from '@/components/ui/Icon';
import {
  BorderWidth,
  FontFamilies,
  Radius,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useThemeColors, useUiStore } from '@/store/uiStore';
import { ChatMessage } from '@/types';

export interface MessageAIProps {
  message: ChatMessage;
  isStreamingThis?: boolean;
  isLastAssistant?: boolean;
  onToggleLike: (messageId: string) => void;
  onRegenerate: () => void;
  onConfirmTodos: (messageId: string, selectedIndices: number[]) => Promise<void>;
  onDismissTodos: (messageId: string) => Promise<void>;
  onOpenTodos: () => void;
  onLongPress: (message: ChatMessage) => void;
}

/**
 * Menghapus sisa blok taskmate-todos / taskmate-ops, membersihkan tag <br>,
 * dan menutup fence ``` yang belum tertutup saat streaming.
 */
function prepareSafeMarkdownForRender(raw: string): string {
  let cleaned = raw
    .replace(/```taskmate-(?:todos|ops)[\s\S]*?(?:```|$)/gi, '')
    .trim();

  // Ganti <br> di dalam baris tabel dengan ', ' agar tabel tidak pecah, dan di luar tabel dengan '\n'
  cleaned = cleaned
    .split('\n')
    .map((line) =>
      /^\s*\|/.test(line)
        ? line.replace(/<br\s*\/?>/gi, ', ')
        : line.replace(/<br\s*\/?>/gi, '\n'),
    )
    .join('\n');

  const fenceMatches = cleaned.match(/```/g);
  if (fenceMatches && fenceMatches.length % 2 === 1) {
    cleaned += '\n```';
  }
  return cleaned;
}

function isSafeExternalUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('mailto:')
  );
}

interface CodeBlockProps {
  code: string;
  language: string;
}

function MonochromeCodeBlock({ code, language }: CodeBlockProps) {
  const colors = useThemeColors();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <View
      style={[
        styles.codeBlock,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: Radius.sm,
        },
      ]}
    >
      <View style={[styles.codeHeader, { borderBottomColor: colors.border }]}>
        <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
          {language || 'kode'}
        </Text>
        <Pressable
          onPress={() => void handleCopyCode()}
          style={styles.codeCopyBtn}
          accessibilityRole="button"
          accessibilityLabel="Salin kode"
        >
          <Icon
            name={copied ? 'check' : 'copy'}
            variant={copied ? 'solid' : 'regular'}
            size={12}
            color={copied ? colors.textPure : colors.textSecondary}
          />
          <Text
            style={[
              Typography.monoXs,
              { color: copied ? colors.textPure : colors.textSecondary },
            ]}
          >
            {copied ? 'Disalin' : 'Salin'}
          </Text>
        </Pressable>
      </View>

      <GestureScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator
      >
        <Text
          selectable
          style={[styles.codeText, { color: colors.textPrimary }]}
        >
          {code.replace(/\n$/, '')}
        </Text>
      </GestureScrollView>
    </View>
  );
}

/**
 * Pesan asisten FX Intelligence (rata kiri polos, render Markdown aman saat streaming,
 * dan kartu usulan tugas jika meta.action tersedia).
 */
export const MessageAI = React.memo(function MessageAI({
  message,
  isStreamingThis = false,
  isLastAssistant = false,
  onToggleLike,
  onRegenerate,
  onConfirmTodos,
  onDismissTodos,
  onOpenTodos,
  onLongPress,
}: MessageAIProps) {
  const colors = useThemeColors();
  const aiName = useUiStore((state) => state.aiPersonalization.aiName);
  const [copied, setCopied] = useState(false);

  const hasPriorities = Boolean(message.priorities && message.priorities.length > 0);
  const action = message.meta?.action;
  const webSources = message.meta?.sources ?? [];

  const renderedMarkdown = useMemo(
    () => prepareSafeMarkdownForRender(message.content),
    [message.content],
  );

  const markdownStyles = useMemo<MarkdownStyleMap>(
    () => ({
      body: {
        ...Typography.bodyMd,
        lineHeight: 24,
        color: colors.textPrimary,
      },
      paragraph: {
        marginTop: 0,
        marginBottom: Spacing.gutterMd,
        color: colors.textPrimary,
      },
      heading1: {
        ...Typography.headlineMd,
        color: colors.textPure,
        marginTop: Spacing.gutterSm,
        marginBottom: Spacing.gutterSm,
      },
      heading2: {
        ...Typography.titleSm,
        fontFamily: FontFamilies.sansSemiBold,
        fontSize: 17,
        lineHeight: 24,
        color: colors.textPure,
        marginTop: Spacing.gutterSm,
        marginBottom: Spacing.gutterXs,
      },
      heading3: {
        ...Typography.titleSm,
        color: colors.textPure,
        marginTop: Spacing.gutterXs,
        marginBottom: Spacing.gutterXs,
      },
      strong: {
        fontFamily: FontFamilies.sansSemiBold,
        color: colors.textPure,
      },
      em: {
        fontStyle: 'italic',
        color: colors.textPrimary,
      },
      s: {
        textDecorationLine: 'line-through',
        color: colors.textSecondary,
      },
      blockquote: {
        backgroundColor: colors.surface,
        borderLeftColor: colors.borderStrong,
        borderLeftWidth: 3,
        paddingHorizontal: Spacing.gutterMd,
        paddingVertical: Spacing.gutterSm,
        marginVertical: Spacing.gutterSm,
      },
      hr: {
        backgroundColor: colors.border,
        height: BorderWidth.hairline,
        marginVertical: Spacing.gutterMd,
      },
      bullet_list: {
        marginBottom: Spacing.gutterSm,
      },
      ordered_list: {
        marginBottom: Spacing.gutterSm,
      },
      list_item: {
        marginBottom: Spacing.gutterXs,
      },
      bullet_list_icon: {
        color: colors.textSecondary,
        marginRight: Spacing.gutterSm,
      },
      ordered_list_icon: {
        fontFamily: FontFamilies.monoRegular,
        fontSize: 12,
        color: colors.textPure,
        marginRight: Spacing.gutterSm,
      },
      code_inline: {
        fontFamily: FontFamilies.monoMedium,
        fontSize: 12,
        color: colors.textPure,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: BorderWidth.hairline,
        borderRadius: Radius.sm,
        paddingHorizontal: 6,
        paddingVertical: 1,
      },
      table: {
        borderColor: colors.border,
        borderWidth: BorderWidth.hairline,
        borderRadius: Radius.sm,
        marginVertical: Spacing.gutterSm,
      },
      thead: {
        backgroundColor: colors.surfaceElevated,
      },
      th: {
        flex: 0,
        minWidth: 120,
        maxWidth: 260,
        fontFamily: FontFamilies.sansMedium,
        color: colors.textPure,
        paddingHorizontal: Spacing.gutterMd,
        paddingVertical: Spacing.gutterSm,
        borderColor: colors.border,
        borderBottomWidth: BorderWidth.hairline,
      },
      td: {
        flex: 0,
        minWidth: 120,
        maxWidth: 260,
        color: colors.textPrimary,
        paddingHorizontal: Spacing.gutterMd,
        paddingVertical: Spacing.gutterSm,
        borderColor: colors.border,
        borderTopWidth: BorderWidth.hairline,
      },
      link: {
        color: colors.textPure,
        textDecorationLine: 'underline',
      },
    }),
    [colors],
  );

  const markdownRules = useMemo<Record<string, MarkdownRuleRenderer>>(
    () => ({
      fence: (node: MarkdownAstNode) => (
        <MonochromeCodeBlock
          key={node.key}
          code={node.content ?? ''}
          language={node.sourceInfo ?? ''}
        />
      ),
      code_block: (node: MarkdownAstNode) => (
        <MonochromeCodeBlock
          key={node.key}
          code={node.content ?? ''}
          language=""
        />
      ),
      table: (node: MarkdownAstNode, children) => (
        <GestureScrollView
          key={node.key}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator
          style={[
            styles.tableScroll,
            { borderColor: colors.border, borderRadius: Radius.sm },
          ]}
          contentContainerStyle={styles.tableScrollContent}
        >
          <View>{children}</View>
        </GestureScrollView>
      ),
      image: (node: MarkdownAstNode) => (
        <Text
          key={node.key}
          style={[Typography.monoXs, { color: colors.textSecondary }]}
        >
          {`[Gambar: ${node.attributes?.alt || 'lampiran'}]`}
        </Text>
      ),
    }),
    [colors.border, colors.textSecondary],
  );

  const handleCopy = async () => {
    const textToCopy = hasPriorities
      ? [
          ...(message.priorities ?? []).map(
            (p) =>
              `${p.rank}. [${p.level}] ${p.title}${p.suggestedSlot ? ` (${p.suggestedSlot.start}-${p.suggestedSlot.end})` : ''} — ${p.reason}`,
          ),
          message.prioritySummary ?? '',
        ]
          .filter(Boolean)
          .join('\n')
      : renderedMarkdown;

    await Clipboard.setStringAsync(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!hasPriorities && renderedMarkdown.length === 0 && !action) {
    return null;
  }

  return (
    <Animated.View entering={FadeIn.duration(150)}>
      <Pressable
        onLongPress={() => onLongPress(message)}
        style={styles.container}
        accessibilityRole="text"
      >
        <View style={styles.brandRow}>
          <Text style={[Typography.monoXs, { color: colors.textSecondary }]}>
            {hasPriorities
              ? `${aiName.toUpperCase()} · ANALISIS`
              : aiName.toUpperCase()}
          </Text>
        </View>

        {hasPriorities && message.priorities ? (
          <PriorityAnalysisMessage
            priorities={message.priorities}
            summary={message.prioritySummary}
            onOpenTodos={onOpenTodos}
            onResetPlan={onRegenerate}
          />
        ) : renderedMarkdown.length > 0 ? (
          <View style={styles.markdownWrap}>
            <Markdown
              style={markdownStyles}
              rules={markdownRules}
              onLinkPress={(url) => {
                if (isSafeExternalUrl(url)) {
                  void Linking.openURL(url).catch(() => {});
                }
                return false;
              }}
            >
              {renderedMarkdown}
            </Markdown>
          </View>
        ) : null}

        {!isStreamingThis && webSources.length > 0 ? (
          <View style={styles.sourcesRow}>
            {webSources.map((src) => (
              <Pressable
                key={src.domain}
                onPress={() => {
                  if (isSafeExternalUrl(src.url)) {
                    void Linking.openURL(src.url).catch(() => {});
                  }
                }}
                style={({ pressed }) => [
                  styles.sourceIconBadge,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    borderRadius: Radius.full,
                  },
                  pressed && { opacity: 0.7 },
                ]}
                accessibilityRole="link"
                accessibilityLabel={src.domain}
              >
                <Image
                  source={{ uri: src.faviconUrl }}
                  style={styles.sourceFavicon}
                  contentFit="contain"
                />
              </Pressable>
            ))}
          </View>
        ) : null}

        {action &&
        (action.type === 'propose_todos' || action.type === 'manage_todos') ? (
          <ProposedTodosCard
            messageId={message.id}
            action={action}
            onConfirm={onConfirmTodos}
            onDismiss={onDismissTodos}
            onOpenTodos={onOpenTodos}
          />
        ) : null}

        {!isStreamingThis && !hasPriorities ? (
          <MessageActions
            liked={message.liked}
            copied={copied}
            showRegenerate={isLastAssistant}
            onCopy={() => void handleCopy()}
            onRegenerate={onRegenerate}
            onToggleLike={() => onToggleLike(message.id)}
          />
        ) : null}
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutterMd,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  markdownWrap: {
    marginTop: 2,
  },
  codeBlock: {
    borderWidth: BorderWidth.hairline,
    marginVertical: Spacing.gutterSm,
    overflow: 'hidden',
  },
  codeHeader: {
    borderBottomWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.gutterMd,
    paddingVertical: Spacing.gutterXs + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  codeText: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 12,
    lineHeight: 18,
    padding: Spacing.gutterMd,
  },
  tableScroll: {
    borderWidth: BorderWidth.hairline,
    marginVertical: Spacing.gutterSm,
  },
  tableScrollContent: {
    flexGrow: 1,
  },
  sourcesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  sourceIconBadge: {
    width: 28,
    height: 28,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceFavicon: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
});
