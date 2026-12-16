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
    pattern: /\b(salary|compensation)\b/i,
    reply: 'Oleksandr is open to discussing market-aligned compensation based on role scope and hours. Email viniwell2807@gmail.com.',
  },
  {
    pattern: /\b(pronounce|pronunciation)\b/i,
    reply: 'An approximate English pronunciation is **oh-lek-SAHN-dr vee-nee-CHEN-koh**.',
  },
  {
    pattern: /\b(project|portfolio|autocar|autonomous|iroc|dotlink|hivemind|synthi|work)\b/i,
    reply:
      "Oleksandr builds full-stack and robotics projects. Motion is a local-first editor, and AUTOCAR #009 uses OpenCV to follow lane markings.",
  },
  {
    pattern: /\b(skill|stack|tech|technology|frontend|backend|react|\.net|typescript|postgres)\b/i,
    reply:
      "Oleksandr's core stack is .NET, React, TypeScript, PostgreSQL, Docker, Azure, Google Cloud, Python, C++, and Linux. He tends to combine polished frontend systems with practical backend APIs and operational dashboards.",
  },
  {
    pattern: /\b(resume|cv|experience|history|job|hire|recruiter)\b/i,
    reply:
      "Oleksandr is a full-stack and systems engineer focused on .NET and React. He interned at Atomity and Technologica and co-founded Vectant.",
  },
  {
    pattern: /\b(contact|email|meeting|available|opportunity|client)\b/i,
    reply:
      "Oleksandr is open to remote work worldwide and to on-site or hybrid work in Burgas. Reach him at viniwell2807@gmail.com.",
  },
];

const DEFAULT_REPLY =
  "I can help with Oleksandr's professional background, projects, skills, and availability. Try asking about his .NET and React stack, recent projects, or work history.";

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
  if (import.meta.env.VITE_ASSISTANT_STREAM_MODE === 'mock') {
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

  const reply = OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(normalizedMessage))
    ? GUARDRAIL_REPLY
    : MOCK_RESPONSES.find(({ pattern }) => pattern.test(normalizedMessage))?.reply ?? DEFAULT_REPLY;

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
  let response: Response;

  try {
    const hasFiles = Boolean(request.files?.length);
    const body = hasFiles ? buildAssistantFormData(request) : JSON.stringify(request);
    response = await fetch(
      hasFiles ? apiConfig.endpoints.assistantChatStreamWithFiles : apiConfig.endpoints.assistantChatStream,
      {
        method: 'POST',
        headers: hasFiles ? undefined : { 'Content-Type': 'application/json' },
        body,
        signal: options.signal,
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    yield {
      type: 'error',
      code: 'server_error',
      message: buildNetworkErrorMessage(error),
    };
    return;
  }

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
  let receivedDone = false;
  let receivedToken = false;
  let receivedError = false;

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
        if (!event) {
          continue;
        }

        if (event.type === 'token') {
          receivedToken = true;
        }

        if (event.type === 'done') {
          receivedDone = true;
        }

        if (event.type === 'error') {
          receivedError = true;
        }

        yield event;
      }
    }

    if (buffer.trim()) {
      const event = parseServerSentEvent(buffer);
      if (event) {
        if (event.type === 'token') {
          receivedToken = true;
        }

        if (event.type === 'done') {
          receivedDone = true;
        }

        if (event.type === 'error') {
          receivedError = true;
        }

        yield event;
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    yield {
      type: 'error',
      code: 'server_error',
      message: buildNetworkErrorMessage(error),
    };
    return;
  } finally {
    reader.releaseLock();
  }

  if (!receivedError && !receivedDone) {
    yield {
      type: 'error',
      code: 'server_error',
      message: receivedToken
        ? 'The assistant stream ended before the response finished. Please try again.'
        : 'The assistant returned an empty response. Please try again.',
    };
  }
}

function buildAssistantFormData(request: AssistantChatRequest) {
  const formData = new FormData();
  formData.append('message', request.message);
  if (request.conversationId) formData.append('conversationId', request.conversationId);
  if (request.layoutLocale) formData.append('layoutLocale', request.layoutLocale);
  request.files?.forEach((file) => formData.append('files', file, file.name));
  return formData;
}

function buildNetworkErrorMessage(error: unknown): string {
  const endpoint = apiConfig.endpoints.assistantChatStream;
  const detail = error instanceof Error ? error.message : 'Unknown network error';

  return `Could not reach the assistant API at ${endpoint}. ${detail}`;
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
    return `The assistant timed out while thinking (HTTP ${status}). Please try again.`;
  }

  if (status === 429) {
    return 'Vini jr. is getting a lot of requests. Please try again in a minute.';
  }

  return `The assistant request failed (HTTP ${status}). Please try again shortly.`;
}
