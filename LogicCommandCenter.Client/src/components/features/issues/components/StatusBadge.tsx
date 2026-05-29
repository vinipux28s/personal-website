import { CircleDot, CheckCircle2 } from 'lucide-react';

interface StatusBadgeProps {
  status: 'open' | 'closed';
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const sizeMap = {
  small: { cls: 'px-[7px] py-[0px] text-xs', iconCls: 'w-3 h-3' },
  medium: { cls: 'px-[10px] py-[2px] text-sm', iconCls: 'w-4 h-4' },
  large: { cls: 'px-[12px] py-[4px] text-sm', iconCls: 'w-4 h-4' },
};

export function StatusBadge({ status, size = 'medium', className = '' }: StatusBadgeProps) {
  const isOpen = status === 'open';
  const { cls, iconCls } = sizeMap[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap text-white ${isOpen ? 'bg-green-600' : 'bg-purple-600'} ${cls} ${className}`}
    >
      {isOpen ? (
        <CircleDot className={iconCls} />
      ) : (
        <CheckCircle2 className={iconCls} />
      )}
      {isOpen ? 'Open' : 'Closed'}
    </span>
  );
}

export function StatusIcon({ status, size = 16 }: { status: 'open' | 'closed'; size?: number }) {
  return status === 'open' ? (
    <CircleDot size={size} className="text-green-500" />
  ) : (
    <CheckCircle2 size={size} className="text-purple-500" />
  );
}

export function StatusDot({ status }: { status: 'open' | 'closed' }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full shrink-0 ${status === 'open' ? 'bg-green-500' : 'bg-purple-500'}`}
    />
  );
}
