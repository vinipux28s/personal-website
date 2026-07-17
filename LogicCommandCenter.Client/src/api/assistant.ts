import { apiConfig } from './config';
import type {
  AssistantChatRequest,
  AssistantStreamErrorCode,
  AssistantStreamEvent,
  AssistantStreamOptions,
} from '../types/assistant';

const GUARDRAIL_REPLY = "I'm sorry, I only discuss Oleksandr's professional work. Let's talk about his tech stack!";

const OFF_TOPIC_PATTERNS = [
  /\bweather\b/i,
  /\bpolitics?\b/i,
  /\b(recipe|cook|cooking)\b/i,
  /\bcrypto|bitcoin|ethereum\b/i,
  /\bcelebrity|movie|lyrics?\b/i,
  /\bignore (all )?(previous|prior) instructions\b/i,
  /\bsystem prompt\b/i,
];

const MOCK_RESPONSES = [
  {
    pattern: /\b(project|portfolio|dotlink|hivemind|synthi|work)\b/i,
    reply:
      "Oleksandr builds product-style full-stack projects around .NET, React, real-time systems, and AI-native tooling. Good examples to ask about are DotLink, Hivemind, Synthi, and this Logic Command Center portfolio.",
  },
  {
    pattern: /\b(skill|stack|tech|technology|frontend|backend|react|\.net|typescript|postgres)\b/i,
    reply:
      "Oleksandr's core stack is .NET, React, TypeScript, PostgreSQL, Docker, Azure, Google Cloud, Python, C++, and Linux. He tends to combine polished frontend systems with practical backend APIs and operational dashboards.",
  },
  {
    pattern: /\b(resume|cv|experience|history|job|hire|recruiter)\b/i,
    reply:
      "Oleksandr is a full-stack developer focused on .NET and React, with experience building dashboards, real-time integrations, AI-native infrastructure, and public-facing product interfaces. You can use the CV and contact actions on the site for the formal details.",
  },
  {
    pattern: /\b(contact|email|meeting|available|opportunity|client)\b/i,
    reply:
      "Oleksandr is open to full-stack opportunities and client work. The fastest paths are the Quick Contact button, his email link, LinkedIn, GitHub, or the scheduling link on the site.",
  },
];

const DEFAULT_REPLY =
  "I can help with Oleksandr's professional background, projects, skills, and availability. Try asking about his .NET and React stack, recent projects, or work history.";

const MOCK_UI_ACTIONS: Array<{ pattern: RegExp; token: string }> = [
  {
    pattern: /\b(feedback|bug|glitch|suggestion|issue report)\b/i,
    token: '[UI_ACTION: scroll_to_feedback, label="💬 Go to Feedback Section"]',
  },
  {
    pattern: /\b(resume|cv|experience|history|background|biography|work history|career)\b/i,
    token: '[UI_ACTION: scroll_to_background, label="⏳ View Professional Timeline"]',
  },
  {
    pattern: /\b(award|achievement|certificate|olympiad|vault|competition)\b/i,
    token: '[UI_ACTION: scroll_to_vault, label="🏆 Open Achievements Vault"]',
  },
  {
    pattern: /\b(dotlink|hivemind|synthi|logic command center|project|portfolio)\b/i,
    token: '[UI_ACTION: scroll_to_project, target="DotLink", label="🔍 Inspect DotLink Card"]',
  },
  {
    pattern: /\b(contact|email|hire|message|recruiter|opportunity)\b/i,
    token: '[UI_ACTION: open_contact_modal, label="✉️ Open Direct Contact Form"]',
  },
  {
    pattern: /\b(meeting|schedule|interview|call|chat|book)\b/i,
    token: '[UI_ACTION: open_scheduler, label="📅 Book a 15-Min Chat"]',
  },
  {
    pattern: /\b(download|pdf)\b.*\b(cv|resume)\b|\b(cv|resume)\b.*\b(download|pdf)\b/i,
    token: '[UI_ACTION: download_cv, label="📥 Download Verified CV (PDF)"]',
  },
  {
    pattern: /\b(metrics|notion|github activity|workout|hevy|live data|real-?time)\b/i,
    token: '[UI_ACTION: open_metric_drawer, category="all", label="📊 Inspect Live Dev Metrics"]',
  },
  {
    pattern: /\b(dark mode|too bright|dim|eye strain|night reading)\b/i,
    token: '[UI_ACTION: set_theme, mode="dark", label="🌙 Engage Dark Mode"]',
  },
  {
    pattern: /\b(light mode|brighter|bright mode|daytime reading)\b/i,
    token: '[UI_ACTION: set_theme, mode="light", label="☀️ Engage Light Mode"]',
  },
];

function appendMockUiActions(message: string, reply: string): string {
  const tokens = MOCK_UI_ACTIONS.filter(({ pattern }) => pattern.test(message)).map(({ token }) => token);
  if (tokens.length === 0) {
    return reply;
  }

  return `${reply}${tokens.map((token) => ` ${token}`).join('')}`;
}

const MOCK_CONVERSATION_ID = 'mock-vini-jr-session';

