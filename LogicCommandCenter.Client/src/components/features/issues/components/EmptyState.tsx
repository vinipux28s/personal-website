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
      icon: <Search className="w-12 h-12 text-white/20" />,
      defaultTitle: 'No results matched your search.',
      defaultDescription: 'You could search all of GitHub or try an advanced search.',
    },
    'no-issues': {
      icon: <CircleDot className="w-12 h-12 text-white/20" />,
      defaultTitle: 'Welcome to issues!',
      defaultDescription: 'Issues are used to track todos, bugs, feature requests, and more.',
    },
    error: {
      icon: <Search className="w-12 h-12 text-red-500/50" />,
      defaultTitle: 'Something went wrong',
      defaultDescription: 'We had trouble loading the issues. Try refreshing the page.',
    },
  };

  const config = configs[type];

  return (
    <div className="py-16 px-8 text-center flex flex-col items-center justify-center">
      <div className="mb-4 text-white/20">
        {config.icon}
      </div>
      <h3 className="text-2xl font-semibold text-white/90 mb-2">
        {title || config.defaultTitle}
      </h3>
      <p className="text-base text-white/50 mb-6">
        {description || config.defaultDescription}
      </p>
      {onClear && (
        <button
          onClick={onClear}
          className="px-4 py-1.5 rounded-md text-sm font-medium bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 transition-colors"
        >
          Clear current search query, filters, and sorts
        </button>
      )}
    </div>
  );
}
