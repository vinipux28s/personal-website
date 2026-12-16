import { useContext, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteLocale } from '../../i18n/locale-context';
import { useInterfaceCopy } from '../../i18n/interface-copy';
import { portfolioSectionIds, type PortfolioSectionId } from '../../lib/portfolio-navigation';
import { ControlsContext, SiteControlDock } from '../features/controls/SiteControlDock';
import './section-toc.css';

export function SectionToc({ activeSection, onSectionSelect }: {
  activeSection: PortfolioSectionId;
  onSectionSelect: (id: PortfolioSectionId) => void;
}) {
  const { copy } = useSiteLocale();
  const { t } = useInterfaceCopy();
  const controls = useContext(ControlsContext);
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', keydown);
    };
  }, [open]);

  const go = (event: MouseEvent, id: PortfolioSectionId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setOpen(false);
    controls?.onNavigation(event);
    onSectionSelect(id);
  };

  return <header className="portfolio-navigation-dock" ref={header}>
    <div className="navigation-inner">
      <a href="#about" className="portfolio-wordmark" aria-label="OV. Oleksandr Vinichenko"
        onClick={event => go(event, 'about')}>
        <span className="portfolio-monogram">OV<span>.</span></span>
        <span className="portfolio-wordmark-name" data-expanded={activeSection === 'about'}>Oleksandr Vinichenko</span>
      </a>
      <div className="portfolio-navigation-pill">
        <div className="navigation-tools" onClick={() => setOpen(false)}><SiteControlDock /></div>
        <button type="button" className="navigation-toggle" ref={toggle} aria-controls="section-links"
          aria-label={copy.aria.sectionNavigation} aria-expanded={open}
          onClick={event => { controls?.onNavigation(event); setOpen(!open); }}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav id="section-links" aria-label={copy.aria.sectionNavigation} data-open={open}>
          {portfolioSectionIds.map(id => <a key={id} href={'#' + id}
            aria-current={id === activeSection ? 'location' : undefined}
            onClick={event => go(event, id)}>{copy.nav[id]}</a>)}
          <Link to="/blog" onClick={controls?.onNavigation}>{t('Blog')}</Link>
        </nav>
      </div>
    </div>
  </header>;
}
