"use client";

import * as React from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowUp, Loader2, MessageCircleDashed, Plus, RefreshCw, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useTypewriter } from '@/components/ui/ai-chat-card-utils/use-typewriter';

export interface AIChatCardProps {
  mascotAnchor?: boolean;
  title?: string;
  headerIcon?: React.ReactNode;
  subtitle?: string;
  subtitleClassName?: string;
  greeting?: string;
  prompt?: string;
  prompts?: string[];
  autoType?: boolean;
  placeholder?: string;
  icon?: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  onSend?: (message: string) => void;
  onReset?: () => void;
  onAttach?: () => void;
  onFilesAdded?: (files: File[]) => void;
  onClose?: () => void;
  sendDisabled?: boolean;
  busy?: boolean;
  resetLabel?: string;
  attachLabel?: string;
  closeLabel?: string;
  sendLabel?: string;
  dropFilesLabel?: string;
  attachments?: React.ReactNode;
  children?: React.ReactNode;
  contentRef?: React.Ref<HTMLDivElement>;
  contentClassName?: string;
  className?: string;
}

const DEFAULT_PROMPTS = [
  "Ask about Oleksandr's recent projects",
  'What technologies does Oleksandr work with?',
  'Show me his work experience',
  'How can I get in touch?',
];

export function AIChatCard({
  mascotAnchor = false,
  title = 'New Chat',
  headerIcon,
  subtitle = 'How can I help you today?',
  subtitleClassName,
  greeting = 'Hi, I am Vini jr.!',
  prompt = 'Ask about Oleksandr’s work, projects, or technical background.',
  prompts = DEFAULT_PROMPTS,
  autoType = true,
  placeholder = 'Ask anything…',
  icon,
  value,
  onValueChange,
  onSend,
  onReset,
  onAttach,
  onFilesAdded,
  onClose,
  sendDisabled = false,
  busy = false,
  resetLabel = 'Reset conversation',
  attachLabel = 'Add text file',
  closeLabel = 'Close chat',
  sendLabel = 'Send message',
  dropFilesLabel = 'Drop files to attach',
  attachments,
  children,
  contentRef,
  contentClassName,
  className,
}: AIChatCardProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const inView = useInView(rootRef, { margin: '-10% 0px' });
  const reduceMotion = useReducedMotion();
  const controlled = value !== undefined;
  const [draft, setDraft] = React.useState('');
  const [userActive, setUserActive] = React.useState(false);
  const [spins, setSpins] = React.useState(0);
  const [isDraggingFiles, setIsDraggingFiles] = React.useState(false);
  const { text: typedMessage, phase } = useTypewriter(prompts, {
    enabled: autoType && inView && !userActive && !reduceMotion && !controlled,
  });

  const message = controlled ? value : userActive || !autoType ? draft : typedMessage;
  const fitDraft = React.useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }, []);
  React.useLayoutEffect(fitDraft, [fitDraft, message]);
  React.useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    let width = textarea.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === textarea.clientWidth) return;
      width = textarea.clientWidth;
      fitDraft();
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [controlled, userActive, autoType, fitDraft]);

  const updateMessage = (nextValue: string) => {
    if (controlled) onValueChange?.(nextValue);
    else setDraft(nextValue);
  };

  const takeOver = () => {
    if (controlled || userActive || !autoType) return;
    setDraft(typedMessage);
    setUserActive(true);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sendDisabled && !busy && message.trim()) onSend?.(message.trim());
  };

  return (
    <div
      ref={rootRef}
      data-mascot-chat={mascotAnchor ? '' : undefined}
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-[24px] border border-[color-mix(in_srgb,var(--portfolio-muted-text)_20%,transparent)] text-foreground',
        'pf-theme-0-2 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.6)]',
        '!bg-[color-mix(in_srgb,var(--portfolio-page-bg)_90%,transparent)]',
        className,
      )}
    >
      <div data-chat-header className="flex items-start justify-between gap-4 border-b border-[color-mix(in_srgb,var(--portfolio-muted-text)_20%,transparent)] px-5 pb-4 pt-5">
        <div className="flex min-w-0 items-center gap-2">
          {headerIcon}
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-medium leading-6 text-foreground">{title}</h2>
            <p className={cn('mt-0.5 truncate text-sm leading-5 text-muted-foreground', subtitleClassName)}>{subtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onReset ? (
            <motion.button
              type="button"
              onClick={() => {
                setSpins((count) => count + 1);
                setUserActive(false);
                setDraft('');
                onReset();
              }}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              aria-label={resetLabel}
              title={resetLabel}
              className="pf-theme-0-10 !text-[var(--portfolio-muted-text)] flex h-[30px] w-[30px] items-center justify-center rounded-full border transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <motion.span
                animate={reduceMotion ? undefined : { rotate: spins * 360 }}
                transition={{ type: 'spring', bounce: 0.2, duration: 0.7 }}
                className="flex"
              >
                <RefreshCw className="h-4 w-4" />
              </motion.span>
            </motion.button>
          ) : null}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              title={closeLabel}
              className="pf-theme-0-10 !text-[var(--portfolio-muted-text)] flex h-[30px] w-[30px] items-center justify-center rounded-full border transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {children ? (
        <div ref={contentRef} role="log" aria-label={title} aria-busy={busy} tabIndex={0}
          className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', contentClassName)}>
          {children}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-neutral-100 dark:bg-neutral-900">
            {icon ?? <MessageCircleDashed className="h-5 w-5 text-foreground" />}
          </div>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="mt-4 text-[18px] font-medium leading-7 tracking-[-0.45px] text-foreground"
          >
            {greeting}
          </motion.p>
          <p className="mt-1.5 max-w-[230px] text-sm leading-6 text-muted-foreground">{prompt}</p>
        </div>
      )}

      <form
        onSubmit={submit}
        onDragOver={(event) => {
          if (!Array.from(event.dataTransfer.types).includes('Files')) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          setIsDraggingFiles(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingFiles(false);
        }}
        onDrop={(event) => {
          const files = Array.from(event.dataTransfer.files);
          if (!files.length) return;
          event.preventDefault();
          setIsDraggingFiles(false);
          onFilesAdded?.(files);
        }}
        className="border-t border-[color-mix(in_srgb,var(--portfolio-muted-text)_20%,transparent)] px-5 pb-5 pt-2"
      >
        <div className={cn(
          'pf-theme-0-3 relative rounded-[18px] border border-[color-mix(in_srgb,var(--portfolio-muted-text)_20%,transparent)] !bg-[color-mix(in_srgb,var(--portfolio-page-bg)_84%,var(--portfolio-accent-text)_16%)] p-3 transition-colors backdrop-blur-sm focus-within:ring-1 focus-within:ring-[var(--portfolio-accent-text)]',
          isDraggingFiles && 'ring-2 ring-[var(--portfolio-accent-text)]',
        )}>
          {controlled || userActive || !autoType ? (
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(event) => updateMessage(event.target.value)}
              onPaste={(event) => {
                const clipboardItems = Array.from(event.clipboardData.items);
                const clipboardFiles = clipboardItems
                  .filter((item) => item.kind === 'file')
                  .map((item) => item.getAsFile())
                  .filter((file): file is File => file !== null)
                  .map((file) => {
                    const extension = file.type === 'image/png' ? 'png'
                      : file.type === 'image/jpeg' ? 'jpg'
                        : file.type === 'image/webp' ? 'webp' : null;
                    if (!extension || new RegExp(`\\.${extension}$`, 'i').test(file.name)) return file;
                    return new File([file], `pasted-image.${extension}`, { type: file.type, lastModified: file.lastModified });
                  });
                const files = clipboardFiles.length ? clipboardFiles : Array.from(event.clipboardData.files);
                if (files.length) {
                  event.preventDefault();
                  onFilesAdded?.(files);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={placeholder}
              rows={1}
              maxLength={700}
              disabled={busy}
              aria-label={placeholder}
              className="min-h-5 max-h-28 w-full resize-none overflow-y-auto bg-transparent text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
            />
          ) : (
            <button type="button" onClick={takeOver} className="min-h-10 w-full cursor-text text-left text-sm leading-5 text-foreground">
              {message}
              <motion.span
                aria-hidden
                className="ml-px inline-block h-3.5 w-px bg-foreground align-middle"
                animate={reduceMotion ? undefined : { opacity: [1, 1, 0, 0] }}
                transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
              />
              {!message ? <span className="text-muted-foreground">{placeholder}</span> : null}
            </button>
          )}
          {attachments}
          <div data-chat-tools className="mt-1 flex items-center justify-between">
            <motion.button
              type="button"
              onClick={onAttach}
              disabled={!onAttach || busy}
              whileTap={reduceMotion ? undefined : { scale: 0.88 }}
              aria-label={attachLabel}
              title={attachLabel}
              className="pf-theme-0-10 !text-[var(--portfolio-muted-text)] flex h-[30px] w-[30px] items-center justify-center rounded-full border transition-colors hover:bg-[color-mix(in_srgb,var(--portfolio-accent-text)_10%,transparent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </motion.button>
            <motion.button
              type="submit"
              disabled={sendDisabled || busy || !message.trim()}
              whileTap={reduceMotion ? undefined : { scale: 0.88 }}
              animate={!reduceMotion && phase === 'holding' && !userActive ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              aria-label={sendLabel}
              title={sendLabel}
              className="group flex size-9 items-center justify-center rounded-full bg-[#0864db] text-white enabled:hover:bg-[#0053bc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-px" />}
            </motion.button>
          </div>
          {isDraggingFiles ? (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[18px] border-2 border-dashed border-[var(--portfolio-accent-text)] bg-[color-mix(in_srgb,var(--portfolio-page-bg)_90%,transparent)] px-4 text-center text-sm font-medium text-foreground backdrop-blur-md" aria-live="polite">
              {dropFilesLabel}
            </div>
          ) : null}
        </div>
      </form>
    </div>
  );
}

export default AIChatCard;
