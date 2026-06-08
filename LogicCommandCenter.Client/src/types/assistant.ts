export type AssistantPhase = 'idle' | 'thinking' | 'speaking' | 'error';

export type AssistantMessageRole = 'assistant' | 'user';

export type AssistantMessageStatus = 'complete' | 'streaming' | 'error';

export interface AssistantMessage {
  id: string;
  role: AssistantMessageRole;
  content: string;
  createdAt: number;
  status: AssistantMessageStatus;
}

export interface AssistantChatRequest {
  message: string;
  conversationId?: string;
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
