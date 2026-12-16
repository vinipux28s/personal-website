import { mobilePageSpeedUrl } from '../../../site';
import { useBlogCopy } from '../../../i18n/blog-copy';
import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';
import { useBlogTheme } from './BlogShell';
import './blog-markdown.css';

/** Extracts the raw text of a React node tree (for the copy button). */
function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

function CodeBlock({ language, children }: { language?: string; children: ReactNode }) {
  const { t } = useBlogCopy();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(nodeText(children));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable (http, permissions) — button simply does nothing */
    }
  };

  return (
    <div className="blog-code-block not-prose group/code my-5 min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0d1117]">
      <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.03] px-4 py-1.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">
          {language ?? 'code'}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={t("Copy code")}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? t("Copied") : t("Copy")}
        </button>
      </div>
      <pre tabIndex={0} className="overflow-x-auto p-4 text-[13px] leading-relaxed">{children}</pre>
    </div>
  );
}

export function BlogMarkdown({ content, className = '' }: { content: string; className?: string }) {
  const theme = useBlogTheme();
  if (!content) return null;

  const proseTheme = theme.isLight ? 'prose-slate' : 'prose-invert';

  return (
    <div className={`blog-markdown prose ${proseTheme} max-w-none prose-headings:scroll-mt-20 ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre({ children }) {
            const codeEl = Array.isArray(children) ? children[0] : children;
            const codeClass =
              codeEl && typeof codeEl === 'object' && 'props' in codeEl
                ? String((codeEl as { props: { className?: string } }).props.className ?? '')
                : '';
            const language = /language-([^\s]+)/.exec(codeClass)?.[1];
            return <CodeBlock language={language}>{children}</CodeBlock>;
          },
          code({ className: codeClass, children }) {
            return (
              <code className={codeClass}>
                {children}
              </code>
            );
          },
          a: ({ href, children }) => {
            // The domain migration predates some published articles. Keep original
            // markdown and scores intact, and offer a fresh test on the current host.
            const legacyTest = href?.startsWith('https://pagespeed.web.dev/analysis/https-oleksandr-vinichenko-xyz-');
            const url = legacyTest ? mobilePageSpeedUrl : href;
            const external = url && /^(?:https?:)?\/\//i.test(url)
              && !/^https:\/\/(?:www\.)?oleksandr-vinichenko\.com(?:\/|$)/i.test(url);
            return <a
              href={url}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="font-medium text-[#0070f3] no-underline transition-colors hover:text-[#66b3ff] hover:underline"
            >
              {legacyTest ? 'Run a new mobile test on the current .com site' : children}
            </a>;
          },
          blockquote: ({ children }) => (
            <blockquote
              className={`border-l-2 border-[#0070f3]/60 pl-4 not-italic ${
                theme.isLight ? 'text-slate-600' : 'text-gray-400'
              }`}
            >
              {children}
            </blockquote>
          ),
          img: ({ src, alt }) => (
            <img
              src={typeof src === 'string' ? src : undefined}
              alt={alt ?? ''}
              loading="lazy"
              className="rounded-xl border border-white/10"
            />
          ),
          table: ({ children }) => (
            <div className="blog-markdown-table overflow-x-auto" tabIndex={0}>
              <table>{children}</table>
            </div>
          ),
          hr: () => <hr className={theme.isLight ? 'border-slate-200' : 'border-white/10'} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
