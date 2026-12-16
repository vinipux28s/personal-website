import { mobilePageSpeedUrl } from '../../../site';
import type { ShowcaseItem, ShowcaseMedia } from '../showcase/showcase-types';
import type { SiteLocale } from '../../../i18n/site-copy';
import { projectCopy } from '../../../i18n/data/projects';

const image = (src: string): ShowcaseMedia => ({ id: src, type: 'image', src: '/' + src });
const video = (src: string, thumbnail?: string): ShowcaseMedia => ({ id: src, type: 'video', src: '/' + src, thumbnail });
const source = (path: string) => ({ url: 'https://gitlab.com/vinipux28/' + path, provider: 'gitlab' as const });

type Project = {
  title: string;
  thumbnail?: string;
  media?: ShowcaseMedia[];
  tags: string[];
  links?: ShowcaseItem['links'];
};

// The last two records remain reachable from shared URLs and assistant replies.
const projects = {
  motion: {
    title: 'Motion',
    thumbnail: '/projects/motion.webp',
    tags: ['Tauri', 'Rust', 'Yjs', 'SQLite', 'React', 'ASP.NET Core', 'Hocuspocus'],
    media: [image('projects/motion-guest.webp'), image('motion_screenshot.png'), image('motion_screenshot2.png')],
    links: { live: import.meta.env?.VITE_MOTION_GUEST_URL || 'https://motion.oleksandr-vinichenko.com/?guest=1', source: source('motion') },
  },
  'sentinel-gate': {
    title: 'Sentinel Gate',
    thumbnail: '/projects/sentinel-gate.webp',
    tags: ['C#', '.NET 10', 'NuGet', 'Docker'],
    media: [image('projects/sentinel-gate.webp'), image('projects/sentinel-circuit.webp')],
    links: {
      live: 'https://sentinel-gate.oleksandr-vinichenko.com/',
      nuget: 'https://www.nuget.org/packages/Limiter.Core/0.1.0',
      source: source('sentinel-gate'),
    },
  },
  'autonomous-driving-car': {
    title: 'AUTOCAR #009',
    thumbnail: '/projects/autocar.webp',
    tags: ['OpenCV', 'Python', 'Raspberry Pi', 'OpenSCAD'],
    media: [
      video('autocar_sim_demo.mp4', '/autocar_viewport.webp'),
      image('autocar_hero.webp'),
      video('autocar_showcase_demo.mp4', '/autocar_hero.webp'),
      image('autocar_viewport.webp'),
      image('autocar_cad_exploded.webp'),
      image('autocar_telemetry.png'),
    ],
    links: { live: 'https://autonomous-car.oleksandr-vinichenko.com/', source: source('autonomous-car') },
  },
  synthi: {
    title: 'Synthi IDE / Vectant',
    thumbnail: '/projects/synthi.webp',
    tags: ['Monaco', 'WebRTC', 'Yjs', 'Rust', 'Node.js', 'Next.js'],
    media: [image('image1.png'), image('image2.png'), image('image4.png'), image('image7.png')],
  },
  dotlink: {
    title: 'DotLink',
    thumbnail: '/projects/dotlink.webp',
    tags: ['ASP.NET Core', 'React', 'SignalR', 'PostgreSQL', 'Redis', 'Hangfire'],
    media: [image('projects/dotlink.webp'), image('dotlink_screenshot2.png'), image('dotlink_screenshot.png')],
    links: { demo: '/demo/dotlink', source: source('dotlink') },
  },
  'atomity-frontend-challenge': {
    title: 'Atomity Frontend Challenge',
    thumbnail: '/projects/atomity.webp',
    tags: ['Next.js', 'TypeScript', 'TanStack Query', 'Motion'],
    media: [image('atomity_scrn.png'), image('atomity_scrn1.png')],
    links: { live: 'https://atomity-technical-task.vercel.app/', source: source('atomity-technical-task') },
  },
  hivemind: {
    title: 'HiveMind',
    tags: ['Next.js', 'FastAPI', 'Prisma', 'PostgreSQL'],
    media: [image('hivemind_screenshot.png'), video('projects/hivemind-demo.mp4', '/hivemind_screenshot.png')],
    links: { source: source('hivemind') },
  },
  'personal-website': {
    title: 'oleksandr-vinichenko.com',
    tags: ['React', 'TypeScript', 'ASP.NET Core', 'PostgreSQL', 'Docker'],
    links: {
      audit: mobilePageSpeedUrl,
      source: source('personal-website'),
    },
  },
} satisfies Record<string, Project>;

export type ProjectId = keyof typeof projects;
export type ProjectData = ShowcaseItem & { id: ProjectId; thumbnail?: string };

export function getProjectsData(locale: SiteLocale): ProjectData[] {
  return (Object.keys(projects) as ProjectId[]).map(id => {
    const project: Project = projects[id];
    const { captions, ...text } = projectCopy[locale][id];
    return {
      id, ...project, ...text,
      media: project.media?.map((item, index) => ({ ...item, caption: captions[index] })),
    };
  });
}
