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
  const openedByPointerRef = useRef(false);
  const activeIndex = tocSections.findIndex((section) => section.id === activeSection);
  const [chosenIndex, setChosenIndex] = useState(activeIndex);
  const [isOpen, setIsOpen] = useState(false);
  // Only true when the nav itself received Tab focus (not a mouse click on a child).
  const [keyboardPinned, setKeyboardPinned] = useState(false);

  const headingTextClass = isLightTheme ? 'text-slate-950' : 'text-white';
  const mutedTextClass = isLightTheme ? 'text-slate-500' : 'text-white/45';
  const cardSurfaceClass = isLightTheme
    ? 'bg-white/80 shadow-[0_12px_32px_rgba(15,23,42,0.08)] border-slate-200/80'
    : 'bg-white/[0.06] shadow-[0_12px_32px_rgba(0,0,0,0.35)] border-white/10';

  useEffect(() => {
    if (!isOpen) {
      setChosenIndex(activeIndex);
    }
  }, [activeIndex, isOpen]);

  const blurNavTree = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && navRef.current?.contains(active)) {
      active.blur();
    }
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setKeyboardPinned(false);
    openedByPointerRef.current = false;
    setChosenIndex(activeIndex);
  }, [activeIndex]);

  const confirmSelection = useCallback(
    (index: number) => {
      const section = tocSections[index];
      if (!section) {
        return;
      }

      setChosenIndex(index);
      onSectionSelect(section.id);
    },
    [onSectionSelect],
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
        confirmSelection(chosenIndex);
      }
    },
    [chosenIndex, confirmSelection],
  );

  const handlePointerEnter = useCallback(() => {
    // Don't demote a Tab-opened session; mouse leave should still keep it open.
    if (!keyboardPinned) {
      openedByPointerRef.current = true;
    }
    setIsOpen(true);
    // Keep key focus on the nav so arrows work while hovering.
    navRef.current?.focus({ preventScroll: true });
  }, [keyboardPinned]);

  const handlePointerLeave = useCallback(() => {
    if (keyboardPinned) {
      return;
    }

    close();
    blurNavTree();
  }, [blurNavTree, close, keyboardPinned]);

  const handleFocus = useCallback((event: React.FocusEvent<HTMLElement>) => {
    // Ignore bubbled focus from child clicks — only Tab onto the nav pins it open.
    if (event.target !== event.currentTarget) {
      return;
    }

    if (openedByPointerRef.current) {
      return;
    }

    setKeyboardPinned(true);
    setIsOpen(true);
  }, []);

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      const nextTarget = event.relatedTarget;
      if (nextTarget instanceof Node && navRef.current?.contains(nextTarget)) {
        return;
      }

      // Pointer-opened sessions are closed by pointerleave; only keyboard pin uses blur.
      if (keyboardPinned) {
        close();
      }
    },
    [close, keyboardPinned],
  );

  return (
    <div className="pointer-events-none fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block 2xl:left-6">
      <motion.nav
        ref={navRef}
        data-section-toc
        tabIndex={0}
        onKeyDown={handleNavKeyDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        aria-label={ariaLabel}
        aria-activedescendant={`section-toc-${tocSections[chosenIndex]?.id ?? 'about'}`}
        className={`pointer-events-auto outline-none transition-[width] duration-200 focus:outline-none ${
          isOpen ? 'w-[210px]' : 'w-8'
        }`}
      >
        <div className="flex flex-col items-start gap-2 py-1" role="list">
          {tocSections.map((section, index) => {
            const isActive = activeSection === section.id;
            const isChosen = chosenIndex === index;
            const showExpanded = isOpen && (isActive || isChosen);
            const label = labels[section.id];
            const description = labels.descriptions[section.id];

            return (
              <button
                key={section.id}
                id={`section-toc-${section.id}`}
                type="button"
                role="listitem"
                tabIndex={-1}
                // Keep focus on the nav — child focus was leaving the empty outline pill.
                onMouseDown={(event) => event.preventDefault()}
                onPointerEnter={() => setChosenIndex(index)}
                onClick={() => confirmSelection(index)}
                aria-current={isActive ? 'true' : undefined}
                aria-selected={isChosen ? true : undefined}
                aria-label={label}
                className={`w-full rounded-xl border px-2.5 py-1.5 text-left outline-none transition-colors duration-300 focus:outline-none focus-visible:outline-none ${
                  showExpanded ? cardSurfaceClass : 'border-transparent bg-transparent shadow-none'
                }`}
              >
                <span
                  className={`flex min-h-[14px] items-center gap-2.5 transition-transform duration-300 ${
                    showExpanded ? '-translate-y-0.5' : ''
                  }`}
                >
                  <span
                    className={`block shrink-0 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'h-2.5 w-2.5 bg-[#66b3ff] shadow-[0_0_0_4px_rgba(102,179,255,0.16)]'
                        : isLightTheme
                          ? 'h-2 w-2 bg-slate-300'
                          : 'h-2 w-2 bg-white/35'
                    }`}
                  />
                  <span
                    aria-hidden={!isOpen}
                    className={`whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.28em] transition-opacity duration-200 ${
                      isActive
                        ? headingTextClass
                        : isLightTheme
                          ? 'text-slate-500'
                          : 'text-white/50'
                    } ${isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                  >
                    {label}
                  </span>
                </span>

                {showExpanded ? (
                  <span className={`mt-0 block pl-[18px] text-[10px] leading-none ${mutedTextClass}`}>
                    {description}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}
