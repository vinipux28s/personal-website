import { ExploreTrigger } from './ExploreTrigger';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Activity, BookOpen, BriefcaseBusiness, Code2, Mail, Trophy, UserRound } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInterfaceCopy } from '../../i18n/interface-copy';
import './section-toc.css';
import { pendingPortfolioAction, useHydrated } from '../../lib/render-state';

export const tocSections = [
  { id: 'about', label: 'About', Icon: UserRound },
  { id: 'background', label: 'Background', Icon: BriefcaseBusiness },
  { id: 'projects', label: 'Projects', Icon: Code2 },
  { id: 'achievements', label: 'Vault', Icon: Trophy },
  { id: 'contact', label: 'Contact', Icon: Mail },
] as const;

export type TocSectionId = (typeof tocSections)[number]['id'];
const tocItems = [...tocSections, { id: 'blog', label: 'Blog', Icon: BookOpen }] as const;
type TocItem = (typeof tocItems)[number];

type SectionTocProps = {
  activeSection: TocSectionId;
  onSectionSelect: (sectionId: TocSectionId) => void;
  isLightTheme: boolean;
  labels: Record<TocSectionId, string> & { descriptions: Record<TocSectionId, string> };
  ariaLabel: string;
  liveStatusLabel: string;
  onLiveStatusOpen: () => void;
  isAtTop?: boolean;
};

