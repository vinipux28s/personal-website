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
    title: 'Personal Portfolio',
    description: 'Modern portfolio website with real-time features, interactive map, and SignalR collaborative visualization.',
    longDescription: 'A cutting-edge personal portfolio showcasing full-stack development skills with emphasis on real-time collaboration, interactive UI components, and attention to detail. Features a bento grid layout inspired by modern design trends, real-time SignalR integration, and comprehensive project showcases.',
    features: [
      'Interactive Leaflet map with precise geolocation',
      'SignalR real-time collaborative node visualization',
      'Bento grid hero with animated tech stack',
      'Contact modal with multiple channels',
      'System status sidebar with live metrics',
      'CV download functionality',
      'Glassmorphism & particle effects',
      'Docker containerization',
    ],
    icon: 'zap',
    metrics: 'Real-time updates • Sub-100ms latency',
    media: [
      { id: 'portfolio-hero', type: 'image', src: '/projects/portfolio-hero.png', caption: 'Bento grid hero section' },
      { id: 'portfolio-map', type: 'image', src: '/projects/portfolio-map.png', caption: 'Interactive location map' },
    ],
    bullets: [
      'Interactive Leaflet map with precise geolocation',
      'SignalR real-time collaborative node visualization',
      'Bento grid hero with animated tech stack',
      'Contact modal with multiple channels',
      'System status sidebar with live metrics',
      'CV download functionality',
      'Glassmorphism and particle effects',
      'Docker containerization',
    ],
    tags: ['React', 'TypeScript', 'Vite', '.NET 8', 'SignalR', 'PostgreSQL', 'Leaflet', 'Framer Motion', 'TailwindCSS', 'Docker'],
    links: {
      github: 'https://github.com/vinipux28/personal-website',
      live: window.location.origin,
    },
  },
  {
    id: 'synthi',
    title: 'Synthi',
    description: 'An AI-Native collaborative IDE featuring real-time code synchronization and cloud scalability metrics.',
    longDescription: 'Synthi is a next-generation collaborative development environment that brings AI capabilities directly into the coding workflow. Built with performance and scalability in mind, it supports real-time multi-user editing with sub-50ms latency.',
    features: [
      'Real-time collaborative editing',
      'AI-powered code suggestions',
      'Cloud infrastructure scaling',
      'Performance analytics dashboard',
    ],
    icon: 'zap',
    metrics: '99.9% uptime • 50ms latency',
    media: [
      { id: 'synthi-editor', type: 'image', src: '/projects/synthi-1.png', caption: 'Collaborative editor view' },
      { id: 'synthi-ai', type: 'image', src: '/projects/synthi-2.png', caption: 'AI suggestions panel' },
    ],
    bullets: [
      'Real-time collaborative editing',
      'AI-powered code suggestions',
      'Cloud infrastructure scaling',
      'Performance analytics dashboard',
    ],
    tags: ['React', 'TypeScript', '.NET 8', 'SignalR', 'Azure'],
    links: {
      github: 'https://github.com/yourusername/synthi',
      demo: 'https://synthi.demo.com',
    },
  },
  {
    id: 'dotlink',
    title: 'DotLink',
    description: 'Robust enterprise backend API built with Clean Architecture principles and .NET 8 for maximum performance.',
    longDescription: 'DotLink demonstrates enterprise-grade API development patterns including Clean Architecture, CQRS, and comprehensive testing strategies. Designed to handle high-throughput scenarios with intelligent caching.',
    features: [
      'Clean Architecture pattern',
      'RESTful & GraphQL APIs',
      'Advanced caching strategies',
      'Comprehensive test coverage',
    ],
    icon: 'database',
    metrics: '10k+ requests/sec',
    media: [
      { id: 'dotlink-architecture', type: 'image', src: '/projects/dotlink-1.png', caption: 'Architecture diagram' },
    ],
    bullets: [
      'Clean Architecture pattern',
      'RESTful and GraphQL APIs',
      'Advanced caching strategies',
      'Comprehensive test coverage',
    ],
    tags: ['.NET 8', 'PostgreSQL', 'Redis', 'Docker', 'Kubernetes'],
    links: {
      github: 'https://github.com/yourusername/dotlink',
    },
  },
  {
    id: 'hivemind',
    title: 'The HiveMind',
    description: 'AI-powered roadmap generator leveraging OpenAI APIs to create intelligent project planning solutions.',
    longDescription: 'HiveMind uses advanced NLP and machine learning to understand project requirements and automatically generate comprehensive development roadmaps with realistic timelines and resource allocation.',
    features: [
      'OpenAI GPT-4 integration',
      'Automated task breakdown',
      'Smart dependency mapping',
      'Natural language processing',
    ],
    icon: 'brain',
    metrics: '95% accuracy rate',
    media: [
      { id: 'hivemind-roadmap', type: 'image', src: '/projects/hivemind-1.png', caption: 'Roadmap generation interface' },
      { id: 'hivemind-demo', type: 'video', src: '/projects/hivemind-demo.mp4', thumbnail: '/projects/hivemind-thumb.png', caption: 'Demo walkthrough' },
    ],
    bullets: [
      'OpenAI GPT-4 integration',
      'Automated task breakdown',
      'Smart dependency mapping',
      'Natural language processing',
    ],
    tags: ['Python', 'FastAPI', 'OpenAI', 'React', 'TailwindCSS'],
    links: {
      demo: 'https://hivemind.demo.com',
      github: 'https://github.com/yourusername/hivemind',
    },
  },
];
