import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Activity, BookOpen, BriefcaseBusiness, Code2, Mail, Trophy, UserRound } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBlogCopy } from '../../i18n/blog-copy';
import './section-toc.css';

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
  collapsed?: boolean;
  isAtTop?: boolean;
};

export function SectionToc({ activeSection, onSectionSelect, isLightTheme, labels, ariaLabel, liveStatusLabel, onLiveStatusOpen, collapsed = false, isAtTop = true }: SectionTocProps) {
  const navigate = useNavigate();
  const { t } = useBlogCopy();
  const itemLabel = (item: TocItem) => item.id === 'blog' ? t('Blog') : labels[item.id];
  const itemDescription = (item: TocItem) => item.id === 'blog' ? t('Recent articles and engineering notes.') : labels.descriptions[item.id];
  const navRef = useRef<HTMLDivElement>(null);
  const openedByPointerRef = useRef(false);
  const activeIndex = tocSections.findIndex(section => section.id === activeSection);
  const [chosenIndex, setChosenIndex] = useState(activeIndex);
  const [isOpen, setIsOpen] = useState(false);
  const [keyboardPinned, setKeyboardPinned] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const layoutGroupId = useId();
  const spring = reducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.75 };
  const highlightedIndex = isOpen ? chosenIndex : activeIndex;
  const compact = collapsed && !isOpen;
  const wordmarkExpanded = isAtTop || logoOpen;
  const chosenSection = tocItems[chosenIndex] ?? tocItems[0];

  useEffect(() => {
    if (!isOpen) setChosenIndex(activeIndex);
  }, [activeIndex, isOpen]);

  const close = useCallback(() => {
    setIsOpen(false);
    setKeyboardPinned(false);
    openedByPointerRef.current = false;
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

  const handlePointerEnter = () => {
    if (!keyboardPinned) openedByPointerRef.current = true;
    setIsOpen(true);
    navRef.current?.focus({ preventScroll: true });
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
        data-collapsed={compact}
        data-wordmark-expanded={wordmarkExpanded}
        initial={reducedMotion ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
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
              onFocus={handleFocus}
              onBlur={handleBlur}
            >
              {tocItems.map((section, index) => {
                const isActive = section.id === activeSection;
                const expanded = isOpen && chosenIndex === index;
                const itemProps = {
                  id: `section-toc-${section.id}`,
                  tabIndex: -1,
                  className: 'portfolio-toc-item',
                  'aria-current': isActive ? 'location' as const : undefined,
                  'aria-label': itemLabel(section),
                  'aria-describedby': expanded ? `section-toc-description-${section.id}` : undefined,
                  onMouseDown: (event: MouseEvent<HTMLElement>) => { if (event.button === 0) event.preventDefault(); },
                  onPointerEnter: () => setChosenIndex(index),
                  whileTap: reducedMotion ? undefined : { scale: 0.96 },
                };
                const content = <>
                  {highlightedIndex === index && <motion.span layoutId="section-toc-highlight" className="portfolio-toc-highlight" transition={spring} />}
                  <section.Icon className="portfolio-toc-icon" size={16} aria-hidden="true" />
                  <span className="portfolio-toc-label">{itemLabel(section)}</span>
                  <span className="portfolio-toc-dash" aria-hidden="true" />
                </>;
                return (
                  <div key={section.id} className="portfolio-toc-entry" data-expanded={expanded}>
                    {section.id === 'blog' ? (
                      <motion.a {...itemProps} href="/blog" onClick={event => {
                        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        confirmSelection(index);
                      }}>{content}</motion.a>
                    ) : (
                      <motion.button {...itemProps} type="button" onClick={() => confirmSelection(index)}>{content}</motion.button>
                    )}
                    <AnimatePresence initial={false}>
                      {expanded && <motion.div
                        className="portfolio-toc-description"
                        initial={{ height: 0, opacity: 0, clipPath: 'inset(0 0 100% 0 round 0 0 18px 18px)' }}
                        animate={{ height: 'auto', opacity: 1, clipPath: 'inset(0 0 0% 0 round 0 0 18px 18px)' }}
                        exit={{ height: 0, opacity: 0, clipPath: 'inset(0 0 100% 0 round 0 0 18px 18px)' }}
                        transition={{ ...spring, opacity: { duration: reducedMotion ? 0 : 0.16 } }}
                      >
                        <span id={`section-toc-description-${section.id}`} className="portfolio-toc-description-content">
                          <span className="portfolio-toc-description-heading">{itemLabel(section)}</span>
                          {itemDescription(section)}
                        </span>
                      </motion.div>}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </nav>
          <motion.button
            type="button"
            className="portfolio-live-status"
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
        <motion.button
          layout="position"
          transition={spring}
          type="button"
          className="portfolio-wordmark"
          aria-label={`Oleksandr Vinichenko - ${labels.about}`}
          onClick={() => onSectionSelect('about')}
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
        </motion.button>
      </motion.header>
    </LayoutGroup>
  );
}
