
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const Box = ({ children, style, className, ...props }: any) => <div className={className} {...props}>{children}</div>;

export const Button = ({ children, variant, size, sx, ...props }: any) => {
  let baseClass = "inline-flex items-center justify-center font-medium transition-colors rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500/50 ";
  if (variant === 'primary') baseClass += "bg-cyan-500 text-white hover:bg-cyan-600 ";
  else if (variant === 'danger') baseClass += "bg-red-500/10 text-red-500 hover:bg-red-500/20 ";
  else baseClass += "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white border border-white/10 ";
  if (size === 'small') baseClass += "px-3 py-1 text-xs ";
  else if (size === 'large') baseClass += "px-6 py-3 text-base ";
  else baseClass += "px-4 py-1.5 text-sm ";
  return <button className={baseClass} {...props}>{children}</button>;
};

export const IconButton = ({ icon: Icon, ...props }: any) => (
  <Button {...props} className="p-1.5 bg-transparent hover:bg-white/10 text-white/60 hover:text-white rounded-md">
    {Icon && <Icon className="w-4 h-4" />}
  </Button>
);

export const Heading = ({ children, as: Component = 'h2', sx, ...props }: any) => <Component className="font-semibold text-white/90" {...props}>{children}</Component>;
export const Text = ({ children, sx, className, ...props }: any) => <span className={`text-white/80 ${className || ''}`} {...props}>{children}</span>;
export const Avatar = ({ src, size = 20, ...props }: any) => <img src={src} width={size} height={size} className="rounded-full shrink-0 bg-white/10" {...props} />;
export const TextInput = ({ value, onChange, placeholder, ...props }: any) => (
  <input type="text" value={value} onChange={onChange} placeholder={placeholder} className="w-full px-3 py-1.5 bg-[#0a0a0f] border border-white/20 rounded-md text-white text-sm placeholder:text-white/30 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors" {...props} />
);

export const ThemeProvider = ({ children }: any) => <>{children}</>;
export const BaseStyles = ({ children }: any) => <>{children}</>;

export const Checkbox = ({ checked, onChange, ...props }: any) => <input type="checkbox" checked={checked} onChange={onChange} className="rounded border-white/20 bg-[#0a0a0f] text-cyan-500" {...props} />;

export const FormControl = ({ children }: any) => <div className="space-y-1">{children}</div>;
FormControl.Label = ({ children }: any) => <label className="block text-sm font-medium text-white/80">{children}</label>;

export const ActionMenu = ({ children }: any) => <div className="relative inline-block text-left">{children}</div>;
ActionMenu.Button = ({ children, ...props }: any) => <Button {...props}>{children}</Button>;
ActionMenu.Overlay = ({ children }: any) => (
  <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-md bg-[#0a0a0f] border border-white/10 shadow-lg z-[100]">
    <div className="py-1">{children}</div>
  </div>
);
export const ActionList = ({ children }: any) => <div className="flex flex-col">{children}</div>;
ActionList.Item = ({ children, onSelect, ...props }: any) => (
  <button onClick={onSelect} className="text-left flex items-center px-4 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white w-full" {...props}>
    {children}
  </button>
);
ActionList.LeadingVisual = ({ children }: any) => <span className="mr-2.5 text-white/50">{children}</span>;

export const StateLabel = ({ status, children, ...props }: any) => {
  const isOpen = status === 'issueOpened' || status === 'open';
  const bg = isOpen ? 'bg-green-500' : 'bg-purple-500';
  return <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-sm font-semibold text-white rounded-full ${bg}`} {...props}>{children}</span>;
}

export const Timeline = ({ children }: any) => <div className="space-y-4 pl-4 border-l-2 border-white/10 ml-4 relative">{children}</div>;
Timeline.Item = ({ children }: any) => <div className="relative -ml-4">{children}</div>;
Timeline.Badge = ({ children }: any) => <div className="absolute top-2 left-[-1.1rem] bg-[#0a0a0f] p-1 border border-white/10 rounded-full text-white/50">{children}</div>;
Timeline.Body = ({ children }: any) => <div className="ml-8 mt-2">{children}</div>;

export const UnderlineNav = ({ children }: any) => <nav className="flex gap-4 border-b border-white/10 mb-4">{children}</nav>;
UnderlineNav.Item = ({ children, selected, ...props }: any) => (
  <button className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${selected ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-white/50 hover:text-white hover:border-white/30'}`} {...props}>{children}</button>
);

export const Flash = ({ children, variant, ...props }: any) => {
  const bg = variant === 'danger' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-white/5 border-white/10 text-white';
  return <div className={`px-4 py-3 rounded-md border text-sm ${bg}`} {...props}>{children}</div>;
};

export const Label = ({ children, ...props }: any) => <span className="px-2 py-0.5 rounded-full border border-white/20 bg-white/5 text-xs text-white/70" {...props}>{children}</span>;
export const Spinner = ({ ...props }: any) => <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" {...props} />;