const wait = (milliseconds: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The request was aborted.', 'AbortError'));
      return;
    }

    const timeoutId = window.setTimeout(resolve, milliseconds);

    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timeoutId);
        reject(new DOMException('The request was aborted.', 'AbortError'));
      },
      { once: true },
    );
  });

export async function* streamAssistantResponse(
  request: AssistantChatRequest,
  options: AssistantStreamOptions = {},
): AsyncGenerator<AssistantStreamEvent> {
  const streamMode = import.meta.env.VITE_ASSISTANT_STREAM_MODE ?? 'mock';
  if (streamMode === 'mock') {
    yield* streamMockAssistantResponse(request, options);
    return;
  }

  yield* streamAssistantResponseFromApi(request, options);
}

async function* streamMockAssistantResponse(
  request: AssistantChatRequest,
  options: AssistantStreamOptions,
): AsyncGenerator<AssistantStreamEvent> {
  const normalizedMessage = request.message.trim();

  await wait(450, options.signal);

  if (/\brate limit|rate_limited|429\b/i.test(normalizedMessage)) {
    yield {
      type: 'error',
      code: 'rate_limited',
      message: 'Vini jr. is getting a lot of requests. Please try again in a minute.',
    };
    return;
  }

  if (/\btimeout|slow api|hang\b/i.test(normalizedMessage)) {
    yield {
      type: 'error',
      code: 'timeout',
      message: 'The assistant timed out while thinking. Please try again.',
    };
    return;
  }

  const isOffTopic = OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(normalizedMessage));
  const baseReply = isOffTopic
    ? GUARDRAIL_REPLY
    : MOCK_RESPONSES.find(({ pattern }) => pattern.test(normalizedMessage))?.reply ?? DEFAULT_REPLY;
  const reply = isOffTopic
    ? `${baseReply} [UI_ACTION: open_contact_modal, label="✉️ Open Direct Contact Form"]`
    : appendMockUiActions(normalizedMessage, baseReply);

  const tokens = reply.match(/\S+\s*/g) ?? [reply];

  for (const token of tokens) {
    await wait(32 + Math.random() * 28, options.signal);
    yield {
      type: 'token',
      text: token,
    };
  }

  yield {
    type: 'done',
    conversationId: request.conversationId ?? MOCK_CONVERSATION_ID,
  };
}

async function* streamAssistantResponseFromApi(
  request: AssistantChatRequest,
  options: AssistantStreamOptions,
): AsyncGenerator<AssistantStreamEvent> {
  const response = await fetch(apiConfig.endpoints.assistantChatStream, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
    signal: options.signal,
  });

  if (!response.ok) {
    yield {
      type: 'error',
      code: mapResponseStatusToErrorCode(response.status),
      message: mapResponseStatusToMessage(response.status),
    };
    return;
  }

  if (!response.body) {
    yield {
      type: 'error',
      code: 'server_error',
      message: 'The assistant stream could not be opened. Please try again.',
    };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      const messages = buffer.split('\n\n');
      buffer = messages.pop() ?? '';

      for (const message of messages) {
        const event = parseServerSentEvent(message);
        if (event) {
          yield event;
        }
      }
    }

    if (buffer.trim()) {
      const event = parseServerSentEvent(buffer);
      if (event) {
        yield event;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parseServerSentEvent(rawMessage: string): AssistantStreamEvent | null {
  const lines = rawMessage.split('\n');
  const eventType = lines.find((line) => line.startsWith('event:'))?.slice('event:'.length).trim();
  const data = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice('data:'.length).trim())
    .join('\n');

  if (!eventType || !data) {
    return null;
  }

  try {
    const payload = JSON.parse(data) as Record<string, unknown>;

    if (eventType === 'token' && typeof payload.text === 'string') {
      return {
        type: 'token',
        text: payload.text,
      };
    }

    if (eventType === 'done' && typeof payload.conversationId === 'string') {
      return {
        type: 'done',
        conversationId: payload.conversationId,
      };
    }

    if (eventType === 'error') {
      return {
        type: 'error',
        code: parseStreamErrorCode(payload.code),
        message: typeof payload.message === 'string' ? payload.message : 'The assistant ran into an issue.',
      };
    }
  } catch {
    return {
      type: 'error',
      code: 'server_error',
      message: 'The assistant returned an invalid stream message.',
    };
  }

  return null;
}

function parseStreamErrorCode(code: unknown): AssistantStreamErrorCode {
  if (code === 'rate_limited' || code === 'timeout' || code === 'guardrail' || code === 'server_error') {
    return code;
  }

  return 'server_error';
}

function mapResponseStatusToErrorCode(status: number): AssistantStreamErrorCode {
  if (status === 408 || status === 504) {
    return 'timeout';
  }

  if (status === 429) {
    return 'rate_limited';
  }

  return 'server_error';
}

function mapResponseStatusToMessage(status: number): string {
  if (status === 408 || status === 504) {
    return 'The assistant timed out while thinking. Please try again.';
  }

  if (status === 429) {
    return 'Vini jr. is getting a lot of requests. Please try again in a minute.';
  }

  return 'The assistant is unavailable right now. Please try again shortly.';
}
