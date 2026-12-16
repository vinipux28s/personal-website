import { lazy, Suspense, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ControlsContext } from './components/features/controls/SiteControlDock';
import type { BackgroundCategory } from './i18n/data/background';
import { ArrowDown, ArrowRight, ArrowUpRight, Calendar, Check, Code2, Copy, Download, Gitlab, Linkedin, Mail, MessageSquare, Volume2, Square } from 'lucide-react';
import { SiDotnet, SiReact, SiTypescript, SiPostgresql, SiDocker, SiGooglecloud, SiCplusplus, SiPython, SiLinux } from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import { ParticleMesh } from './components/ui/ParticleMesh';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { SectionToc } from './components/ui/SectionToc';
import { MapCard } from './components/features/dashboard/MapCard';
import { useSiteLocale } from './i18n/locale-context';
import { useInterfaceCopy } from './i18n/interface-copy';
import { useRenderState } from './lib/render-state';
import { usePortfolioSections } from './lib/portfolio-sections';
import { observePortfolioNavigation, portfolioSectionIds, type PortfolioSectionId } from './lib/portfolio-navigation';
import type { AssistantUiAction } from './types/assistant';
import profile288 from './assets/profile-288.webp';
import profile432 from './assets/profile-432.webp';

const QuickContactModal = lazy(() => import('./components/features/contact/QuickContactModal').then(module => ({ default: module.QuickContactModal })));
const email = 'viniwell2807@gmail.com';
const gitlab = 'https://gitlab.com/vinipux28';
const linkedIn = 'https://www.linkedin.com/in/oleksandr-vinichenko-vinipux28/';
const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

const stack = [
  ['.NET', SiDotnet, '#572cd6'], ['React', SiReact, '#11283b', '#64e0ff'],
  ['TypeScript', SiTypescript, '#2866b2'], ['PostgreSQL', SiPostgresql, '#36658f'],
  ['Docker', SiDocker, '#0869c2'], ['Azure', VscAzure, '#0075c9'],
  ['Google Cloud', SiGooglecloud, '#263d60', '#92c2ff'], ['C++', SiCplusplus, '#064f90'],
  ['Python', SiPython, '#253b53', '#ffd454'], ['Linux', SiLinux, '#16181e'],
] as const;

function ProfileLinks() {
  const { copy } = useSiteLocale();
  const [copied, setCopied] = useState(false);
  const address = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
    }
  };

  return <div className="profile-links">
    <a href={gitlab} {...external}><Gitlab aria-hidden="true" size={17} />GitLab</a>
    <a href={linkedIn} {...external}><Linkedin aria-hidden="true" size={17} />LinkedIn</a>
    <span className="profile-email">
      <a href={'mailto:' + email} ref={address}><Mail aria-hidden="true" size={17} />{email}</a>
      <button type="button" aria-label={copy.hero.copyEmail} onClick={copyEmail}>
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        <span className="sr-only" role="status">{copied && copy.hero.copied}</span>
      </button>
    </span>
  </div>;
}

function ResumeLink() {
  const { copy, getCvHref } = useSiteLocale();
  return <a className="portfolio-button primary" href={getCvHref()} {...external}>
    <Download size={17} aria-hidden="true" />{copy.hero.downloadCv}
  </a>;
}

function Pronunciation({ label }: { label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [hovering, setHovering] = useState(false);
  const hide = () => {
    audio.current?.pause();
    setPinned(false);
    setHovering(false);
  };
  const playName = () => {
    const clip = audio.current;
    if (!clip) return;
    if (!clip.paused) { hide(); return; }
    setPinned(true);
    clip.currentTime = 0;
    // Keep the readable guide open if playback is blocked or the clip is offline.
    void clip.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    if (!hovering && !pinned) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [hovering, pinned]);
  return <div className="pronunciation" onPointerEnter={event => {
    if (event.pointerType === 'mouse') setHovering(true);
  }} onPointerLeave={() => setHovering(false)} onBlur={hide}>
    <button aria-label={label} type="button" aria-controls="pronunciation-guide" aria-expanded={pinned || hovering}
      aria-pressed={playing} onClick={playName}>
      {playing ? <Square aria-hidden="true" fill="currentColor" size={14} /> : <Volume2 aria-hidden="true" size={18} />}
    </button>
    <audio ref={audio} preload="none" src="/oleksandr-vinichenko.mp3"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => { setPlaying(false); setPinned(false); }} />
    <span id="pronunciation-guide" lang="en" hidden={!pinned && !hovering}>
      oh-lek-<strong>SAHN</strong>-dr vee-nee-<strong>CHEN</strong>-koh
    </span>
  </div>;
}

