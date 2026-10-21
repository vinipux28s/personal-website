import { beginAssistantExploration, recordExploration } from '../../../lib/exploration';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, Award, Calendar, Download, Hourglass, Languages, Layers, Loader2, Mail, MessageCircle, MessageSquare, Moon, Search, Send, Sun, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { streamAssistantResponse } from '../../../api/assistant';
import type { AssistantMessage, AssistantPhase, AssistantUiAction } from '../../../types/assistant';
import { assistantBlogHref, parseAssistantContent, readAssistantNavigation, saveAssistantNavigation } from './assistant-actions';
import { readSiteControlState } from '../../../lib/site-control-state';
import { useSiteLocale } from '../../../i18n/locale-context';
import type { ResolvedThemeMode } from '../../../lib/theme-preference';

const createInitialMessage = (welcome: string): AssistantMessage => ({
  id: 'assistant-welcome',
  role: 'assistant',
  content: welcome,
  createdAt: Date.now(),
  status: 'complete',
});

const createMessageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const getActionIcon = (action: AssistantUiAction) => {
  switch (action.type) {
    case 'scroll_to_section':
      return Layers;
    case 'scroll_to_project':
      return Search;
    case 'scroll_to_background':
      return Hourglass;
    case 'scroll_to_vault':
      return Award;
    case 'open_contact_modal':
      return Mail;
    case 'download_cv':
      return Download;
    case 'open_scheduler':
      return Calendar;
    case 'open_blog':
    case 'open_blog_post':
      return MessageSquare;
    case 'scroll_to_feedback':
      return MessageSquare;
    case 'open_metric_drawer':
      return Activity;
    case 'switch_language':
      return Languages;
    case 'set_theme':
      return action.mode === 'light' ? Sun : Moon;
  }
};

const dispatchAssistantAction = (action: AssistantUiAction) => {
  const expected: Record<string, string> = { switch_language: 'controls.language', set_theme: 'controls.theme', open_contact_modal: 'contact.open', open_metric_drawer: 'status.open', scroll_to_background: 'sections.background', scroll_to_vault: 'sections.achievements', scroll_to_feedback: 'sections.contact', scroll_to_project: 'projects.open' };
  beginAssistantExploration(action.type === 'scroll_to_section' ? 'sections.' + action.target : expected[action.type]);
  window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: action }));
};

const formatActionLabel = (label: string) => {
  return label.replace(/^[^\p{L}\p{N}]+/u, '');
};

const chatSpring = { type: 'spring' as const, stiffness: 520, damping: 38, mass: 0.75 };

interface ViniJrWidgetProps {
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  showLauncher?: boolean;
  themeMode?: ResolvedThemeMode;
}

