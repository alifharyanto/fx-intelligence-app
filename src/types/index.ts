// Definisi tipe data global FX Intelligence (strict TypeScript tanpa any)

export type ThemeMode = 'dark' | 'light';

export type MessageRole = 'user' | 'assistant' | 'system';

export type PriorityLevel = 'TINGGI' | 'SEDANG' | 'RENDAH';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  hasPassword?: boolean;
  hasGoogleLinked?: boolean;
  timezone: string;
}

export interface ProposedTodoItem {
  title: string;
  description: string | null;
  deadline: string | null;
  deadlineHasTime: boolean;
  category: string;
  estimatedMinutes: number | null;
}

export interface ProposeTodosActionMeta {
  type: 'propose_todos';
  status: 'pending' | 'saved' | 'dismissed';
  todos: ProposedTodoItem[];
  savedTodoIds?: string[];
}

export interface TodoUpdateOperation {
  op: 'update';
  todoId: string;
  currentTitle: string;
  title?: string;
  description?: string | null;
  deadline?: string | null;
  deadlineHasTime?: boolean;
  category?: string;
  status?: TodoStatus;
}

export interface TodoDeleteOperation {
  op: 'delete';
  todoId: string;
  currentTitle: string;
}

export type TodoOperationItem = TodoUpdateOperation | TodoDeleteOperation;

export interface ManageTodosActionMeta {
  type: 'manage_todos';
  status: 'pending' | 'saved' | 'dismissed';
  operations: TodoOperationItem[];
}

export type ChatMessageActionMeta = ProposeTodosActionMeta | ManageTodosActionMeta;

export interface WebSourceItem {
  url: string;
  domain: string;
  faviconUrl: string;
  title: string;
}

export interface ChatMessageMeta {
  action?: ChatMessageActionMeta;
  sources?: WebSourceItem[];
  stopped?: boolean;
}

export interface PriorityItem {
  todoId: string;
  rank: number;
  level: PriorityLevel;
  title: string;
  reason: string;
  suggestedSlot: { start: string; end: string } | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  liked?: boolean;
  meta?: ChatMessageMeta | null;
  priorities?: PriorityItem[];
  prioritySummary?: string;
}

export type HistoryGroupKey =
  | 'DISEMATKAN'
  | 'HARI INI'
  | 'KEMARIN'
  | '7 HARI TERAKHIR'
  | 'LEBIH LAMA';

export interface ChatConversation {
  id: string;
  title: string | null;
  titleLocked: boolean;
  pinnedAt: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  snippet?: string | null;
}

export type TodoStatus = 'belum' | 'proses' | 'selesai';

export type TodoFilterTab = 'semua' | 'hari_ini' | 'selesai';

export type TodoGroupKey =
  | 'TERLEWAT'
  | 'HARI INI'
  | 'BESOK'
  | 'MINGGU INI'
  | 'NANTI'
  | 'TANPA TANGGAL'
  | 'SELESAI';

export interface TodoItem {
  id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  deadlineHasTime: boolean;
  category: string;
  status: TodoStatus;
  priorityScore: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoCategoryItem {
  id: string;
  name: string;
  createdAt: string;
}

export interface GreetingItem {
  style: string;
  text: string;
}

export type HomeShortcutIcon =
  | 'bolt'
  | 'wand-magic-sparkles'
  | 'clock'
  | 'list-check'
  | 'calendar-days'
  | 'lightbulb'
  | 'square-plus';

export interface HomeShortcutItem {
  label: string;
  prompt: string;
  icon: HomeShortcutIcon;
}

export type ReminderKind =
  | 'before_24h'
  | 'before_3h'
  | 'overdue'
  | 'digest_morning'
  | 'digest_evening';

export interface ReminderPlanItem {
  id: string;
  kind: ReminderKind;
  todoId: string | null;
  fireAt: string;
  title: string;
  body: string;
}

export type AiLanguageStyle =
  | 'seimbang'
  | 'formal'
  | 'santai'
  | 'ringkas'
  | 'suportif';

export type AiEmojiLevel = 'tidak_ada' | 'sedikit' | 'banyak';

export interface AiPersonalization {
  aiName: string;
  languageStyle: AiLanguageStyle;
  emojiLevel: AiEmojiLevel;
  customPrompt: string;
  importedMemory: string;
}