function Hero({ onNavigate, onContact }: { onContact: () => void; onNavigate: (id: PortfolioSectionId) => void }) {
  const { copy } = useSiteLocale();
  const { hero } = copy;
  const { t } = useInterfaceCopy();
  const controls = useContext(ControlsContext);
  const go = (event: MouseEvent, id: PortfolioSectionId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(id);
  };
  return <section id="about" aria-labelledby="about-heading" className="about-hero-section">
    <div className="about-infinite-grid" aria-hidden="true" />
    <ParticleMesh />
    <div className="portfolio-width about-layout">
      <div className="about-portrait-card">
        <img src={profile432} srcSet={profile288 + ' 288w, ' + profile432 + ' 432w'}
          sizes="(min-width: 1240px) 372px, (min-width: 760px) 32vw, 94vw"
          width={432} height={432} fetchPriority="high" decoding="async" alt="Oleksandr Vinichenko" />
        <span className="availability">{hero.openTo}</span>
      </div>
      <div className="about-intro" data-mascot-anchor="hero-bento">
        <p className="about-role">{hero.role}</p>
        <div className="about-name">
          <h1 id="about-heading" data-section-heading tabIndex={-1}>Oleksandr Vinichenko</h1>
          <Pronunciation label={hero.pronunciation} />
        </div>
        <p className="about-bio">{hero.bio.split(/(\.NET|React|Atomity|Technologica|Vectant)/).map((text, i) =>
          i % 2 ? <strong key={i}>{text}</strong> : text)}</p>
        <div className="about-actions">
          <ResumeLink />
          <a className="portfolio-button" href="#background" onClick={event => go(event, 'background')}>
            {hero.viewWork}<ArrowDown aria-hidden="true" size={16} />
          </a>
          <button type="button" className="portfolio-button" aria-haspopup="dialog" onClick={onContact}>
            <MessageSquare aria-hidden="true" size={16} />{copy.footer.quickContact}
          </button>
        </div>
        <ProfileLinks />
      </div>
      <div className="about-map"><MapCard /></div>
      <div className="about-stack" data-mascot-anchor="stack">
        <div className="stack-heading">
          <h2 className="panel-title"><Code2 aria-hidden="true" size={16} />{hero.techStack}</h2>
          <Link to="/blog" onClick={controls?.onNavigation}>{t('Blog')}<ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        <ul>{stack.map(([name, Icon, background, color = '#fff']) =>
          <li key={name}><span style={{ background, color }}><Icon aria-hidden="true" size={21} /></span>{name}</li>)}</ul>
      </div>
      <div className="about-highlights" data-mascot-anchor="opportunities-card">
        <h2 className="panel-title">{hero.highlights}</h2>
        {([
          ['Atomity', hero.cloudIntern, 'background'],
          ['Technologica', hero.backendIntern, 'background'],
          ['Proggy-Buggy', hero.award, 'achievements'],
        ] as const).map(([name, text, id]) => <a key={name} href={'#' + id} onClick={event => go(event, id)}>
          <strong>{name}</strong><span>{text}</span><ArrowDown size={14} aria-hidden="true" />
        </a>)}
      </div>
    </div>
  </section>;
}