export function ViniJrWidget({
  isOpen: controlledIsOpen,
  onOpenChange,
  showLauncher = true,
  themeMode = 'dark',
}: ViniJrWidgetProps) {
  const { copy, getCvHref, locale } = useSiteLocale();
  const navigate = useNavigate();
  const [restoredNavigation] = useState(readAssistantNavigation);
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>(() => restoredNavigation?.messages ?? [createInitialMessage(copy.assistant.welcome)]);
  const [inputValue, setInputValue] = useState(restoredNavigation?.inputValue ?? '');
  const [phase, setPhase] = useState<AssistantPhase>('idle');
  const [conversationId, setConversationId] = useState<string | undefined>(restoredNavigation?.conversationId);
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const idleTimeoutRef = useRef<number | null>(null);
  const navigationStateRef = useRef({ messages, inputValue, conversationId });
  navigationStateRef.current = { messages, inputValue, conversationId };

  const canSend = inputValue.trim().length > 0 && !isStreaming;
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  useEffect(() => { if (isOpen) recordExploration('assistant.open', true); }, [isOpen]);
  const isLightTheme = themeMode === 'light';

  useEffect(() => {
    saveAssistantNavigation(navigationStateRef.current);
  }, [messages, inputValue, conversationId]);

  useEffect(() => {
    const persist = () => {
      saveAssistantNavigation(navigationStateRef.current);
      abortControllerRef.current?.abort();
    };
    window.addEventListener('pagehide', persist);
    return () => window.removeEventListener('pagehide', persist);
  }, []);

  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const saved = readAssistantNavigation();
      if (saved) {
        navigationStateRef.current = { ...saved, conversationId: saved.conversationId };
        setMessages(saved.messages);
        setInputValue(saved.inputValue);
        setConversationId(saved.conversationId);
      }
      if (!isControlled) setUncontrolledIsOpen(readSiteControlState().assistantOpen);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [isControlled]);

  const panelClass = isLightTheme
    ? 'border-slate-200/80 bg-white/95 text-slate-950 shadow-[0_24px_70px_rgba(15,23,42,0.14)]'
    : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] text-white shadow-[0_24px_90px_rgba(0,0,0,0.55)]';

  const headerBorderClass = isLightTheme ? 'border-slate-200/80' : 'border-white/10';
  const mutedTextClass = isLightTheme ? 'text-slate-500' : 'text-gray-400';
  const assistantBubbleClass = isLightTheme
    ? 'border-slate-200/80 bg-slate-950/[0.03] text-slate-800'
    : 'border-white/10 bg-white/[0.07] text-white/85';
  const assistantErrorBubbleClass = isLightTheme
    ? 'border-red-300 bg-red-50 text-red-800'
    : 'border border-red-400/25 bg-red-500/12 text-red-50';
  const actionButtonClass = isLightTheme
    ? 'border-[#0070f3]/25 bg-[#0070f3]/8 text-[#0070f3] hover:border-[#0070f3]/40 hover:bg-[#0070f3]/14'
    : 'border-[#0070f3]/25 bg-[#0070f3]/10 text-[#66b3ff] hover:border-[#0070f3]/45 hover:bg-[#0070f3]/16';
  const inputWrapperClass = isLightTheme
    ? 'border-slate-200/80 bg-slate-950/[0.02] focus-within:border-[#0070f3]/45 focus-within:ring-2 focus-within:ring-[#0070f3]/15'
    : 'border-white/10 bg-black/20 focus-within:border-[#0070f3]/45 focus-within:ring-2 focus-within:ring-[#0070f3]/15';
  const inputClass = isLightTheme
    ? 'text-slate-900 placeholder:text-slate-400'
    : 'text-white placeholder:text-white/35';
  const closeButtonClass = isLightTheme
    ? 'border-slate-200/80 bg-slate-950/[0.03] text-slate-500 hover:bg-slate-950/[0.06] hover:text-slate-800'
    : 'border-white/10 bg-white/5 text-white/55 hover:bg-white/10 hover:text-white';

  useEffect(() => {
    setMessages((current) => {
      const welcome = current.find((message) => message.id === 'assistant-welcome');
      if (!welcome) {
        return current;
      }

      return current.map((message) =>
        message.id === 'assistant-welcome' ? { ...message, content: copy.assistant.welcome } : message,
      );
    });
  }, [copy.assistant.welcome]);

  const statusLabel = useMemo(() => {
    if (phase === 'thinking') {
      return copy.assistant.thinking;
    }

    if (phase === 'speaking') {
      return copy.assistant.streaming;
    }

    if (phase === 'error') {
      return copy.assistant.error;
    }

    return copy.assistant.ready;
  }, [copy.assistant, phase]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [messages]);

  useEffect(() => {
    const openAssistant = () => {
      if (!isControlled) {
        setUncontrolledIsOpen(true);
      }

      onOpenChange?.(true);
    };

    const closeAssistant = () => {
      if (!isControlled) {
        setUncontrolledIsOpen(false);
      }

      onOpenChange?.(false);
    };

    window.addEventListener('lcc:assistant-open', openAssistant);
    window.addEventListener('lcc:assistant-close', closeAssistant);

    return () => {
      abortControllerRef.current?.abort();
      if (idleTimeoutRef.current) {
        window.clearTimeout(idleTimeoutRef.current);
      }

      window.removeEventListener('lcc:assistant-open', openAssistant);
      window.removeEventListener('lcc:assistant-close', closeAssistant);
    };
  }, [isControlled, onOpenChange]);

  const setWidgetOpen = (nextOpen: boolean) => {
    if (!isControlled) {
      setUncontrolledIsOpen(nextOpen);
    }

    onOpenChange?.(nextOpen);
  };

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
    setPhase('thinking');
    setIsStreaming(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    let receivedToken = false;
    let responseText = '';
    let receivedDone = false;
    let didError = false;

    try {
      for await (const streamEvent of streamAssistantResponse(
        { message: messageText, conversationId, layoutLocale: locale },
        { signal: abortController.signal },
      )) {
        if (streamEvent.type === 'token') {
          responseText += streamEvent.text;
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
          receivedDone = true;
          continue;
        }

        didError = true;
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
        setPhase('error');
        const fallbackMessage =
          error instanceof Error
            ? error.message
            : copy.assistant.unavailable;
        updateAssistantMessage(assistantMessageId, (message) => ({
          ...message,
          content: fallbackMessage,
          status: 'error',
        }));
      }
    } finally {
      if (receivedDone && responseText.trim() && !didError && !abortController.signal.aborted) recordExploration('assistant.reply');
      abortControllerRef.current = null;
      setIsStreaming(false);

      updateAssistantMessage(assistantMessageId, (message) => {
        if (message.status === 'error') {
          return message;
        }

        return {
          ...message,
          status: 'complete',
          content: message.content || copy.assistant.emptyResponse,
        };
      });

      resetToIdleSoon(didError ? 1500 : 900);
    }
  };

  const chatPanel = (
    <motion.section
      key="assistant-chat"
      initial={{ opacity: 0, scale: 0.72, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.72, y: 28 }}
      transition={chatSpring}
      style={{ transformOrigin: '100% 100%' }}
      className={`pointer-events-auto ml-auto flex max-h-[min(500px,calc(100svh-8rem))] min-h-[360px] w-[min(calc(100vw-2rem),372px)] flex-col overflow-hidden rounded-2xl border backdrop-blur-xl sm:w-[388px] ${panelClass}`}
      aria-label="Vini jr. assistant chat"
    >
        {!isLightTheme && (
          <div className="pointer-events-none absolute -top-16 -right-16 h-32 w-32 rounded-full bg-[#0070f3]/15 blur-3xl" aria-hidden="true" />
        )}

        <header className={`relative flex items-center justify-between border-b px-4 py-3.5 ${headerBorderClass}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <MessageCircle className="h-4 w-4 text-[#0070f3]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Vini jr.</h2>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    phase === 'error'
                      ? 'bg-red-400'
                      : phase === 'thinking' || phase === 'speaking'
                        ? 'bg-[#66b3ff] animate-pulse'
                        : 'bg-emerald-400'
                  }`}
                />
                <p className={`text-[11px] ${mutedTextClass}`}>{statusLabel}</p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWidgetOpen(false)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${closeButtonClass}`}
            aria-label={copy.assistant.close}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div
          ref={scrollContainerRef}
          className={`relative flex-1 space-y-3 overflow-y-auto px-4 py-4 scrollbar-thin scrollbar-track-transparent ${
            isLightTheme ? 'scrollbar-thumb-slate-300' : 'scrollbar-thumb-white/10'
          }`}
        >
          {messages.map((message) => {
            const isAssistant = message.role === 'assistant';
            const parsedMessage = isAssistant ? parseAssistantContent(message.content) : null;
            const visibleActions = parsedMessage?.actions ?? [];

            return (
              <div key={message.id} className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    isAssistant
                      ? message.status === 'error'
                        ? assistantErrorBubbleClass
                        : assistantBubbleClass
                      : 'bg-[#0070f3] text-white shadow-[0_8px_24px_rgba(0,112,243,0.28)]'
                  }`}
                >
                  {isAssistant ? (
                    message.status === 'error' ? (
                      <p className="break-words">{message.content}</p>
                    ) : (
                    <>
                      <div
                        className={`break-words [&_a]:underline [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-0 [&_p+p]:mt-2 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:p-3 [&_pre]:text-[13px] [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 ${
                          isLightTheme
                            ? '[&_a]:text-[#0070f3] [&_code]:bg-slate-950/[0.06] [&_pre]:bg-slate-950/[0.04]'
                            : '[&_a]:text-[#66b3ff] [&_code]:bg-white/8 [&_pre]:bg-black/25'
                        }`}
                      >
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{parsedMessage?.content ?? ''}</ReactMarkdown>
                      </div>
                      {visibleActions.length > 0 && (
                        <div className="mt-3 flex flex-col gap-2">
                          {visibleActions.map((action) => {
                            const Icon = getActionIcon(action);
                            const displayLabel = action.type === 'open_blog' ? copy.assistant.browseBlog
                              : action.type === 'open_blog_post' ? copy.assistant.readArticle.replace('{title}', action.label)
                              : formatActionLabel(action.label);
                            const baseClass = `inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${actionButtonClass}`;

                            const blogHref = assistantBlogHref(action);
                            if (blogHref) return (
                              <a key={`${message.id}-${action.type}-${action.target ?? ''}`} href={blogHref}
                                onClick={event => {
                                  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                                  event.preventDefault();
                                  beginAssistantExploration(action.type === 'open_blog' ? 'blog.visit' : 'blog.article');
                                  if (document.documentElement.dataset.portfolioNative === 'true') {
                                    saveAssistantNavigation({ messages, inputValue, conversationId });
                                    window.location.assign(blogHref);
                                  } else navigate(blogHref);
                                }}
                                className={`${baseClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070f3]`}>
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                <span className="min-w-0 break-words">{displayLabel}</span>
                              </a>
                            );

                            if (action.type === 'download_cv') {
                              return (
                                <a
                                  key={`${message.id}-${action.type}-${action.label}`}
                                  onClick={() => beginAssistantExploration('contact.cv')} href={getCvHref()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={baseClass}
                                >
                                  <Icon className="h-3.5 w-3.5 shrink-0" />
                                  {displayLabel}
                                </a>
                              );
                            }

                            if (action.type === 'open_scheduler') {
                              return (
                                <a
                                  key={`${message.id}-${action.type}-${action.label}`}
                                  onClick={() => beginAssistantExploration('contact.schedule')} href="https://cal.com/oleksandr-vinichenko"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={baseClass}
                                >
                                  <Icon className="h-3.5 w-3.5 shrink-0" />
                                  {displayLabel}
                                </a>
                              );
                            }

                            return (
                              <button
                                key={`${message.id}-${action.type}-${action.target ?? action.parameter ?? action.label}`}
                                type="button"
                                onClick={() => dispatchAssistantAction(action)}
                                className={baseClass}
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                {displayLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                    )
                  ) : (
                    <p className="break-words">{message.content}</p>
                  )}
                  {message.status === 'streaming' && message.content.length === 0 && (
                    <span className={`inline-flex items-center gap-2 ${mutedTextClass}`}>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {copy.assistant.thinking}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className={`border-t p-3 ${headerBorderClass}`}>
          <div className={`flex items-end gap-2 rounded-xl border p-2 transition ${inputWrapperClass}`}>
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
              placeholder={copy.assistant.placeholder}
              className={`max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none ${inputClass}`}
              disabled={isStreaming}
            />
            <button
              type="submit"
              disabled={!canSend}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0070f3] text-white transition hover:bg-[#0060d3] hover:shadow-[0_0_20px_rgba(0,112,243,0.35)] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30 disabled:shadow-none"
              aria-label={copy.assistant.send}
            >
              {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </form>
    </motion.section>
  );

  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-40 sm:bottom-[5.5rem] sm:right-5">
      <AnimatePresence>
        {isOpen ? (
          chatPanel
        ) : showLauncher ? (
          <motion.button
            key="assistant-launcher"
            type="button"
            initial={{ opacity: 0, scale: 0.72, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.72, y: 28 }}
            transition={chatSpring}
            style={{ transformOrigin: '100% 100%' }}
            onClick={() => setWidgetOpen(true)}
            className={`pointer-events-auto ml-auto flex h-11 w-11 items-center justify-center rounded-2xl border backdrop-blur-xl transition hover:-translate-y-0.5 sm:h-12 sm:w-12 ${
              isLightTheme
                ? 'border-slate-200/80 bg-white/90 text-[#0070f3] shadow-[0_18px_54px_rgba(15,23,42,0.12)]'
                : 'border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] text-[#66b3ff] shadow-[0_18px_54px_rgba(0,0,0,0.45)]'
            }`}
            aria-label={copy.assistant.open}
          >
            <MessageCircle className="h-4 w-4" />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
