import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { Award, Calendar, Download, FileText, Hourglass, Image as ImageIcon, Languages, Layers, Loader2, Mail, MessageCircle, MessageSquare, Moon, Search, Sun, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { streamAssistantResponse } from '../../../api/assistant';
import type { AssistantMessage, AssistantPhase, AssistantUiAction } from '../../../types/assistant';
import { assistantBlogHref, clearAssistantNavigation, parseAssistantContent, readAssistantNavigation, saveAssistantNavigation } from './assistant-actions';
import { useSiteLocale } from '../../../i18n/locale-context';
import type { ResolvedThemeMode } from '../../../lib/theme-preference';
import { AIChatCard } from '@/components/ui/ai-chat-card';

import type { MascotChatState } from '../../mascot/types';
import chatAvatar from '../../mascot/art/vini-celebrate.webp';

const MAX_ATTACHMENT_COUNT = 3;
const MAX_TEXT_ATTACHMENT_BYTES = 100 * 1024;
const MAX_TOTAL_MEDIA_BYTES = 14 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const isImageFileName = (fileName: string) => /\.(?:jpe?g|png|webp)$/i.test(fileName);
const isPdfFileName = (fileName: string) => /\.pdf$/i.test(fileName);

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
    case 'switch_language':
      return Languages;
    case 'set_theme':
      return action.mode === 'light' ? Sun : Moon;
  }
};

const dispatchAssistantAction = (action: AssistantUiAction) => {
  window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: action }));
};

const formatActionLabel = (label: string) => {
  return label.replace(/^[^\p{L}\p{N}]+/u, '');
};

const chatSpring = { type: 'spring' as const, stiffness: 520, damping: 38, mass: 0.75 };

interface ViniJrWidgetProps {
  viewport: { height: number; bottom: number };
  inlineAvatar: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  showLauncher?: boolean;
  themeMode?: ResolvedThemeMode;
  onMascotStateChange?: (state: MascotChatState) => void;
}

