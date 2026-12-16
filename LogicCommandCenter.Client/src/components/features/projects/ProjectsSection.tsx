import { ShowcaseDialog, warmDetails } from '../showcase/ShowcaseDialog';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Car, ChartColumn, Code2, FileText, Gitlab, MessagesSquare, Play } from 'lucide-react';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useHydrated } from '../../../lib/render-state';
import { getProjectsData, type ProjectData, type ProjectId } from './projects-data';
import './projects.css';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

const aliases: Record<string, ProjectId> = {
  limitercore: 'sentinel-gate',
  logiccommandcenter: 'personal-website',
  portfoliowebsite: 'personal-website',
  portfolio: 'personal-website',
  autocar: 'autonomous-driving-car',
  autocar009: 'autonomous-driving-car',
  autonomouscar: 'autonomous-driving-car',
  autocar009autonomousdrivingcar: 'autonomous-driving-car',
  iroc: 'autonomous-driving-car',
  cloudcostallocation: 'atomity-frontend-challenge',
  cloudcost: 'atomity-frontend-challenge',
  atomity: 'atomity-frontend-challenge',
  vectant: 'synthi',
  synthiide: 'synthi',
  hivemindconnectconquerthrive: 'hivemind',
};

const icons = {
  'sentinel-gate': ChartColumn, motion: FileText, 'autonomous-driving-car': Car, synthi: Code2, dotlink: MessagesSquare,
  'atomity-frontend-challenge': ChartColumn, hivemind: MessagesSquare, 'personal-website': Code2,
};

const keyOf = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function ProjectPreview({ project, onOpen }: { project: ProjectData; onOpen: () => void }) {
  const { copy } = useSiteLocale();
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const hydrated = useHydrated();
  const first = project.media?.[0];
  if (first?.type === 'video') {
    return <div className="project-preview">
      <video ref={video} aria-label={first.caption} poster={project.thumbnail} preload="none" playsInline
        controls={!hydrated || started} onPlay={() => setStarted(true)} onEnded={() => setStarted(false)} src={first.src} />
      {!started && <button className="project-play" onClick={() => {
        setStarted(true);
        video.current?.play().catch(() => { setStarted(false); onOpen(); });
      }} type="button"><Play fill="currentColor" size={16} aria-hidden="true" />{copy.hero.watch}</button>}
    </div>;
  }
  return <button type="button" className="project-preview" onClick={onOpen} onPointerEnter={warmDetails} onFocus={warmDetails}
    aria-label={copy.projects.showProject + ' · ' + project.title} aria-haspopup="dialog">
    <img alt={first?.caption ?? project.title} decoding="async" loading="lazy" src={project.thumbnail} />
  </button>;
}

export function ProjectsSection({ requestedProject }: { requestedProject?: { target: string } }) {
  const { copy, locale } = useSiteLocale();
  const projects = useMemo(() => getProjectsData(locale), [locale]);
  const [selectedId, setSelectedId] = useState<ProjectId>();
  const selected = projects.find(project => project.id === selectedId);
  const grid = useRef<HTMLDivElement>(null);
  const handled = useRef<typeof requestedProject>(undefined);

  useEffect(() => {
    if (selectedId) grid.current?.querySelectorAll('video').forEach(player => player.pause());
  }, [selectedId]);

  const resolveTarget = useCallback((target: string) => {
    const key = keyOf(target);
    return projects.find(project => keyOf(project.id) === key || keyOf(project.title) === key || aliases[key] === project.id)?.id;
  }, [projects]);

  const open = useCallback((id: ProjectId) => {
    const first = projects.find(project => project.id === id)?.media?.[0];
    if (first?.type === 'image' && first.src) new Image().src = first.src;
    const url = new URL(window.location.href);
    url.searchParams.set('project', id);
    window.history.pushState({ ...window.history.state, projectDialog: id }, '', url);
    setSelectedId(id);
  }, [projects]);

  useEffect(() => {
    const syncHistory = () => setSelectedId(resolveTarget(new URLSearchParams(location.search).get('project') ?? ''));
    syncHistory();
    window.addEventListener('popstate', syncHistory);
    return () => window.removeEventListener('popstate', syncHistory);
  }, [resolveTarget]);

  useEffect(() => {
    if (!requestedProject || handled.current === requestedProject) return;
    handled.current = requestedProject;
    const id = resolveTarget(requestedProject.target);
    if (id) open(id);
  }, [requestedProject, resolveTarget, open]);

  const close = () => {
    setSelectedId(undefined);
    if (window.history.state?.projectDialog === selectedId) {
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete('project');
      window.history.replaceState(window.history.state, '', url);
    }
  };

  const liveLabel = (id: ProjectId) => id === 'motion' ? copy.hero.guest
    : id === 'autonomous-driving-car' ? copy.hero.caseStudy : id === 'dotlink' ? copy.hero.feedDemo : copy.projects.liveDemo;

  return <>
    <div ref={grid} className="project-grid">
      {projects.filter(project => project.thumbnail).map(project => (
        <article className="project-card" key={project.id} data-project={project.id} aria-labelledby={'project-' + project.id}>
          <ProjectPreview project={project} onOpen={() => open(project.id)} />
          <div className="project-body">
            <div className="project-title">
              <h3 id={'project-' + project.id}>{project.title}</h3>
              {project.id === 'synthi' && <span>{copy.hero.former}</span>}
            </div>
            <p>{project.description}</p>
            <ul className="project-tags" aria-label={copy.projects.techStack}>
              {project.tags?.slice(0, 4).map(tag => <li key={tag}>{tag}</li>)}
            </ul>
            <div className="project-links">
              {project.links?.live && <a href={project.links.live} {...external}>
                {liveLabel(project.id)}<ArrowUpRight size={16} aria-hidden="true" />
              </a>}
              {project.links?.demo && <a href={project.links.demo}>
                {liveLabel(project.id)}<ArrowRight size={16} aria-hidden="true" />
              </a>}
              {project.links?.source && <a href={project.links.source.url} {...external}>
                <Gitlab size={16} aria-hidden="true" />{copy.projects.viewSource}<ArrowUpRight size={15} aria-hidden="true" />
              </a>}
              <button type="button" onPointerEnter={warmDetails} onFocus={warmDetails} onClick={() => open(project.id)} aria-haspopup="dialog">
                {copy.vault.viewDetails}<span className="sr-only"> · {project.title}</span><ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
    <a className="project-more" href="https://gitlab.com/vinipux28" {...external}>{copy.hero.moreCode}<ArrowUpRight size={16} aria-hidden="true" /></a>
    {selected && <ShowcaseDialog
      key={selected.id} item={selected} icon={icons[selected.id]} onClose={close}
      note={selected.id === 'synthi' ? copy.hero.company : undefined}
      descriptionTitle={copy.projects.about} bulletsTitle={copy.projects.features}
      tagsTitle={copy.projects.techStack} primaryLinkLabel={liveLabel(selected.id)}
    />}
  </>;
}