export function SectionToc({ activeSection, onSectionSelect, isLightTheme, labels, ariaLabel, liveStatusLabel, onLiveStatusOpen, isAtTop = true }: SectionTocProps) {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const { t } = useInterfaceCopy();
  const itemLabel = (item: TocItem) => item.id === 'blog' ? t('Blog') : labels[item.id];
  const itemDescription = (item: TocItem) => item.id === 'blog' ? t('Recent articles and engineering notes.') : labels.descriptions[item.id];
  const navRef = useRef<HTMLDivElement>(null);
  const openedByPointerRef = useRef(false);
  const inputModeRef = useRef<'pointer' | 'keyboard'>('pointer');
  const pointerPositionRef = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = tocSections.findIndex(section => section.id === activeSection);
  const [chosenIndex, setChosenIndex] = useState(activeIndex);
  const [isOpen, setIsOpen] = useState(false);
  const [keyboardPinned, setKeyboardPinned] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const layoutGroupId = useId();
  const glassId = `toc-glass-${layoutGroupId.replaceAll(':', '')}`;
  const spring = reducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.75 };
  const highlightedIndex = isOpen ? chosenIndex : activeIndex;
  const wordmarkExpanded = isAtTop || logoOpen;
  const chosenSection = tocItems[chosenIndex] ?? tocItems[0];

  useEffect(() => {
    if (!isOpen) setChosenIndex(activeIndex);
  }, [activeIndex, isOpen]);

  const close = useCallback(() => {
    setIsOpen(false);
    setKeyboardPinned(false);
    openedByPointerRef.current = false;
    inputModeRef.current = 'pointer';
    pointerPositionRef.current = null;
    setChosenIndex(activeIndex);
  }, [activeIndex]);

  const blurNavTree = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && navRef.current?.contains(active)) active.blur();
  }, []);

  const confirmSelection = useCallback((index: number) => {
    const section = tocItems[index];
    if (section?.id === 'blog') navigate('/blog');
    else if (section) onSectionSelect(section.id);
  }, [onSectionSelect, navigate]);

  const handleNavKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
      inputModeRef.current = 'keyboard';
      setKeyboardPinned(true);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      setIsOpen(true);
      setChosenIndex(current => Math.min(current + 1, tocItems.length - 1));
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setIsOpen(true);
      setChosenIndex(current => Math.max(current - 1, 0));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setChosenIndex(event.key === 'Home' ? 0 : tocItems.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      confirmSelection(chosenIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
      blurNavTree();
    }
  };

  const handlePointerEnter = (event: PointerEvent<HTMLElement>) => {
    if (inputModeRef.current === 'pointer') pointerPositionRef.current = { x: event.clientX, y: event.clientY };
    if (!keyboardPinned) openedByPointerRef.current = true;
    setIsOpen(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointerPositionRef.current;
    const current = { x: event.clientX, y: event.clientY };
    // Layout animations can emit pointer events without the mouse actually moving.
    if (!previous) { pointerPositionRef.current = current; return; }
    if (Math.abs(current.x - previous.x) + Math.abs(current.y - previous.y) < 2) return;
    pointerPositionRef.current = current;
    inputModeRef.current = 'pointer';
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toc-index]') : null;
    if (target && navRef.current?.contains(target)) setChosenIndex(Number(target.dataset.tocIndex));
  };

  const handlePointerLeave = () => {
    if (!keyboardPinned) {
      close();
      blurNavTree();
    }
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !openedByPointerRef.current) {
      setKeyboardPinned(true);
      setIsOpen(true);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && navRef.current?.contains(event.relatedTarget)) return;
    close();
  };

  return (
    <LayoutGroup id={layoutGroupId}>
      <motion.header
        className="portfolio-navigation-dock"
        data-theme={isLightTheme ? 'light' : 'dark'}
        data-wordmark-expanded={wordmarkExpanded}
        data-glass-refraction={hydrated && /\b(?:Chrome|Chromium|Edg|OPR)\//.test(navigator.userAgent)}
        style={{ '--toc-glass-filter': `url("#${glassId}")` } as CSSProperties}
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
        <svg className="portfolio-glass-definitions" aria-hidden="true" focusable="false">
          <defs>
            <filter id={glassId} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.018 0.04" numOctaves="1" seed="7" result="noise" />
              <feGaussianBlur in="noise" stdDeviation="2" result="softNoise" />
              <feDisplacementMap in="SourceGraphic" in2="softNoise" scale="12" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
        <div className="portfolio-brand-group"><motion.a
          layout="position"
          transition={spring}
          href="#about"
          role="button"
          className="portfolio-wordmark"
          aria-label={`OV. Oleksandr Vinichenko - ${labels.about}`}
          onClick={event => { if (hydrated) { event.preventDefault(); onSectionSelect('about'); } }}
          onHoverStart={() => setLogoOpen(true)}
          onHoverEnd={() => setLogoOpen(false)}
          onFocus={() => setLogoOpen(true)}
          onBlur={() => setLogoOpen(false)}
          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
        >
          <span className="portfolio-monogram">OV<span>.</span></span>
          <motion.span className="portfolio-wordmark-name" initial={false} animate={{ width: wordmarkExpanded ? 'auto' : 0, opacity: wordmarkExpanded ? 1 : 0 }} transition={spring}>
            <span>Oleksandr Vinichenko</span>
          </motion.span>
        </motion.a>
        <ExploreTrigger /></div>
        <motion.div layout="position" transition={spring} className="portfolio-navigation-pill">
          <nav className="portfolio-section-nav" aria-label={ariaLabel} onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
            <div
              ref={navRef}
              data-section-toc
              role="toolbar"
              aria-label={ariaLabel}
              aria-orientation="horizontal"
              aria-activedescendant={`section-toc-${chosenSection.id}`}
              tabIndex={0}
              className="portfolio-toc-toolbar"
              onKeyDown={handleNavKeyDown}
              onPointerMove={handlePointerMove}
              onFocus={handleFocus}
              onBlur={handleBlur}
            >
              {tocItems.map((section, index) => {
                const isActive = section.id === activeSection;
                const expanded = isOpen && chosenIndex === index;
                const itemProps = {
                  id: `section-toc-${section.id}`,
                  tabIndex: hydrated ? -1 : 0,
                  className: 'portfolio-toc-item',
                  'data-toc-index': index,
                  'data-description': itemDescription(section),
                  'aria-current': isActive ? 'location' as const : undefined,
                  'aria-label': itemLabel(section),
                  'aria-describedby': expanded ? 'section-toc-description' : undefined,
                  onMouseDown: (event: MouseEvent<HTMLElement>) => { if (event.button === 0) event.preventDefault(); },
                  onPointerEnter: () => { if (inputModeRef.current === 'pointer') setChosenIndex(index); },
                  whileTap: reducedMotion ? undefined : { scale: 0.96 },
                };
                const content = <>
                  {highlightedIndex === index && <motion.span layoutId="section-toc-highlight" className="portfolio-toc-highlight" transition={spring} />}
                  <section.Icon className="portfolio-toc-icon" size={16} aria-hidden="true" />
                  <span className="portfolio-toc-label">{itemLabel(section)}</span>
                </>;
                return (
                  <div key={section.id} className="portfolio-toc-entry">
                    {section.id === 'blog' ? (
                      <motion.a {...itemProps} href="/blog" onClick={event => {
                        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        confirmSelection(index);
                      }}>{content}</motion.a>
                    ) : (
                      <motion.a {...itemProps} href={`#${section.id}`} role="button" onClick={event => {
                        if (!hydrated || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        confirmSelection(index);
                      }}>{content}</motion.a>
                    )}
                  </div>
                );
              })}
            </div>
            <AnimatePresence initial={false} mode="wait">
              {isOpen && (
                <motion.div
                  key={chosenSection.id}
                  className="portfolio-toc-description"
                  initial={{ opacity: 0, y: reducedMotion ? 0 : -6, scale: reducedMotion ? 1 : 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: reducedMotion ? 0 : -4, scale: reducedMotion ? 1 : 0.98 }}
                  transition={{ duration: reducedMotion ? 0 : 0.15 }}
                >
                  <span className="portfolio-toc-description-title">{itemLabel(chosenSection)}</span>
                  <span id="section-toc-description">{itemDescription(chosenSection)}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>
          <motion.button
            type="button"
            className="portfolio-live-status"
            data-portfolio-action="status"
            aria-busy={pendingPortfolioAction() === 'status' || undefined}
            onClick={onLiveStatusOpen}
            aria-label={liveStatusLabel}
            whileHover={reducedMotion ? undefined : { scale: 1.03 }}
            whileTap={reducedMotion ? undefined : { scale: 0.97 }}
            transition={spring}
          >
            <span className="portfolio-live-dot" aria-hidden="true" />
            <span className="portfolio-live-label">{liveStatusLabel}</span>
            <Activity size={16} aria-hidden="true" />
          </motion.button>
        </motion.div>

      </motion.header>
    </LayoutGroup>
  );
}
