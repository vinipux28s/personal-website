import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Zap, Database, Brain, X, ChevronLeft, ChevronRight, Play, ExternalLink, Github } from 'lucide-react';

// Hook to get responsive card dimensions
function useCardDimensions() {
  const [dimensions, setDimensions] = useState({
    cardWidth: 350,
    gap: 24,
    total: 374
  });

  useEffect(() => {
    const updateDimensions = () => {
      const width = window.innerWidth;
      if (width < 640) {
        setDimensions({ cardWidth: 280, gap: 16, total: 296 });
      } else if (width < 768) {
        setDimensions({ cardWidth: 320, gap: 20, total: 340 });
      } else {
        setDimensions({ cardWidth: 350, gap: 24, total: 374 });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  return dimensions;
}

interface ProjectMedia {
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  caption?: string;
}

interface ProjectData {
  id: string;
  title: string;
  description: string;
  longDescription?: string;
  features: string[];
  icon: 'zap' | 'database' | 'brain';
  metrics?: string;
  media?: ProjectMedia[];
  techStack?: string[];
  links?: {
    demo?: string;
    github?: string;
    live?: string;
  };
}

const iconMap = {
  zap: Zap,
  database: Database,
  brain: Brain,
};

// Sample project data - can be moved to API/config later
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
    techStack: ['React', 'TypeScript', 'Vite', '.NET 8', 'SignalR', 'PostgreSQL', 'Leaflet', 'Framer Motion', 'TailwindCSS', 'Docker'],
    media: [
      { type: 'image', url: '/projects/portfolio-hero.png', caption: 'Bento grid hero section' },
      { type: 'image', url: '/projects/portfolio-map.png', caption: 'Interactive location map' },
    ],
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
    techStack: ['React', 'TypeScript', '.NET 8', 'SignalR', 'Azure'],
    media: [
      { type: 'image', url: '/projects/synthi-1.png', caption: 'Collaborative editor view' },
      { type: 'image', url: '/projects/synthi-2.png', caption: 'AI suggestions panel' },
    ],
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
    techStack: ['.NET 8', 'PostgreSQL', 'Redis', 'Docker', 'Kubernetes'],
    media: [
      { type: 'image', url: '/projects/dotlink-1.png', caption: 'Architecture diagram' },
    ],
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
    techStack: ['Python', 'FastAPI', 'OpenAI', 'React', 'TailwindCSS'],
    media: [
      { type: 'image', url: '/projects/hivemind-1.png', caption: 'Roadmap generation interface' },
      { type: 'video', url: '/projects/hivemind-demo.mp4', thumbnail: '/projects/hivemind-thumb.png', caption: 'Demo walkthrough' },
    ],
    links: {
      demo: 'https://hivemind.demo.com',
      github: 'https://github.com/yourusername/hivemind',
    },
  },
];

// Hook to manage query params
function useProjectQueryParam() {
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('project');
    if (id) setProjectId(id);
  }, []);

  const updateQueryParam = (id: string | null) => {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set('project', id);
    } else {
      url.searchParams.delete('project');
    }
    window.history.pushState({}, '', url.toString());
    setProjectId(id);
  };

  return { projectId, setProjectId: updateQueryParam };
}

