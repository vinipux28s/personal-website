import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const LANG_COLORS: Record<string, string> = {
  keyword: '#c792ea',
  string: '#c3e88d',
  comment: '#697098',
  number: '#f78c6c',
  type: '#82aaff',
};

/** Minimal highlighter — no highlight.js dependency. */
function highlightCode(code: string, language?: string): string {
  const escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (!language || language === 'text' || language === 'plain') {
    return escaped;
  }

  return escaped
    .replace(/(\/\/.*$|\/\*[\s\S]*?\*\/|#.*$)/gm, `<span style="color:${LANG_COLORS.comment}">$1</span>`)
    .replace(/(&quot;.*?&quot;|'.*?'|`.*?`)/g, `<span style="color:${LANG_COLORS.string}">$1</span>`)
    .replace(/\b(const|let|var|function|return|async|await|class|interface|type|import|export|from|if|else|for|while|new|public|private|static|void|string|int|bool|true|false|null|undefined)\b/g,
      `<span style="color:${LANG_COLORS.keyword}">$1</span>`)
    .replace(/\b(\d+\.?\d*)\b/g, `<span style="color:${LANG_COLORS.number}">$1</span>`);
}

export function BlogMarkdown({ content, className = '' }: { content: string; className?: string }) {
  if (!content) return null;

  return (
    <div className={`blog-markdown prose prose-invert max-w-none ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className: codeClass, children, ...props }) {
            const match = /language-(\w+)/.exec(codeClass || '');
            const isBlock = Boolean(match) || String(children).includes('\n');
            const text = String(children).replace(/\n$/, '');

            if (!isBlock) {
              return (
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-[0.9em]" {...props}>
                  {children}
                </code>
              );
            }

            const lang = match?.[1];
            return (
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#0d1117] p-4 text-sm leading-relaxed">
                {lang && (
                  <div className="mb-2 text-[10px] uppercase tracking-wider text-gray-500">{lang}</div>
                )}
                <code
                  className="font-mono text-[13px] text-gray-100"
                  dangerouslySetInnerHTML={{ __html: highlightCode(text, lang) }}
                />
              </pre>
            );
          },
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#0070f3] hover:underline">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
