import { Search, CircleDot } from 'lucide-react';

interface EmptyStateProps {
  type?: 'no-results' | 'no-issues' | 'error';
  title?: string;
  description?: string;
  onClear?: () => void;
}

export function EmptyState({ type = 'no-results', title, description, onClear }: EmptyStateProps) {
  const configs = {
    'no-results': {
      icon: <Search className="h-12 w-12 text-white/20" />,
      defaultTitle: 'No results matched your search.',
      defaultDescription: 'Try widening the filters or clear the current query to surface more feedback.',
    },
    'no-issues': {
      icon: <CircleDot className="h-12 w-12 text-white/20" />,
      defaultTitle: 'The feedback queue is quiet.',
      defaultDescription: 'New bug reports, ideas, and discussion threads will appear here.',
    },
    error: {
      icon: <Search className="h-12 w-12 text-red-500/50" />,
      defaultTitle: 'Something went wrong',
      defaultDescription: 'We had trouble loading the issues. Try refreshing the page.',
    },
  };

  const config = configs[type];

  return (
    <div className="feedback-panel mx-auto flex max-w-2xl flex-col items-center justify-center rounded-[28px] px-8 py-16 text-center">
      <div className="mb-4 text-white/20">{config.icon}</div>
      <h3 className="mb-2 text-2xl font-semibold text-white/90">{title || config.defaultTitle}</h3>
      <p className="mb-6 text-base text-white/50">{description || config.defaultDescription}</p>
      {onClear && (
        <button
          onClick={onClear}
          className="feedback-button-secondary rounded-full px-4 py-2 text-sm font-medium transition-colors"
        >
          Clear current search query, filters, and sorts
        </button>
      )}
    </div>
  );
}
