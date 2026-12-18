declare module 'react-native-markdown-display' {
  import type { ComponentType, ReactNode } from 'react';
  import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

  export type MarkdownStyleValue = ViewStyle | TextStyle | ImageStyle;
  export type MarkdownStyleMap = Record<string, MarkdownStyleValue>;

  export interface MarkdownAstNode {
    key: string;
    content?: string;
    sourceInfo?: string;
    attributes?: Record<string, string>;
  }

  export type MarkdownRuleRenderer = (
    node: MarkdownAstNode,
    children: ReactNode[],
    parentNodes: MarkdownAstNode[],
    styles: MarkdownStyleMap,
  ) => ReactNode;

  export interface MarkdownProps {
    children: string;
    style?: MarkdownStyleMap;
    mergeStyle?: boolean;
    rules?: Record<string, MarkdownRuleRenderer>;
    onLinkPress?: (url: string) => boolean;
  }

  const Markdown: ComponentType<MarkdownProps>;
  export default Markdown;
}