// Project Card Component
function ProjectCardEnhanced({ project, onClick }: { project: ProjectData; onClick: () => void }) {
  const Icon = iconMap[project.icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
      className="group relative cursor-pointer w-[280px] sm:w-[320px] md:w-[350px] shrink-0"
      onClick={onClick}
    >
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_30px_rgba(0,112,243,0.15)]">
        {/* Preview image if available */}
        {project.media && project.media.length > 0 && (
          <div className="mb-4 -mx-2 -mt-2 h-32 overflow-hidden rounded-lg bg-white/5">
            <div className="h-full w-full bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10 flex items-center justify-center">
              <span className="text-gray-500 text-sm">Preview</span>
            </div>
          </div>
        )}
        
        {/* Glassmorphism overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        
        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
              <Icon className="h-5 w-5 text-[#0070f3]" />
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 45 }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 transition-colors group-hover:bg-[#0070f3]/20"
            >
              <ArrowUpRight className="h-4 w-4 text-gray-400 group-hover:text-[#0070f3]" />
            </motion.div>
          </div>

          <h3 className="mb-2 text-white text-lg">{project.title}</h3>
          <p className="mb-4 text-gray-400 leading-relaxed line-clamp-2 text-sm">
            {project.description}
          </p>

          <div className="space-y-1.5 mb-4">
            {project.features.slice(0, 2).map((feature, index) => (
              <div key={index} className="flex items-center gap-2 text-gray-500">
                <div className="h-1 w-1 rounded-full bg-[#0070f3]" />
                <span className="text-xs">{feature}</span>
              </div>
            ))}
            {project.features.length > 2 && (
              <span className="text-xs text-gray-600">+{project.features.length - 2} more</span>
            )}
          </div>

          {project.metrics && (
            <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
              <div className="text-xs text-gray-500 mb-1">Performance</div>
              <div className="text-[#0070f3] text-sm">{project.metrics}</div>
            </div>
          )}
        </div>

        {/* Glow effect */}
        <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#0070f3]/20 blur-[80px] opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </motion.div>
  );
}