function Contact({ onContact }: { onContact: () => void }) {
  const { copy } = useSiteLocale();
  const year = useRenderState()?.year ?? new Date().getFullYear();
  return <footer id="contact" className="portfolio-width">
    <div className="contact-content">
      <div>
        <h2 id="contact-heading" data-section-heading tabIndex={-1}>{copy.footer.getInTouch}</h2>
        <p>{copy.hero.contactIntro}</p>
        <ProfileLinks />
      </div>
      <div className="contact-actions">
        <ResumeLink />
        <a className="portfolio-button" href="https://cal.com/oleksandr-vinichenko/" {...external}>
          <Calendar size={16} aria-hidden="true" />{copy.footer.scheduleMeeting}
        </a>
        <button type="button" onClick={onContact} className="portfolio-button"><MessageSquare size={16} aria-hidden="true" />{copy.footer.quickContact}</button>
      </div>
    </div>
    <div className="contact-meta">
      <span>© {year} Oleksandr Vinichenko</span>
      <a data-gitlab-source href={gitlab + '/personal-website'} {...external}>
        React + ASP.NET Core · {copy.hero.source}<ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  </footer>;
}

function Section({ id, children }: { id: PortfolioSectionId; children: ReactNode }) {
  return <div className="portfolio-section">
    <div className="portfolio-section-content" data-section-id={id}>{children}</div>
  </div>;
}

export default function App() {
  const { AchievementVault, ProjectsSection, ExperienceEducation } = usePortfolioSections();
  const { t } = useInterfaceCopy();
  const { copy } = useSiteLocale();
  const [category, setCategory] = useState<BackgroundCategory>('work');
  const [contactOpen, setContactOpen] = useState(false);
  const [active, setActive] = useState<PortfolioSectionId>('about');
  const [requestedProject, setRequestedProject] = useState<{ target: string }>();
  const root = useRef<HTMLDivElement>(null);
  const navigation = useRef<ReturnType<typeof observePortfolioNavigation>>(null);
  const go = useCallback((id: PortfolioSectionId) => navigation.current?.navigate(id), []);

  useEffect(() => {
    const controller = observePortfolioNavigation(root.current!, setActive);
    navigation.current = controller;
    if (!location.hash && new URLSearchParams(location.search).has('project')) {
      controller.navigate('projects', { instant: true, history: false });
    }
    const onAction = (event: Event) => {
      const action = (event as CustomEvent<AssistantUiAction>).detail;
      if (!action) return;
      if (action.type === 'open_contact_modal') setContactOpen(true);
      if (action.type === 'scroll_to_section' && portfolioSectionIds.some(id => id === action.target)) go(action.target as PortfolioSectionId);
      if (action.type === 'scroll_to_background') go('background');
      if (action.type === 'scroll_to_vault') go('achievements');
      if (action.type === 'scroll_to_project') {
        go('projects');
        const target = action.target ?? action.parameter;
        if (target) setRequestedProject({ target });
      }
    };
    window.addEventListener('lcc:assistant-action', onAction);
    window.dispatchEvent(new Event('lcc:portfolio-ready'));
    return () => {
      controller.destroy();
      navigation.current = null;
      window.removeEventListener('lcc:assistant-action', onAction);
    };
  }, [go]);

  return <div ref={root} className="portfolio-page" data-active-section={active}>
    <ScrollProgress />
    <a href="#about-heading" className="portfolio-skip-link">{t('Skip to content')}</a>
    <SectionToc activeSection={active} onSectionSelect={go} />
    <main>
      <Section id="about"><Hero onContact={() => setContactOpen(true)} onNavigate={id => {
        if (id === 'background') setCategory('work');
        go(id);
      }} /></Section>
      <Section id="background">
        <section id="background" className="portfolio-width section-body" aria-labelledby="background-heading">
          <ExperienceEducation category={category} setCategory={setCategory} />
        </section>
      </Section>
      <Section id="projects">
        <section id="projects" className="portfolio-width section-body" aria-labelledby="projects-heading">
          <h2 id="projects-heading" data-section-heading tabIndex={-1}>{copy.hero.featuredWork}</h2>
          <ProjectsSection requestedProject={requestedProject} />
        </section>
      </Section>
      <Section id="achievements">
        <section id="achievements" className="portfolio-width section-body" aria-labelledby="achievements-heading">
          <AchievementVault />
        </section>
      </Section>
    </main>
    <Section id="contact"><Contact onContact={() => setContactOpen(true)} /></Section>
    {contactOpen && <Suspense fallback={null}><QuickContactModal isOpen onClose={() => setContactOpen(false)} /></Suspense>}
  </div>;
}
