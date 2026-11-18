'use client';

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type MotionValue,
  type SpringOptions,
} from 'motion/react';
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

const DOCK_HEIGHT = 128;
const DEFAULT_MAGNIFICATION = 80;
const DEFAULT_DISTANCE = 150;
const DEFAULT_PANEL_HEIGHT = 64;
const DEFAULT_ITEM_SIZE = 44;

type DockProps = {
  children: ReactNode;
  className?: string;
  distance?: number;
  panelHeight?: number;
  magnification?: number;
  spring?: SpringOptions;
  ariaLabel?: string;
};

type DockItemProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  children: ReactNode;
};

type DockChildProps = {
  className?: string;
  children: ReactNode;
};

type DockContextType = {
  mouseX: MotionValue<number>;
  spring: SpringOptions;
  magnification: number;
  distance: number;
  reducedMotion: boolean;
};

const DockContext = createContext<DockContextType | undefined>(undefined);
const DockItemContext = createContext<MotionValue<number> | undefined>(undefined);

function useDock() {
  const context = useContext(DockContext);
  if (!context) throw new Error('useDock must be used within a Dock');
  return context;
}

function useDockItem() {
  const width = useContext(DockItemContext);
  if (!width) throw new Error('DockLabel and DockIcon must be used within a DockItem');
  return width;
}

function Dock({
  children,
  className,
  spring = { mass: 0.1, stiffness: 150, damping: 12 },
  magnification = DEFAULT_MAGNIFICATION,
  distance = DEFAULT_DISTANCE,
  panelHeight = DEFAULT_PANEL_HEIGHT,
  ariaLabel = 'Application dock',
}: DockProps) {
  const mouseX = useMotionValue(Infinity);
  const isHovered = useMotionValue(0);
  const reducedMotion = useReducedMotion() ?? false;
  const maxHeight = useMemo(
    () => Math.max(DOCK_HEIGHT, magnification + magnification / 2 + 4),
    [magnification],
  );
  const heightRow = useTransform(isHovered, [0, 1], [panelHeight, maxHeight]);
  const height = useSpring(heightRow, spring);

  return (
    <motion.div
      className="pointer-events-none flex max-w-[calc(100vw-2rem)] items-end"
      style={{ height: reducedMotion ? panelHeight : height }}
    >
      <motion.div
        aria-label={ariaLabel}
        className={cn('pointer-events-auto relative mx-auto flex w-fit items-end', className)}
        onMouseLeave={() => {
          isHovered.set(0);
          mouseX.set(Infinity);
        }}
        onMouseMove={({ clientX }) => {
          if (reducedMotion) return;
          isHovered.set(1);
          mouseX.set(clientX);
        }}
        role="toolbar"
        style={{ height: panelHeight }}
      >
        <DockContext.Provider value={{ mouseX, spring, distance, magnification, reducedMotion }}>
          {children}
        </DockContext.Provider>
      </motion.div>
    </motion.div>
  );
}

function DockItem({ children, className, onBlur, onFocus, style, ...props }: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const { distance, magnification, mouseX, reducedMotion, spring } = useDock();
  const mouseDistance = useTransform(mouseX, (value) => {
    const rect = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return value - rect.x - rect.width / 2;
  });
  const widthTransform = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [DEFAULT_ITEM_SIZE, magnification, DEFAULT_ITEM_SIZE],
  );
  const animatedWidth = useSpring(widthTransform, spring);
  const staticWidth = useMotionValue(DEFAULT_ITEM_SIZE);
  const width = reducedMotion ? staticWidth : animatedWidth;

  return (
    <DockItemContext.Provider value={width}>
      <motion.button
        {...props}
        className={cn('group relative inline-flex shrink-0 items-center justify-center', className)}
        data-dock-item
        onBlur={(event) => {
          mouseX.set(Infinity);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          if (!reducedMotion) mouseX.set(rect.x + rect.width / 2);
          onFocus?.(event);
        }}
        ref={ref}
        style={{ ...style, width }}
        type={props.type ?? 'button'}
      >
        {children}
      </motion.button>
    </DockItemContext.Provider>
  );
}

function DockLabel({ children, className }: DockChildProps) {
  useDockItem();
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute -top-8 left-1/2 z-10 w-fit -translate-x-1/2 translate-y-1 whitespace-pre rounded-md border border-border bg-background px-2 py-0.5 text-xs text-foreground opacity-0 shadow-sm transition-[opacity,transform] duration-150 group-hover:-translate-y-1 group-hover:opacity-100 group-focus-visible:-translate-y-1 group-focus-visible:opacity-100',
        className,
      )}
      data-dock-label
      role="tooltip"
    >
      {children}
    </span>
  );
}

function DockIcon({ children, className }: DockChildProps) {
  const width = useDockItem();
  const iconWidth = useTransform(width, (value) => value / 2);
  return <motion.span className={cn('flex h-5 min-w-5 items-center justify-center', className)} style={{ width: iconWidth }}>{children}</motion.span>;
}

export { Dock, DockIcon, DockItem, DockLabel };
