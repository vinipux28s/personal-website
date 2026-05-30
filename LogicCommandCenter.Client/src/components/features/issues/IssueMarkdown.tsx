import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface IssueMarkdownProps {
  content: string;
  className?: string;
  emptyState?: React.ReactNode;
}

export function IssueMarkdown({ content, className = '', emptyState }: IssueMarkdownProps) {
  if (!content) {
    return emptyState ? <>{emptyState}</> : null;
  }

  return (
    <div className={`markdown-body ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ children }) => (
            <div className="markdown-table-wrap">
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
