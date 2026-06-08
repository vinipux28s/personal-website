import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, Bot, Loader2, MessageCircle, Send, X } from 'lucide-react';
import { streamAssistantResponse } from '../../../api/assistant';
import type { AssistantMessage, AssistantPhase } from '../../../types/assistant';
import { ViniJrMascot } from './ViniJrMascot';

const INITIAL_MESSAGE: AssistantMessage = {
  id: 'assistant-welcome',
  role: 'assistant',
  content: "Hi, I'm Vini jr. Ask me about Oleksandr's skills, projects, or work history.",
  createdAt: Date.now(),
  status: 'complete',
};

const createMessageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export function ViniJrWidget() {
  const [hasEntered, setHasEntered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([INITIAL_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [phase, setPhase] = useState<AssistantPhase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const idleTimeoutRef = useRef<number | null>(null);

  const canSend = inputValue.trim().length > 0 && !isStreaming;

  const statusLabel = useMemo(() => {
    if (phase === 'thinking') {
      return 'Thinking';
    }

    if (phase === 'speaking') {
      return 'Streaming';
    }

    if (phase === 'error') {
      return 'Issue detected';
    }

    return 'Ready';
  }, [phase]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setHasEntered(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (idleTimeoutRef.current) {
        window.clearTimeout(idleTimeoutRef.current);
      }
    };
  }, []);

  const resetToIdleSoon = (delay = 900) => {
    if (idleTimeoutRef.current) {
      window.clearTimeout(idleTimeoutRef.current);
    }

    idleTimeoutRef.current = window.setTimeout(() => {
      setPhase('idle');
      idleTimeoutRef.current = null;
    }, delay);
  };

  const updateAssistantMessage = (
    messageId: string,
    updater: (message: AssistantMessage) => AssistantMessage,
  ) => {
    setMessages((currentMessages) =>
      currentMessages.map((message) => (message.id === messageId ? updater(message) : message)),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const messageText = inputValue.trim();
    if (!messageText || isStreaming) {
      return;
    }

    const userMessage: AssistantMessage = {
      id: createMessageId(),
      role: 'user',
      content: messageText,
      createdAt: Date.now(),
      status: 'complete',
    };
    const assistantMessageId = createMessageId();
    const assistantMessage: AssistantMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
    };

    if (idleTimeoutRef.current) {
      window.clearTimeout(idleTimeoutRef.current);
      idleTimeoutRef.current = null;
    }

    setMessages((currentMessages) => [...currentMessages, userMessage, assistantMessage]);
    setInputValue('');
    setErrorMessage(null);
    setPhase('thinking');
    setIsStreaming(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    let receivedToken = false;
    let didError = false;

    try {
      for await (const streamEvent of streamAssistantResponse(
        { message: messageText, conversationId },
        { signal: abortController.signal },
      )) {
        if (streamEvent.type === 'token') {
          if (!receivedToken) {
            receivedToken = true;
            setPhase('speaking');
          }

          updateAssistantMessage(assistantMessageId, (message) => ({
            ...message,
            content: `${message.content}${streamEvent.text}`,
          }));
          continue;
        }

        if (streamEvent.type === 'done') {
          setConversationId(streamEvent.conversationId);
          continue;
        }

        didError = true;
        setErrorMessage(streamEvent.message);
        setPhase('error');
        updateAssistantMessage(assistantMessageId, (message) => ({
          ...message,
          content: streamEvent.message,
          status: 'error',
        }));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        didError = true;
        setErrorMessage('The assistant is unavailable right now. Please try again shortly.');
        setPhase('error');
        updateAssistantMessage(assistantMessageId, (message) => ({
          ...message,
          content: 'The assistant is unavailable right now. Please try again shortly.',
          status: 'error',
        }));
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);

      updateAssistantMessage(assistantMessageId, (message) => ({
        ...message,
        status: message.status === 'error' ? 'error' : 'complete',
        content: message.content || 'I could not generate a response. Please try again.',
      }));

      resetToIdleSoon(didError ? 1500 : 900);
    }
  };

  return (
    <div
      className={`pointer-events-none fixed bottom-4 right-4 z-[45] transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] md:bottom-6 md:right-6 ${
        hasEntered ? 'translate-x-0 opacity-100' : 'translate-x-20 opacity-0'
      }`}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="pointer-events-auto block bg-transparent text-left"
          aria-label="Open Vini jr. assistant"
        >
          <ViniJrMascot phase={phase} compact className="h-[196px] w-[280px] sm:h-[210px] sm:w-[308px]">
            <div className="max-w-[212px] rounded-2xl border border-cyan-300/20 bg-[#08111f]/92 px-4 py-3 text-white shadow-[0_20px_70px_rgba(0,0,0,0.45)] backdrop-blur-2xl transition-colors hover:border-cyan-300/45 hover:bg-[#0b1729]/96">
              <span className="flex items-center gap-1.5 text-sm font-semibold leading-none">
                <Bot className="h-3.5 w-3.5 text-cyan-200" />
                Vini jr.
              </span>
              <span className="mt-2 flex items-center gap-1.5 text-[11px] text-cyan-100/65">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.75)]" />
                {statusLabel}
              </span>
              <p className="mt-2 text-xs leading-relaxed text-white/65">
                Ask about Oleksandr&apos;s stack, projects, or experience.
              </p>
            </div>
          </ViniJrMascot>
        </button>
      ) : (
        <div className="pointer-events-auto">
          <ViniJrMascot
            phase={phase}
            className="h-[560px] w-[min(calc(100vw-2rem),410px)] sm:h-[610px] sm:w-[410px]"
          >
            <section
              className="flex max-h-[min(500px,calc(100svh-6rem))] min-h-[430px] w-full flex-col overflow-hidden rounded-[28px] border border-cyan-300/18 bg-[#07101d]/95 text-white shadow-[0_24px_90px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
              aria-label="Vini jr. assistant chat"
            >
              <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-cyan-200" />
                    <h2 className="text-sm font-semibold">Vini jr.</h2>
                  </div>
                  <p className="mt-1 text-[11px] text-white/45">{statusLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/55 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close Vini jr. assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div
                ref={scrollContainerRef}
                className="flex-1 space-y-3 overflow-y-auto px-4 py-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10"
              >
                {messages.map((message) => {
                  const isAssistant = message.role === 'assistant';

                  return (
                    <div key={message.id} className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          isAssistant
                            ? message.status === 'error'
                              ? 'border border-red-400/25 bg-red-500/12 text-red-50'
                              : 'border border-white/10 bg-white/[0.07] text-white/85'
                            : 'bg-[#0070f3] text-white shadow-[0_8px_24px_rgba(0,112,243,0.28)]'
                        }`}
                      >
                        <p className="break-words">{message.content}</p>
                        {message.status === 'streaming' && message.content.length === 0 && (
                          <span className="inline-flex items-center gap-2 text-white/55">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Thinking
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorMessage && (
                <div className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-xs text-amber-50">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="border-t border-white/10 p-3">
                <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-black/20 p-2 focus-within:border-cyan-200/40">
                  <textarea
                    value={inputValue}
                    onChange={(event) => setInputValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    rows={1}
                    maxLength={500}
                    placeholder="Ask about Oleksandr..."
                    className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-white/35"
                    disabled={isStreaming}
                  />
                  <button
                    type="submit"
                    disabled={!canSend}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0070f3] text-white transition hover:bg-[#0b83ff] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30"
                    aria-label="Send message to Vini jr."
                  >
                    {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </form>
            </section>
          </ViniJrMascot>
        </div>
      )}
    </div>
  );
}
