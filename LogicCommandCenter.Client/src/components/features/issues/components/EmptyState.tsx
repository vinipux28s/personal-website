/**
 * EmptyState - GitHub-style empty state for no search results
 * Matches the "No results matched your search" screen
 */
import { SearchIcon, IssueOpenedIcon } from '@primer/octicons-react';

interface EmptyStateProps {
  type?: 'no-results' | 'no-issues' | 'error';
  title?: string;
  description?: string;
  onClear?: () => void;
}

export function EmptyState({ type = 'no-results', title, description, onClear }: EmptyStateProps) {
  const configs = {
    'no-results': {
      icon: <SearchIcon size={48} fill="#484f58" />,
      defaultTitle: 'No results matched your search.',
      defaultDescription: 'You could search all of GitHub or try an advanced search.',
    },
    'no-issues': {
      icon: <IssueOpenedIcon size={48} fill="#484f58" />,
      defaultTitle: 'Welcome to issues!',
      defaultDescription: 'Issues are used to track todos, bugs, feature requests, and more.',
    },
    error: {
      icon: <SearchIcon size={48} fill="#484f58" />,
      defaultTitle: 'Something went wrong',
      defaultDescription: 'We had trouble loading the issues. Try refreshing the page.',
    },
  };

  const config = configs[type];

  return (
    <div style={{ padding: '64px 32px', textAlign: 'center' }}>
      <div style={{ marginBottom: '16px' }}>
        {config.icon}
      </div>
      <h3 style={{
        fontSize: '24px', fontWeight: 600,
        color: 'var(--fgColor-default)',
        marginTop: '16px', marginBottom: '8px',
      }}>
        {title || config.defaultTitle}
      </h3>
      <p style={{
        color: 'var(--fgColor-muted)',
        fontSize: '16px',
        marginBottom: '24px',
      }}>
        {description || config.defaultDescription}
      </p>
      {onClear && (
        <button
          onClick={onClear}
          style={{
            padding: '5px 16px', borderRadius: '6px', fontSize: '14px',
            fontWeight: 500, cursor: 'pointer',
            backgroundColor: 'var(--bgColor-canvas-subtle)',
            border: '1px solid var(--borderColor-default)',
            color: 'var(--fgColor-default)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bgColor-neutral-muted)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)'; }}
        >
          Clear current search query, filters, and sorts
        </button>
      )}
    </div>
  );
}