export function ViniJrWidget({
  viewport,
  inlineAvatar,
  isOpen: controlledIsOpen,
  onOpenChange,
  showLauncher = true,
  themeMode = 'dark',
  onMascotStateChange,
}: ViniJrWidgetProps) {
  const reduced = useReducedMotion();
  const [completedReplies, setCompletedReplies] = useState(0);
  const { copy, getCvHref, locale } = useSiteLocale();
  const navigate = useNavigate();
  const [restoredNavigation] = useState(readAssistantNavigation);
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>(() => restoredNavigation?.messages ?? [createInitialMessage(copy.assistant.welcome)]);
  const [inputValue, setInputValue] = useState(restoredNavigation?.inputValue ?? '');
  const [phase, setPhase] = useState<AssistantPhase>('idle');
  const [conversationId, setConversationId] = useState<string | undefined>(restoredNavigation?.conversationId);
  const [isStreaming, setIsStreaming] = useState(false);
  useEffect(() => { onMascotStateChange?.({ busy: isStreaming, completed: completedReplies }); }, [isStreaming, completedReplies, onMascotStateChange]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const followLatest = useRef(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const idleTimeoutRef = useRef<number | null>(null);
  const navigationStateRef = useRef({ messages, inputValue, conversationId });
  navigationStateRef.current = { messages, inputValue, conversationId };

  const canSend = inputValue.trim().length > 0 && !isStreaming;
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const isLightTheme = themeMode === 'light';

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('#assistant-panel textarea')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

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
      if (!isControlled) setUncontrolledIsOpen(false);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [isControlled]);

  const mutedTextClass = isLightTheme ? 'text-slate-500' : 'text-gray-400';
  const assistantBubbleClass = isLightTheme
    ? 'pf-theme-0-3 border !bg-[color-mix(in_srgb,var(--portfolio-page-bg)_90%,var(--portfolio-accent-text)_10%)] backdrop-blur-sm'
    : 'pf-theme-0-3 border !bg-[color-mix(in_srgb,var(--portfolio-page-bg)_84%,var(--portfolio-accent-text)_16%)] backdrop-blur-sm';
  const assistantErrorBubbleClass = isLightTheme
    ? 'border-red-300 bg-red-50 text-red-800'
    : 'border border-red-400/25 bg-red-500/12 text-red-50';
  const actionButtonClass = isLightTheme
    ? 'border-[#0070f3]/25 bg-[#0070f3]/8 text-[#003e8a] hover:border-[#0070f3]/40 hover:bg-[#0070f3]/14'
    : 'border-[#0070f3]/25 bg-[#0070f3]/10 text-[#66b3ff] hover:border-[#0070f3]/45 hover:bg-[#0070f3]/16';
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

  useLayoutEffect(() => {
    const log = scrollContainerRef.current;
    if (!isOpen || !log) return;
    // Keep the latest answer visible on rotation or when the composer grows.
    // Someone scrolling through older answers should keep their place.
    followLatest.current = true;
    let width = log.clientWidth;
    let height = log.clientHeight;
    const trackEnd = () => {
      if (width === log.clientWidth && height === log.clientHeight) {
        followLatest.current = log.scrollHeight - height - log.scrollTop <= 4;
      }
    };
    const observer = new ResizeObserver(() => {
      width = log.clientWidth;
      height = log.clientHeight;
      if (followLatest.current) log.scrollTop = log.scrollHeight;
    });
    observer.observe(log);
    log.addEventListener('scroll', trackEnd, { passive: true });
    return () => {
      observer.disconnect();
      log.removeEventListener('scroll', trackEnd);
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    const log = scrollContainerRef.current;
    if (isOpen && log && followLatest.current) log.scrollTop = log.scrollHeight;
  }, [messages, isOpen]);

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

  const handleSubmit = async (submittedMessage: string) => {
    const messageText = submittedMessage.trim();
    if (!messageText || isStreaming) {
      return;
    }

    const submittedAttachments = attachments;

    const userMessage: AssistantMessage = {
      id: createMessageId(),
      role: 'user',
      content: messageText,
      createdAt: Date.now(),
      status: 'complete',
      attachments: submittedAttachments.map((file) => file.name),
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

    followLatest.current = true;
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
        { message: messageText, conversationId, layoutLocale: locale, files: submittedAttachments },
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
      if (receivedDone && responseText.trim() && !didError && !abortController.signal.aborted) {
        setCompletedReplies(count => count + 1);
        setAttachments([]);
        setAttachmentError('');
      }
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

      if (didError) resetToIdleSoon(1500);
      else setPhase('idle');
    }
  };

  const handleFilesSelected = (fileList: FileList | File[] | null) => {
    if (!fileList) return;
    const nextFiles = Array.from(fileList);
    if (fileInputRef.current) fileInputRef.current.value = '';
    const invalid = nextFiles.find((file) => {
      const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      const isText = ['.txt', '.md'].includes(extension) && file.size <= MAX_TEXT_ATTACHMENT_BYTES;
      const isPdf = extension === '.pdf' && file.type === 'application/pdf' && file.size <= MAX_TOTAL_MEDIA_BYTES;
      const isImage = IMAGE_TYPES.has(file.type) && isImageFileName(file.name);
      return file.size <= 0 || (!isText && !isPdf && !isImage);
    });

    if (invalid) {
      setAttachmentError(copy.assistant.attachmentInvalid);
      return;
    }

    const uniqueFiles = [...attachments, ...nextFiles].filter(
      (file, index, files) => files.findIndex((candidate) => candidate.name === file.name && candidate.size === file.size) === index,
    );
    if (uniqueFiles.length > MAX_ATTACHMENT_COUNT) {
      setAttachmentError(copy.assistant.attachmentLimit);
      return;
    }

    const totalMediaBytes = uniqueFiles
      .filter((file) => IMAGE_TYPES.has(file.type) || isPdfFileName(file.name))
      .reduce((total, file) => total + file.size, 0);
    const userImageCount = uniqueFiles.filter((file) => IMAGE_TYPES.has(file.type)).length;
    if (totalMediaBytes > MAX_TOTAL_MEDIA_BYTES || userImageCount > 3) {
      setAttachmentError(copy.assistant.attachmentInvalid);
      return;
    }

    setAttachments(uniqueFiles);
    setAttachmentError('');
  };

  const resetConversation = () => {
    abortControllerRef.current?.abort();
    setMessages([createInitialMessage(copy.assistant.welcome)]);
    setInputValue('');
    setConversationId(undefined);
    setAttachments([]);
    setAttachmentError('');
    setIsStreaming(false);
    setPhase('idle');
    clearAssistantNavigation();
  };

  const chatPanel = (
    <motion.div
      key="assistant-chat"
      initial={reduced ? false : { opacity: 0, scale: 0.72, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 28 }}
      transition={reduced ? { duration: 0 } : chatSpring}
      onAnimationComplete={() => window.dispatchEvent(new Event('lcc:chat-settled'))}
      style={{ transformOrigin: '100% 100%' }}
      className="pointer-events-auto ml-auto w-[min(calc(100vw-2rem),372px)] sm:w-[388px]"
      role="dialog" id="assistant-panel" aria-label="Vini jr."
    >
      <AIChatCard
        mascotAnchor
        headerIcon={inlineAvatar && <img data-chat-avatar src={chatAvatar} alt="" width={38} height={38} />}
        title="Vini jr."
        subtitle={statusLabel}
        subtitleClassName={phase === 'idle'
          ? "before:mr-1.5 before:inline-block before:h-2 before:w-2 before:align-middle before:rounded-full before:bg-emerald-400 before:shadow-[0_0_12px_rgba(52,211,153,0.6)] before:content-['']"
          : undefined}
        value={inputValue}
        onValueChange={setInputValue}
        onSend={(message) => void handleSubmit(message)}
        onReset={resetConversation}
        onAttach={() => fileInputRef.current?.click()}
        onFilesAdded={handleFilesSelected}
        onClose={() => setWidgetOpen(false)}
        sendDisabled={!canSend}
        busy={isStreaming}
        placeholder={copy.assistant.placeholder}
        resetLabel={copy.assistant.reset}
        attachLabel={copy.assistant.attach}
        dropFilesLabel={copy.assistant.dropFiles}
        closeLabel={copy.assistant.close}
        sendLabel={copy.assistant.send}
        contentRef={scrollContainerRef}
        contentClassName={`space-y-3 px-4 py-4 scrollbar-thin scrollbar-track-transparent ${
          isLightTheme ? 'scrollbar-thumb-slate-300' : 'scrollbar-thumb-white/10'
        }`}
        attachments={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf,image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => handleFilesSelected(event.target.files)}
            />
            {attachments.length > 0 ? (
              <div className="flex flex-wrap gap-1.5" aria-label="Attached files">
                {attachments.map((file) => (
                  <span key={`${file.name}-${file.size}`} className="pf-theme-0-10 !text-[var(--portfolio-muted-text)] inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-1 text-[11px]">
                    {IMAGE_TYPES.has(file.type) ? <ImageIcon className="h-3 w-3 shrink-0" /> : <FileText className="h-3 w-3 shrink-0" />}
                    <span className="max-w-36 truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((current) => current.filter((candidate) => candidate !== file))}
                      className="rounded-full p-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      aria-label={copy.assistant.removeAttachment.replace('{name}', file.name)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
            {attachmentError ? <p className="text-xs text-red-600 dark:text-red-400" role="alert">{attachmentError}</p> : null}
          </>
        }
      >
          {messages.map((message) => {
            const isAssistant = message.role === 'assistant';
            const parsedMessage = isAssistant ? parseAssistantContent(message.content) : null;
            const visibleActions = parsedMessage?.actions ?? [];

            return (
              <div key={message.id} className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
                <div
                  data-chat-role={message.role}
                  className={`min-w-0 max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere] ${
                    isAssistant
                      ? message.status === 'error'
                        ? assistantErrorBubbleClass
                        : assistantBubbleClass
                      : 'border border-[#075cca] bg-[#0864db] text-white'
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
                            ? '[&_a]:text-[#004da4] [&_code]:bg-slate-950/[0.06] [&_pre]:bg-slate-950/[0.04]'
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
                                  navigate(blogHref);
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
                                  href={getCvHref()}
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
                                  href="https://cal.com/oleksandr-vinichenko"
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
                    <>
                      <p className="break-words">{message.content}</p>
                      {message.attachments?.length ? (
                        <div className="mt-0.5 flex flex-wrap gap-1" aria-label="Message attachments">
                          {message.attachments.map((fileName) => (
                            <span key={fileName} className="inline-flex max-w-full items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[10px]">
                              {isImageFileName(fileName) ? <ImageIcon className="h-3 w-3 shrink-0" /> : <FileText className="h-3 w-3 shrink-0" />}
                              <span className="truncate">{fileName}</span>
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </>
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
      </AIChatCard>
    </motion.div>
  );

  return (
    <div data-mascot-chat-frame data-short-chat={viewport.height <= 480 ? '' : undefined}
      style={{ '--chat-height': viewport.height + 'px', '--chat-inset': viewport.bottom + 'px' } as React.CSSProperties}
      className="pointer-events-none fixed z-[45]">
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
            className="pf-theme-0-2 pointer-events-auto ml-auto flex h-11 w-11 items-center justify-center rounded-2xl border backdrop-blur-xl text-[var(--portfolio-accent-text)] shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition hover:-translate-y-0.5 sm:h-12 sm:w-12"
            aria-label={copy.assistant.open}
          >
            <MessageCircle className="h-4 w-4" />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
