import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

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
  const navRef = useRef<HTMLElement>(null);
  const activeIndex = tocSections.findIndex((section) => section.id === activeSection);
  const [chosenIndex, setChosenIndex] = useState(activeIndex);
  const [isOpen, setIsOpen] = useState(false);

  const headingTextClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-500' : 'text-white/45';
  const cardSurfaceClass = isLightTheme
    ? 'bg-white/80 shadow-[0_12px_32px_rgba(15,23,42,0.08)] border-slate-200/80'
    : 'bg-white/[0.06] shadow-[0_12px_32px_rgba(0,0,0,0.35)] border-white/10';
  const focusRingClass = isLightTheme
    ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66b3ff]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7fafc]'
    : 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66b3ff]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0f]';

  useEffect(() => {
    if (!isOpen) {
      setChosenIndex(activeIndex);
    }
  }, [activeIndex, isOpen]);

  const confirmSelection = useCallback(
    (index: number = chosenIndex) => {
      const section = tocSections[index];
      if (!section) {
        return;
      }

      onSectionSelect(section.id);
    },
    [chosenIndex, onSectionSelect],
  );

  const handleNavKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setChosenIndex((current) => Math.min(current + 1, tocSections.length - 1));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setChosenIndex((current) => Math.max(current - 1, 0));
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        setChosenIndex(0);
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        setChosenIndex(tocSections.length - 1);
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        confirmSelection();
      }
    },
    [confirmSelection],
  );

  const handleMouseLeave = useCallback(() => {
    setIsOpen(false);
    setChosenIndex(activeIndex);
  }, [activeIndex]);

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      const nextTarget = event.relatedTarget;
      if (nextTarget instanceof Node && navRef.current?.contains(nextTarget)) {
        return;
      }

      setIsOpen(false);
      setChosenIndex(activeIndex);
    },
    [activeIndex],
  );

  return (
    <div className="pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6">
      <motion.nav
        ref={navRef}
        data-section-toc
        tabIndex={0}
        onKeyDown={handleNavKeyDown}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={handleMouseLeave}
        onFocus={() => setIsOpen(true)}
        onBlur={handleBlur}
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        aria-label={ariaLabel}
        aria-activedescendant={`section-toc-${tocSections[chosenIndex]?.id ?? 'about'}`}
        className={`group/toc pointer-events-auto rounded-xl outline-none ${focusRingClass}`}
      >
        <div className="flex flex-col items-start gap-1" role="list">
          {tocSections.map((section, index) => {
            const isActive = activeSection === section.id;
            const isChosen = chosenIndex === index;
            const isExpanded = isOpen && (isActive || isChosen);
            const label = labels[section.id];
            const description = labels.descriptions[section.id];

            return (
              <button
                key={section.id}
                id={`section-toc-${section.id}`}
                type="button"
                role="listitem"
                tabIndex={-1}
                onMouseEnter={() => setChosenIndex(index)}
                onClick={() => confirmSelection(index)}
                aria-current={isActive ? 'true' : undefined}
                aria-selected={isChosen ? true : undefined}
                aria-label={label}
                className={`w-full max-w-[220px] rounded-xl border border-transparent px-2 py-1.5 text-left transition-all duration-300 ${
                  isExpanded ? cardSurfaceClass : 'bg-transparent'
                }`}
              >
                <span
                  className={`flex items-center gap-2.5 transition-transform duration-300 ${
                    isExpanded ? '-translate-y-0.5' : ''
                  }`}
                >
                  <span
                    className={`block shrink-0 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'h-2.5 w-2.5 bg-[#66b3ff] shadow-[0_0_0_4px_rgba(102,179,255,0.16)]'
                        : isLightTheme
                          ? `h-2 w-2 bg-slate-300 ${isOpen ? 'group-hover/toc:bg-slate-400' : ''}`
                          : `h-2 w-2 bg-white/35 ${isOpen ? 'group-hover/toc:bg-white/55' : ''}`
                    }`}
                  />
                  <span
                    className={`overflow-hidden whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.28em] transition-all duration-300 ${
                      isActive
                        ? headingTextClass
                        : isLightTheme
                          ? 'text-slate-400 group-hover/toc:text-slate-600'
                          : 'text-white/40 group-hover/toc:text-white/70'
                    } ${
                      isOpen
                        ? 'max-w-[180px] translate-x-0 opacity-100'
                        : 'max-w-0 -translate-x-2 opacity-0'
                    }`}
                  >
                    {label}
                  </span>
                </span>

                <span
                  className={`block overflow-hidden pl-[18px] text-[10px] leading-none transition-all duration-300 ${mutedTextClass} ${
                    isExpanded
                      ? 'mt-px max-h-10 translate-y-0 opacity-100'
                      : 'mt-0 max-h-0 -translate-y-0.5 opacity-0'
                  }`}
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
