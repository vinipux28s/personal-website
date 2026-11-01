import type { ShowcaseItem } from '../showcase/showcase-types';

export interface ProjectData extends ShowcaseItem {
  id: string;
  title: string;
  description: string;
  features: string[];
  icon: 'zap' | 'database' | 'brain';
}

export const projectsData: ProjectData[] = [
  {
    id: 'personal-website',
    title: 'Portfolio Website',
    description:
      'A public personal website that doubles as a real-time command center for portfolio content, GitHub/GitLab activity, workout data, task sync, visitor feedback, and self-hosted observability.',
    longDescription:
      'Logic Command Center turns a portfolio into a live product instead of a static brochure. It combines a React SPA, an ASP.NET Core API, PostgreSQL persistence, SignalR hubs, SSE notifications, and background sync workers for GitHub/GitLab, Hevy, and Notion into one cohesive personal operating system. I also connected all of my projects to self-hosted Umami for user activity tracking, with self-hosted Beszel and GoAccess covering host, container, and traffic observability.',
    features: [
      'Real-time dashboard for GitHub/GitLab, workouts, and task metrics',
      'GitHub-style issue tracker and guestbook with labels, reactions, and replies',
      'Live notifications over SSE plus SignalR-powered updates',
      'GitHub and Google OAuth with JWT sessions',
      'Self-hosted Umami, Beszel, and GoAccess across project activity and operations',
      'Interactive map, project showcase, achievements, and CV download',
      'Manual sync pipeline with cooldowns and cached snapshots',
    ],
    icon: 'zap',
    metrics: 'Mobile PageSpeed: Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100 · Agentic 3/3 · /en/ · Nov 2026',
    media: [
      { id: 'portfolio-1', type: 'image', src: '/portfolio_screenshot.png', caption: 'Portfolio landing experience' },
      { id: 'portfolio-2', type: 'image', src: '/portfolio_screenshot2.png', caption: 'Project and dashboard sections' },
      { id: 'portfolio-3', type: 'image', src: '/portfolio_screenshot3.png', caption: 'Live status and system surfaces' },
      { id: 'portfolio-4', type: 'image', src: '/portfolio_screenshot4.png', caption: 'Projects and featured work' },
      { id: 'portfolio-5', type: 'image', src: '/portfolio_screenshot5.png', caption: 'Additional portfolio detail view' },
      { id: 'portfolio-umami', type: 'image', src: '/portfolio_pic1.png', caption: 'Self-hosted Umami portfolio analytics' },
      { id: 'portfolio-beszel', type: 'image', src: '/portfolio_pic2.png', caption: 'Self-hosted Beszel host and container monitoring' },
      { id: 'portfolio-goaccess', type: 'image', src: '/portfolio_pic3.png', caption: 'Self-hosted GoAccess traffic analytics' },
    ],
    bullets: [
      'Hybrid real-time architecture using both SignalR and SSE',
      'Background sync workers for GitHub/GitLab, Hevy, and Notion with deduplication and cache-first reads',
      'Custom issue system with nested replies, reactions, labels, projects, and timeline history',
      'Self-hosted Umami tracks user activity across my projects, while Beszel and GoAccess cover server health and traffic logs',
      'Rate-limited sync triggers, startup migrations, OAuth flows, and containerized deployment',
      '170 tracked files, 58 frontend source files, and 40 backend C# files',
    ],
    tags: ['React', 'TypeScript', '.NET', 'ASP.NET Core', 'PostgreSQL', 'SignalR', 'SSE', 'OAuth', 'Docker', 'GitHub Actions', 'Umami', 'Beszel', 'GoAccess'],
    links: {
      audit: 'https://pagespeed.web.dev/analysis/https-oleksandr-vinichenko-xyz-en/x9c8dz3ur5?form_factor=mobile',
      source: { url: 'https://gitlab.com/vinipux28/personal-website', provider: 'gitlab' },
      live: 'https://oleksandr-vinichenko.xyz',
    },
  },
  {
    id: 'synthi',
    title: 'Synthi IDE / Vectant',
    description:
      'Ex-co-founder role on a browser-based AI IDE combining real-time collaboration, remote workspaces, and WebRTC-powered hot reload for native and web projects.',
    longDescription:
      'Synthi, now Vectant, is a browser IDE built around low-latency developer workflows. I contributed to it as an ex-co-founder and am no longer an active contributor. The product combines a Next.js editor shell, Node collaboration and workspace orchestration, Rust-powered runtime and hot-reload services over WebRTC, and a FastAPI AI engine for code intelligence, repair, and retrieval-backed assistance.',
    features: [
      'Monaco-based browser IDE with workspace management',
      'Real-time multiplayer editing with Yjs and shared presence',
      'Remote terminal, git operations, repo caching, and workspace pod spawning',
      'WebRTC-based compile and run pipeline for native workloads',
      'AI-assisted analysis, structured suggestions, streaming fixes, and runtime healing',
      'VS Code server and extension-host bridge for richer tooling',
    ],
    icon: 'zap',
    metrics: '204k+ LOC - 2,289 commits - 50-200ms documented HMR path',
    media: [
      { id: 'synthi-1', type: 'image', src: '/image1.png', caption: 'IDE shell and workspace view' },
      { id: 'synthi-2', type: 'image', src: '/image2.png', caption: 'Editor and collaboration surface' },
      { id: 'synthi-3', type: 'image', src: '/image3.png', caption: 'AI and runtime tooling' },
      { id: 'synthi-4', type: 'image', src: '/image4.png', caption: 'Remote workspace workflow' },
      { id: 'synthi-5', type: 'image', src: '/image5.png', caption: 'Project and execution state' },
      { id: 'synthi-6', type: 'image', src: '/image6.png', caption: 'Additional IDE interface detail' },
      { id: 'synthi-7', type: 'image', src: '/image7.png', caption: 'Current product visual state' },
    ],
    bullets: [
      'Role on this project: ex-co-founder',
      'Current status: not an active contributor anymore',
      'Next.js 15 and React 19 frontend with Monaco, Redux, and Tailwind',
      'Node.js collaboration server coordinating sessions, files, terminals, and pods',
      'Rust HMR system handling incremental compilation, state migration, and runner supervision',
      'FastAPI AI stack for retrieval, code intelligence, runtime repair, and validation',
      'Infra spanning Kubernetes, Cloud Run, GCS, Y-Sweet, Redis, LevelDB, and Postgres',
      'Current public product reference is vectant.dev',
    ],
    tags: ['Next.js', 'React', 'Monaco', 'Node.js', 'Rust', 'FastAPI', 'WebRTC', 'Kubernetes', 'Cloud Run', 'AI IDE'],
    links: {
      demo: 'https://vectant.dev',
    },
  },
  {
    id: 'motion',
    title: 'Motion',
    description:
      'A local-first, CRDT-powered Notion-style workspace app with offline editing, real-time sync, and built-in AI writing tools.',
    longDescription:
      'Motion is a desktop-first workspace application built with Tauri. It combines a TipTap-based block editor, on-device SQLite persistence, Yjs CRDT documents, optional SignalR sync, and an ASP.NET Core backend to keep editing fast locally while still supporting collaboration, media workflows, and AI-assisted writing.',
    features: [
      'Block-based rich text editor with custom nodes for media, embeds, math, comments, and synced content',
      'Local-first page editing with Yjs persistence to SQLite',
      'Optional real-time remote sync over SignalR with queued offline recovery',
      'Nested pages, breadcrumbs, tabs, command palette, recents, and keyboard shortcuts',
      'Export flows for plain text, HTML, Markdown, and print/PDF',
      'S3-style asset upload with paste and drag-and-drop media support',
    ],
    icon: 'brain',
    metrics: '19 custom editor extensions - 150 tracked files - React + Rust + .NET',
    media: [
      { id: 'motion-1', type: 'image', src: '/motion_screenshot.png', caption: 'Motion editor and workspace view' },
      { id: 'motion-2', type: 'image', src: '/motion_screenshot2.png', caption: 'Additional Motion interface detail' },
      { id: 'motion-landing', type: 'image', src: '/motion_pic1.png', caption: 'Motion landing page and product positioning' },
      { id: 'motion-workspace', type: 'image', src: '/motion_pic2.png', caption: 'Motion local-first collaborative workspace preview' },
    ],
    bullets: [
      'React 19, TypeScript, TipTap, Tailwind 4, Zustand, TanStack Query, Framer Motion, and Yjs on the frontend',
      'Tauri 2 and Rust bridge local desktop capabilities to a local SQLite data store',
      'ASP.NET Core 8 Minimal API and SignalR support remote workspace and sync services',
      'Remote PostgreSQL backs server state while local SQLite keeps editing fast offline',
      'The hardest engineering area is the local-first CRDT sync model from editor state to local persistence to remote reconciliation',
      'Public source is available at vinipux28/motion',
    ],
    tags: ['React', 'TypeScript', 'Tauri', 'Rust', 'ASP.NET Core', 'SignalR', 'Yjs', 'CRDT', 'SQLite', 'PostgreSQL', 'TipTap', 'Local-First'],
    links: {
      source: { url: 'https://gitlab.com/vinipux28/motion', provider: 'gitlab' },
      live: 'https://motion.oleksandr-vinichenko.xyz',
    },
  },
  {
    id: 'dotlink',
    title: 'DotLink',
    description:
      'A full-stack social platform for developer communities, combining personalized feeds, real-time messaging, community spaces, and AI-assisted post analysis.',
    longDescription:
      'DotLink is a broad social product for developers rather than a narrow CRUD app. It uses a layered .NET backend with CQRS, validation, background processing, caching, and SignalR, paired with a separate React frontend for feed, profile, messaging, community, and moderation workflows.',
    features: [
      'Personalized and public feeds with trending posts and tags',
      'JWT auth, password reset, and two-factor authentication',
      'Rich user profiles with onboarding, followers, skills, and links',
      'Real-time direct messaging, live activity, and notifications via SignalR',
      'Community creation, discovery, trending communities, and join flows',
      'Post publishing with media upload, voting, comments, and threaded replies',
    ],
    icon: 'database',
    metrics: '446 commits - 335 tracked files - 4-layer backend + React frontend',
    media: [
      { id: 'dotlink-1', type: 'image', src: '/dotlink_screenshot.png', caption: 'DotLink main application surface' },
      { id: 'dotlink-2', type: 'image', src: '/dotlink_screenshot2.png', caption: 'Additional DotLink workflow view' },
    ],
    bullets: [
      'ASP.NET Core 8 backend with MediatR, FluentValidation, Serilog, and SignalR',
      'Layered architecture across API, Application, Domain, and Infrastructure',
      'PostgreSQL with EF Core, Redis caching, Hangfire jobs, and Docker Compose infra',
      'Flexible file storage abstraction supporting local storage and Cloudinary',
      'AI-assisted post analysis via a Groq-backed service',
      'No production traffic metrics were available in the repo, but engineering scope is substantial',
    ],
    tags: ['React', 'TypeScript', 'ASP.NET Core', '.NET 8', 'PostgreSQL', 'EF Core', 'SignalR', 'Redis', 'Hangfire', 'CQRS'],
    links: {
      source: { url: 'https://github.com/vinipux28/DotLink', provider: 'github' },
    },
  },
  {
    id: 'atomity-frontend-challenge',
    title: 'Atomity Frontend Challenge',
    description:
      'A polished, animated single-section recreation of Atomity\'s cost-allocation drilldown flow, built as a focused frontend engineering exercise.',
    longDescription:
      'This project demonstrates how a cloud-optimization UI can move from high-level cost allocation into product-level and metric-level investigation without losing clarity, responsiveness, or motion quality. I built the hierarchy and motion system from scratch in a single section, with shared-layout drilldowns, staged count-up animation, responsive card/table/chart behavior, and explicit loading, error, and success states. The code-quality constraints from the brief were implemented directly: self-built components only, no pre-made UI library, token-driven styling, reusable structure, caching, and prefers-reduced-motion support.',
    features: [
      'Animated scroll-triggered section',
      'Category-to-product-to-metric drilldown',
      '7D, 30D, and 90D range controls',
      'Cached async API loading states',
      'Dark/light theme toggle',
      'Accessible keyboard-friendly interactions',
    ],
    icon: 'zap',
    metrics: '4 hours focused build - 17 commits - 17 source files',
    media: [
      { id: 'atomity-1', type: 'image', src: '/atomity_scrn.png', caption: 'Atomity cost-allocation drilldown surface' },
      { id: 'atomity-2', type: 'image', src: '/atomity_scrn1.png', caption: 'Atomity responsive drilldown and metrics view' },
    ],
    bullets: [
      'Solo implementation with 100% ownership of interaction design, components, data fetching, animation, layout, docs, and deployment',
      'Next.js 16 frontend with React 19, TypeScript, Tailwind CSS, Framer Motion, and TanStack Query',
      'DummyJSON public API data transformed into a three-level allocation model with cached loading states',
      'Vercel deployment with localStorage-based theme persistence and no backend or database',
      'Accessible, responsive behavior across desktop, tablet, and mobile with reduced-motion support',
      'Public demo and source were completed in about 4 hours of focused work',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'TanStack Query', 'Responsive Design', 'Accessibility', 'Public API', 'Dark Mode'],
    links: {
      source: { url: 'https://github.com/vinipux28/atomity-technical-task', provider: 'github' },
      live: 'https://atomity-technical-task.vercel.app/',
    },
  },
  {
    id: 'hivemind',
    title: 'HiveMind: Connect. Conquer. Thrive.',
    description:
      'An AI-assisted social productivity app that turns personal goals into gamified milestones, quests, and verifiable real-world progress.',
    longDescription:
      'HiveMind was built as a hackathon project in two days, but the architecture already spans a Next.js app, PostgreSQL with Prisma, and two FastAPI services. It combines roadmap generation, task verification, social features, progression systems, and direct messaging into one coherent prototype.',
    features: [
      'AI roadmap generation from user profile and current goals',
      'Manual goal management with milestones, quests, and tasks',
      'XP, leveling, and recent activity tracking',
      'AI-based task verification from uploaded proof images and notes',
      'Community discovery and follow system',
      'Direct messaging with image attachments',
    ],
    icon: 'brain',
    metrics: '40 commits - 110 tracked files - 3-service hackathon architecture',
    media: [
      { id: 'hivemind-screen', type: 'image', src: '/hivemind_screenshot.png', caption: 'HiveMind application screenshot' },
      { id: 'hivemind-demo', type: 'video', src: '/demoaudiodadas.mp4', caption: 'Hackathon demo video' },
    ],
    bullets: [
      'Next.js full-stack app with React 19, TypeScript, Tailwind, shadcn/ui, and NextAuth',
      'FastAPI services for roadmap analysis and image-based task verification',
      'Prisma and PostgreSQL for app data, with SQLite used in the AI companion service',
      'Cloudinary-backed proof upload flow feeding the verifier pipeline',
      'Built in 2 days with 5 contributors in git history, including 35 commits attributed to you',
      'Strong example of turning an LLM-heavy concept into a working multi-service prototype quickly',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'FastAPI', 'Prisma', 'PostgreSQL', 'Groq', 'LLM', 'Computer Vision', 'Gamification'],
    links: {
      source: { url: 'https://github.com/vinipux28/The-HiveMind', provider: 'github' },
    },
  },
];