// Media Viewer Component
function MediaViewer({ media, currentIndex, onIndexChange }: { 
  media: ProjectMedia[]; 
  currentIndex: number; 
  onIndexChange: (index: number) => void;
}) {
  const current = media[currentIndex];

  return (
    <div className="relative">
      <div className="relative aspect-video bg-black/50 rounded-lg overflow-hidden">
        {current.type === 'image' ? (
          <div className="h-full w-full bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10 flex items-center justify-center">
            <span className="text-gray-400">{current.caption || 'Project screenshot'}</span>
          </div>
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#0070f3]/20 to-[#00c3ff]/10 flex items-center justify-center">
            <Play className="h-16 w-16 text-[#0070f3]" />
          </div>
        )}

        {/* Arrow buttons positioned within the media container */}
        {media.length > 1 && (
          <>
            <button
              onClick={() => onIndexChange((currentIndex - 1 + media.length) % media.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-all z-10"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => onIndexChange((currentIndex + 1) % media.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-all z-10"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {media.map((_, idx) => (
            <button
              key={idx}
              onClick={() => onIndexChange(idx)}
              className={`h-2 w-2 rounded-full transition-colors ${
                idx === currentIndex ? 'bg-[#0070f3]' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      )}

      {current.caption && (
        <p className="text-center text-sm text-gray-500 mt-2">{current.caption}</p>
      )}
    </div>
  );
}

// Project Detail Modal
function ProjectDetailModal({ project, onClose }: { project: ProjectData; onClose: () => void }) {
  const [mediaIndex, setMediaIndex] = useState(0);
  const Icon = iconMap[project.icon];

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0a0f] p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#0070f3]/10 ring-1 ring-[#0070f3]/20">
            <Icon className="h-7 w-7 text-[#0070f3]" />
          </div>
          <div>
            <h2 className="text-2xl text-white font-semibold">{project.title}</h2>
            {project.metrics && (
              <p className="text-[#0070f3] text-sm">{project.metrics}</p>
            )}
          </div>
        </div>

        {/* Media viewer */}
        {project.media && project.media.length > 0 && (
          <div className="mb-8">
            <MediaViewer 
              media={project.media} 
              currentIndex={mediaIndex}
              onIndexChange={setMediaIndex}
            />
          </div>
        )}

        {/* Description */}
        <div className="mb-8">
          <h3 className="text-white text-lg mb-3">About</h3>
          <p className="text-gray-400 leading-relaxed">
            {project.longDescription || project.description}
          </p>
        </div>

        {/* Features */}
        <div className="mb-8">
          <h3 className="text-white text-lg mb-3">Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {project.features.map((feature, index) => (
              <div key={index} className="flex items-center gap-3 text-gray-400">
                <div className="h-2 w-2 rounded-full bg-[#0070f3]" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tech Stack */}
        {project.techStack && (
          <div className="mb-8">
            <h3 className="text-white text-lg mb-3">Tech Stack</h3>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech, index) => (
                <span
                  key={index}
                  className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm text-gray-400"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Links */}
        {project.links && (
          <div className="flex gap-4">
            {project.links.demo && (
              <a
                href={project.links.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0070f3] text-white hover:bg-[#0060d3]"
              >
                <ExternalLink className="h-4 w-4" />
                Live Demo
              </a>
            )}
            {project.links.github && (
              <a
                href={project.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-gray-400 hover:bg-white/5"
              >
                <Github className="h-4 w-4" />
                View Source
              </a>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// Main Projects Section Component
export function ProjectsSection() {
  const { projectId, setProjectId } = useProjectQueryParam();
  const selectedProject = projectsData.find(p => p.id === projectId);
  const [currentIndex, setCurrentIndex] = useState(1); // Start at 1 for infinite loop
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { cardWidth, total } = useCardDimensions();

  // Create infinite loop by duplicating first and last items
  const infiniteProjects = [
    projectsData[projectsData.length - 1], // Last item at the start
    ...projectsData,
    projectsData[0], // First item at the end
  ];

  // Open modal if URL has project param on mount
  useEffect(() => {
    if (projectId && !selectedProject) {
      setProjectId(null); // Clear invalid project ID
    }
  }, [projectId, selectedProject, setProjectId]);

  const nextProject = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  };

  const prevProject = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev - 1);
  };

  const goToProject = (idx: number) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex(idx + 1); // +1 because of the prepended item
  };

  // Handle infinite loop transitions
  useEffect(() => {
    if (!isTransitioning) return;

    const timer = setTimeout(() => {
      setIsTransitioning(false);
      
      // Jump to real position after animation
      if (currentIndex === 0) {
        setCurrentIndex(projectsData.length);
      } else if (currentIndex === infiniteProjects.length - 1) {
        setCurrentIndex(1);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [currentIndex, isTransitioning, infiniteProjects.length]);

  // Auto-advance carousel every 5 seconds
  useEffect(() => {
    const timer = setInterval(nextProject, 5000);
    return () => clearInterval(timer);
  }, [isTransitioning]);

  // Get actual project index for indicators
  const getActualIndex = () => {
    if (currentIndex === 0) return projectsData.length - 1;
    if (currentIndex === infiniteProjects.length - 1) return 0;
    return currentIndex - 1;
  };

  return (
    <>
      <div className="relative">
        {/* Carousel navigation */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex gap-2">
            {projectsData.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToProject(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === getActualIndex() ? 'w-8 bg-[#0070f3]' : 'w-2 bg-white/20'
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={prevProject}
              className="p-2 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white transition-all"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={nextProject}
              className="p-2 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white transition-all"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Carousel container */}
        <div className="relative overflow-hidden px-2 sm:px-4 py-6 sm:py-8">
          <motion.div
            className="flex gap-3 sm:gap-4 md:gap-6"
            animate={{ 
              x: `calc(50% - ${(currentIndex * total)}px - ${cardWidth / 2}px)` 
            }}
            transition={isTransitioning ? { type: "spring", stiffness: 300, damping: 30 } : { duration: 0 }}
            style={{
              willChange: 'transform'
            }}
          >
            {infiniteProjects.map((project, idx) => {
              // Calculate project number (1-based)
              let projectNumber = idx;
              if (idx === 0) projectNumber = projectsData.length;
              else if (idx === infiniteProjects.length - 1) projectNumber = 1;
              
              // Determine if this is the center card
              const isCenter = idx === currentIndex;
              const distance = Math.abs(idx - currentIndex);
              
              return (
                <motion.div
                  key={`${project.id}-${idx}`}
                  className="flex-shrink-0"
                  style={{ width: '350px' }}
                  animate={{
                    scale: isCenter ? 1.05 : 0.92,
                    opacity: distance > 1 ? 0.3 : isCenter ? 1 : 0.7,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="relative">
                    <div className="absolute -top-3 -left-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#0070f3] text-white text-sm font-bold shadow-lg">
                      {projectNumber}
                    </div>
                    <ProjectCardEnhanced
                      project={project}
                      onClick={() => setProjectId(project.id)}
                    />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ProjectDetailModal
            project={selectedProject}
            onClose={() => setProjectId(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
