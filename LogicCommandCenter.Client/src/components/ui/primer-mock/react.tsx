import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const Box = ({ children, style, className, leadingVisual, trailingAction, block, sx, ...props }: any) => <div className={className} {...props}>{children}</div>;

export const Button = ({ children, variant, size, sx, leadingVisual, trailingAction, block, className = '', ...props }: any) => {
  let baseClass = "inline-flex items-center justify-center font-medium transition-colors rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500/50 ";
  if (variant === 'primary') baseClass += "bg-cyan-500 text-white hover:bg-cyan-600 ";
  else if (variant === 'danger') baseClass += "bg-red-500/10 text-red-500 hover:bg-red-500/20 ";
  else baseClass += "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white border border-white/10 ";
  if (size === 'small') baseClass += "px-3 py-1 text-xs ";
  else if (size === 'large') baseClass += "px-6 py-3 text-base ";
  else baseClass += "px-4 py-1.5 text-sm ";
  
  if (block) baseClass += "w-full ";
  
  return (
    <button className={`${baseClass} ${className}`.trim()} {...props}>
      {leadingVisual && <span className="mr-2">{leadingVisual}</span>}
      {children}
      {trailingAction && <span className="ml-2">{trailingAction}</span>}
    </button>
  );
};

export const IconButton = ({ icon: Icon, sx, leadingVisual, trailingAction, block, className = '', ...props }: any) => (
  <button {...props} className={`p-1.5 inline-flex items-center justify-center bg-transparent hover:bg-white/10 text-white/60 hover:text-white rounded-md transition-colors ${className}`.trim()}>
    {Icon && <Icon className="w-4 h-4" />}
  </button>
);

export const Heading = ({ children, as: Component = 'h2', sx, ...props }: any) => <Component className="font-semibold text-white/90" {...props}>{children}</Component>;
export const Text = ({ children, sx, className, ...props }: any) => <span className={`text-white/80 ${className || ''}`} {...props}>{children}</span>;
export const Avatar = ({ src, size = 20, sx, className = '', ...props }: any) => <img src={src} width={size} height={size} className={`rounded-full shrink-0 bg-white/10 object-cover ${className}`.trim()} {...props} />;
export const TextInput = ({ value, onChange, placeholder, sx, leadingVisual, trailingAction, block, className = '', ...props }: any) => (
  <input type="text" value={value} onChange={onChange} placeholder={placeholder} className={`w-full px-3 py-1.5 bg-[#0a0a0f] border border-white/20 rounded-md text-white text-sm placeholder:text-white/30 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors ${className}`.trim()} {...props} />
);
TextInput.Action = ({ children, icon: Icon, ...props }: any) => (
  <button
    type="button"
    className="inline-flex items-center justify-center rounded-md p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
    {...props}
  >
    {Icon ? <Icon className="h-4 w-4" /> : children}
  </button>
);

export const ThemeProvider = ({ children }: any) => <>{children}</>;
export const BaseStyles = ({ children }: any) => <>{children}</>;

export const Checkbox = ({ checked, onChange, sx, ...props }: any) => <input type="checkbox" checked={checked} onChange={onChange} className="rounded border-white/20 bg-[#0a0a0f] text-cyan-500" {...props} />;

export const FormControl = ({ children }: any) => <div className="space-y-1">{children}</div>;
FormControl.Label = ({ children, sx, ...props }: any) => <label className="block text-sm font-medium text-white/80" {...props}>{children}</label>;

