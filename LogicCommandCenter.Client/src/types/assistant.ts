export type AssistantPhase = 'idle' | 'thinking' | 'speaking' | 'error';

export type AssistantMessageRole = 'assistant' | 'user';

export type AssistantMessageStatus = 'complete' | 'streaming' | 'error';

export interface AssistantMessage {
  id: string;
  role: AssistantMessageRole;
  content: string;
  createdAt: number;
  status: AssistantMessageStatus;
  attachments?: string[];
}

export type AssistantUiActionType =
  | 'scroll_to_section'
  | 'scroll_to_project'
  | 'scroll_to_background'
  | 'scroll_to_vault'
  | 'open_contact_modal'
  | 'download_cv'
  | 'open_scheduler'
  | 'open_blog'
  | 'open_blog_post'
  | 'scroll_to_feedback'
  | 'open_metric_drawer'
  | 'switch_language'
  | 'set_theme';

export interface AssistantUiAction {
  type: AssistantUiActionType;
  target?: string;
  parameter?: string;
  category?: string;
  locale?: 'bg' | 'de' | 'uk' | 'ru' | 'en';
  mode?: 'light' | 'dark';
  label: string;
}

export interface AssistantChatRequest {
  message: string;
  conversationId?: string;
  layoutLocale?: 'bg' | 'de' | 'uk' | 'ru' | 'en';
  files?: File[];
}

export type AssistantStreamErrorCode = 'rate_limited' | 'timeout' | 'guardrail' | 'server_error';

export type AssistantStreamEvent =
  | {
      type: 'token';
      text: string;
    }
  | {
      type: 'done';
      conversationId: string;
    }
  | {
      type: 'error';
      code: AssistantStreamErrorCode;
      message: string;
    };

export interface AssistantStreamOptions {
  signal?: AbortSignal;
}
