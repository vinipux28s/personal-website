/**
 * LabelBadge - GitHub-style issue label pill
 * Color-coordinated badge matching GitHub's label rendering
 */

interface LabelBadgeProps {
  label: string;
  onClick?: (e: React.MouseEvent) => void;
  size?: 'small' | 'medium';
}

const LABEL_COLORS: Record<string, string> = {
  bug: '#d73a4a',
  suggestion: '#a371f7',
  feedback: '#0969da',
  question: '#d4a72c',
  feature: '#238636',
  enhancement: '#a2eeef',
  documentation: '#0075ca',
  duplicate: '#cfd3d7',
  'good first issue': '#7057ff',
  'help wanted': '#008672',
  invalid: '#e4e669',
  wontfix: '#ffffff',
};

export function getLabelHexColor(label: string): string {
  return LABEL_COLORS[label.toLowerCase()] || '#6e7681';
}

export function LabelBadge({ label, onClick, size = 'medium' }: LabelBadgeProps) {
  const color = getLabelHexColor(label);
  const isSmall = size === 'small';

  return (
    <span
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: isSmall ? '0 5px' : '0 7px',
        borderRadius: '2em',
        fontSize: isSmall ? '11px' : '12px',
        fontWeight: 500,
        lineHeight: '18px',
        backgroundColor: `${color}15`,
        color: color,
        border: `1px solid ${color}40`,
        cursor: onClick ? 'pointer' : 'default',
        whiteSpace: 'nowrap',
        transition: 'opacity 0.15s',
      }}
      onMouseEnter={onClick ? (e) => { (e.currentTarget as HTMLElement).style.opacity = '0.85'; } : undefined}
      onMouseLeave={onClick ? (e) => { (e.currentTarget as HTMLElement).style.opacity = '1'; } : undefined}
    >
      {label}
    </span>
  );
}

/**
 * LabelDot - Small colored circle representing a label
 */
export function LabelDot({ label, size = 14 }: { label: string; size?: number }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        backgroundColor: getLabelHexColor(label),
        flexShrink: 0,
      }}
    />
  );
}
