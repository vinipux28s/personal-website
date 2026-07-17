import { motion } from 'motion/react';
import { useCallback, useRef } from 'react';

export const tocSections = [
  { id: 'about', label: 'About' },
  { id: 'background', label: 'Background' },
  { id: 'projects', label: 'Projects' },
  { id: 'achievements', label: 'Vault' },
  { id: 'contact', label: 'Contact' },
] as const;

export type TocSectionId = (typeof tocSections)[number]['id'];

type SectionTocProps = {
  activeSection: TocSectionId;
  onSectionSelect: (sectionId: TocSectionId) => void;
  isLightTheme: boolean;
  labels: {
    about: string;
    background: string;
    projects: string;
    achievements: string;
    contact: string;
    descriptions: {
      about: string;
      background: string;
      projects: string;
      achievements: string;
      contact: string;
    };
  };
  ariaLabel: string;
};

export function SectionToc({
  activeSection,
  onSectionSelect,
  isLightTheme,
  labels,
  ariaLabel,
}: SectionTocProps) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = tocSections.findIndex((section) => section.id === activeSection);

  const headingTextClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-500' : 'text-white/45';
  const hoverSurfaceClass = isLightTheme
    ? 'hover:bg-white/80 hover:shadow-[0_12px_32px_rgba(15,23,42,0.08)] hover:border-slate-200/80 focus-visible:bg-white/80 focus-visible:shadow-[0_12px_32px_rgba(15,23,42,0.08)] focus-visible:border-slate-200/80'
    : 'hover:bg-white/[0.06] hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)] hover:border-white/10 focus-visible:bg-white/[0.06] focus-visible:shadow-[0_12px_32px_rgba(0,0,0,0.35)] focus-visible:border-white/10';
  const focusRingClass = isLightTheme
    ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66b3ff]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7fafc]'
    : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66b3ff]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0f]';

  const navigateToIndex = useCallback(
    (index: number) => {
      const section = tocSections[index];
      if (!section) {
        return;
      }

      onSectionSelect(section.id);
      buttonRefs.current[index]?.focus();
    },
    [onSectionSelect],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      const currentIndex = tocSections.findIndex((section) => section.id === activeSection);
      if (currentIndex === -1) {
        return;
      }

      let nextIndex: number | null = null;

      switch (event.key) {
        case 'ArrowDown':
          nextIndex = Math.min(currentIndex + 1, tocSections.length - 1);
          break;
        case 'ArrowUp':
          nextIndex = Math.max(currentIndex - 1, 0);
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = tocSections.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      if (nextIndex !== currentIndex) {
        navigateToIndex(nextIndex);
      }
    },
    [activeSection, navigateToIndex],
  );

  return (
    <div className="pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6">
      <motion.nav
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        aria-label={ariaLabel}
        className="pointer-events-auto"
      >
        <div className="flex flex-col items-start gap-1.5" role="list">
          {tocSections.map((section, index) => {
            const isActive = activeSection === section.id;
            const label = labels[section.id];
            const description = labels.descriptions[section.id];
            const expandClass =
              'group-hover/item:max-w-[180px] group-hover/item:translate-x-0 group-hover/item:opacity-100 group-focus-visible/item:max-w-[180px] group-focus-visible/item:translate-x-0 group-focus-visible/item:opacity-100';
            const descriptionExpandClass =
              'group-hover/item:mt-1.5 group-hover/item:max-h-16 group-hover/item:translate-y-0 group-hover/item:opacity-100 group-focus-visible/item:mt-1.5 group-focus-visible/item:max-h-16 group-focus-visible/item:translate-y-0 group-focus-visible/item:opacity-100';

            return (
              <button
                key={section.id}
                ref={(node) => {
                  buttonRefs.current[index] = node;
                }}
                type="button"
                role="listitem"
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={() => onSectionSelect(section.id)}
                onKeyDown={handleKeyDown}
                aria-current={isActive ? 'true' : undefined}
                aria-label={label}
                className={`group/item w-full max-w-[220px] rounded-xl border border-transparent bg-transparent px-2.5 py-2 text-left transition-all duration-300 ${hoverSurfaceClass} ${focusRingClass}`}
              >
                <span className="flex items-center gap-2.5 transition-transform duration-300 group-hover/item:-translate-y-1 group-focus-visible/item:-translate-y-1">
                  <span
                    className={`block shrink-0 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'h-2.5 w-2.5 bg-[#66b3ff] shadow-[0_0_0_4px_rgba(102,179,255,0.16)]'
                        : isLightTheme
                          ? 'h-2 w-2 bg-slate-300 group-hover/item:bg-slate-400 group-focus-visible/item:bg-slate-400'
                          : 'h-2 w-2 bg-white/35 group-hover/item:bg-white/55 group-focus-visible/item:bg-white/55'
                    }`}
                  />
                  <span
                    className={`overflow-hidden whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.28em] transition-all duration-300 ${
                      isActive
                        ? headingTextClass
                        : isLightTheme
                          ? 'text-slate-400 group-hover/item:text-slate-700 group-focus-visible/item:text-slate-700'
                          : 'text-white/40 group-hover/item:text-white/80 group-focus-visible/item:text-white/80'
                    } max-w-0 -translate-x-2 opacity-0 ${expandClass}`}
                  >
                    {label}
                  </span>
                </span>

                <span
                  className={`block overflow-hidden pl-[18px] text-[11px] leading-snug transition-all duration-300 ${mutedTextClass} max-h-0 -translate-y-1 opacity-0 ${descriptionExpandClass}`}
                >
                  {description}
                </span>
              </button>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}
