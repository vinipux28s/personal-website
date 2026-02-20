/**
 * StatusBadge - GitHub-style Open/Closed status indicator
 * Used across IssueListPage and IssueDetailPage
 */
import { IssueOpenedIcon, IssueClosedIcon, SkipIcon } from '@primer/octicons-react';

interface StatusBadgeProps {
  status: 'open' | 'closed';
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const sizeMap = {
  small: { padding: '0 7px', fontSize: '12px', iconSize: 12 },
  medium: { padding: '2px 10px', fontSize: '14px', iconSize: 16 },
  large: { padding: '4px 12px', fontSize: '14px', iconSize: 16 },
};

export function StatusBadge({ status, size = 'medium', className = '' }: StatusBadgeProps) {
  const isOpen = status === 'open';
  const { padding, fontSize, iconSize } = sizeMap[size];

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding,
        borderRadius: '2em',
        fontSize,
        fontWeight: 600,
        lineHeight: '20px',
        backgroundColor: isOpen ? '#238636' : '#a371f7',
        color: 'white',
        whiteSpace: 'nowrap',
      }}
    >
      {isOpen ? (
        <IssueOpenedIcon size={iconSize} />
      ) : (
        <IssueClosedIcon size={iconSize} />
      )}
      {isOpen ? 'Open' : 'Closed'}
    </span>
  );
}

/**
 * StatusIcon - Just the icon without the badge
 */
export function StatusIcon({ status, size = 16 }: { status: 'open' | 'closed'; size?: number }) {
  return status === 'open' ? (
    <IssueOpenedIcon size={size} fill="#3fb950" />
  ) : (
    <IssueClosedIcon size={size} fill="#a371f7" />
  );
}

/**
 * StatusDot - Small colored dot indicator
 */
export function StatusDot({ status }: { status: 'open' | 'closed' }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        backgroundColor: status === 'open' ? '#3fb950' : '#a371f7',
      }}
    />
  );
}