const ActionMenuContext = createContext<any>(null);
export const ActionMenu = ({ children }: any) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  return (
    <ActionMenuContext.Provider value={{ open, setOpen }}>
      <div ref={ref} className="relative inline-block text-left">{children}</div>
    </ActionMenuContext.Provider>
  );
};
ActionMenu.Button = ({ children, leadingVisual, trailingAction, block, onClick, ...props }: any) => {
  const ctx = useContext(ActionMenuContext);
  return (
    <Button
      {...props}
      onClick={(event: any) => {
        onClick?.(event);
        ctx?.setOpen((prev: boolean) => !prev);
      }}
    >
      {children}
    </Button>
  );
};
ActionMenu.Anchor = ({ children, ...props }: any) => {
  const ctx = useContext(ActionMenuContext);
  if (React.isValidElement(children)) {
    const childProps: any = (children as any).props || {};
    return React.cloneElement(children, {
      ...props,
      onClick: (event: any) => {
        childProps.onClick?.(event);
        ctx?.setOpen((prev: boolean) => !prev);
      },
    });
  }
  return <div {...props}>{children}</div>;
};
ActionMenu.Overlay = ({ children, sx, width = 'auto', className = '', ...props }: any) => {
  const ctx = useContext(ActionMenuContext);
  const widthClass = width === 'small' ? 'w-52' : width === 'medium' ? 'w-72' : width === 'auto' ? 'w-auto min-w-56' : 'w-56';
  return (
    <AnimatePresence>
      {ctx?.open ? (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className={`absolute right-0 mt-2 ${widthClass} origin-top-right overflow-hidden rounded-2xl border border-cyan-400/20 bg-[linear-gradient(180deg,rgba(18,24,39,0.98),rgba(8,11,19,0.98))] shadow-[0_24px_80px_rgba(0,0,0,0.45),0_0_0_1px_rgba(103,232,249,0.08)] backdrop-blur-xl z-[100] ${className}`.trim()}
          {...props}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.14),transparent_40%)] pointer-events-none" />
          <div className="relative py-1">{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
export const ActionList = ({ children }: any) => <div className="flex flex-col">{children}</div>;
ActionList.Item = ({ children, onSelect, selected, disabled, variant, className = '', sx, ...props }: any) => {
  const ctx = useContext(ActionMenuContext);
  return (
    <button
      type="button"
      onClick={disabled ? undefined : (event) => {
        onSelect?.(event);
        ctx?.setOpen(false);
      }}
      disabled={disabled}
      className={`text-left flex items-center gap-3 px-4 py-2.5 text-sm w-full transition-colors ${
        disabled
          ? 'cursor-not-allowed text-white/30'
          : variant === 'danger'
            ? 'text-red-400 hover:bg-red-500/10'
            : selected
              ? 'bg-cyan-400/10 text-white'
              : 'text-white/70 hover:bg-white/10 hover:text-white'
      } ${className}`}
      {...props}
    >
      <span className={`flex h-4 w-4 shrink-0 items-center justify-center text-[11px] ${selected ? 'text-cyan-300' : 'text-transparent'}`}>
        ✓
      </span>
      {children}
    </button>
  );
};
ActionList.Group = ({ children, title }: any) => (
  <div className="flex flex-col">
    {title ? <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white/40">{title}</div> : null}
    {children}
  </div>
);
ActionList.LeadingVisual = ({ children }: any) => <span className="mr-1.5 flex shrink-0 items-center text-white/50">{children}</span>;
ActionList.TrailingVisual = ({ children }: any) => <span className="ml-auto text-white/50">{children}</span>;
ActionList.Description = ({ children }: any) => <span className="block text-xs text-white/45">{children}</span>;
ActionList.Divider = () => <div className="my-1 border-t border-white/10" />;

export const StateLabel = ({ status, children, sx, ...props }: any) => {
  const isOpen = status === 'issueOpened' || status === 'open';
  const bg = isOpen ? 'bg-green-500' : 'bg-purple-500';
  return <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-sm font-semibold text-white rounded-full ${bg}`} {...props}>{children}</span>;
}

export const Timeline = ({ children }: any) => <div className="space-y-4 pl-4 border-l-2 border-white/10 ml-4 relative">{children}</div>;
Timeline.Item = ({ children, sx, ...props }: any) => <div className="relative -ml-4" {...props}>{children}</div>;
Timeline.Badge = ({ children, sx, ...props }: any) => <div className="absolute top-2 left-[-1.1rem] bg-[#0a0a0f] p-1 border border-white/10 rounded-full text-white/50" {...props}>{children}</div>;
Timeline.Body = ({ children, sx, ...props }: any) => <div className="ml-8 mt-2" {...props}>{children}</div>;

export const UnderlineNav = ({ children }: any) => <nav className="flex gap-4 border-b border-white/10 mb-4">{children}</nav>;
UnderlineNav.Item = ({ children, selected, sx, leadingVisual, trailingAction, block, ...props }: any) => (
  <button className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${selected ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-white/50 hover:text-white hover:border-white/30'}`} {...props}>{children}</button>
);

export const Flash = ({ children, variant, sx, ...props }: any) => {
  const bg = variant === 'danger' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-white/5 border-white/10 text-white';
  return <div className={`px-4 py-3 rounded-md border text-sm ${bg}`} {...props}>{children}</div>;
};

export const Label = ({ children, sx, ...props }: any) => <span className="px-2 py-0.5 rounded-full border border-white/20 bg-white/5 text-xs text-white/70" {...props}>{children}</span>;
export const Spinner = ({ sx, ...props }: any) => <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" {...props} />;
