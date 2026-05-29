import { memo } from 'react';

interface LabelBadgeProps {
  label: string;
  onClick?: (e: React.MouseEvent) => void;
  size?: 'small' | 'medium';
}

const LABEL_COLORS: Record<string, string> = {
  bug: '#ef4444', // red-500
  suggestion: '#a855f7', // purple-500
  feedback: '#3b82f6', // blue-500
  question: '#eab308', // yellow-500
  feature: '#22c55e', // green-500
  enhancement: '#06b6d4', // cyan-500
  documentation: '#0ea5e9', // cyan-500
  duplicate: '#64748b', // slate-500
  'good first issue': '#6366f1', // indigo-500
  'help wanted': '#14b8a6', // teal-500
  invalid: '#eab308', // yellow-500
  wontfix: '#ffffff',
};

export function getLabelHexColor(label: string): string {
  return LABEL_COLORS[label.toLowerCase()] || '#64748b';
}

// Ensure contrasting text via RGBA
export const LabelBadge = memo(function LabelBadge({ label, onClick, size = 'medium' }: LabelBadgeProps) {
  const color = getLabelHexColor(label);
  const isSmall = size === 'small';

  return (
    <span
      onClick={onClick}
      style={{
        backgroundColor: `${color}20`, // 20% opacity
        color: color,
        borderColor: `${color}40`,
      }}
      className={`inline-flex items-center font-medium whitespace-nowrap rounded-full border transition-opacity ${isSmall ? 'px-1.5 text-[11px] leading-[18px]' : 'px-2 text-xs leading-[18px]'} ${onClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
    >
      {label}
    </span>
  );
});

export function LabelDot({ label, size = 14 }: { label: string; size?: number }) {
  return (
    <span
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: getLabelHexColor(label),
      }}
      className="inline-block rounded-full shrink-0"
    />
  );
}
