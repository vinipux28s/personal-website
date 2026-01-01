import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ReactNode } from 'react';
import { 
  Activity, X, ChevronLeft, Layers, Code2, RefreshCw, Dumbbell, Trophy, Clock, 
  Flame, Target, GitCommit, Github, CheckCircle2, XCircle, Loader2, 
  GitPullRequest, AlertCircle, MessageSquare, Bug, Heart, ExternalLink,
  Zap
} from 'lucide-react';
import { StatusBar } from './DashboardWidgets';
import { useSystemStatus, NAVIGATE_TO_SECTION_EVENT } from '../hooks/useSystemStatus';
import type { BuildStatus, RecentActivity, ContributionDay, NavigateToSectionDetail } from '../hooks/useSystemStatus';
import { apiConfig } from '../api/config';
import { formatDistanceToNow } from 'date-fns';
import {
  useFloating,
  autoUpdate,
  offset,
  flip,
  shift,
  useHover,
  useFocus,
  useDismiss,
  useRole,
  useInteractions,
  FloatingPortal,
} from '@floating-ui/react';

// Production-ready Tooltip with Floating UI
function Tooltip({ 
  children, 
  content, 
  className = "inline-block" 
}: { 
  children: ReactNode; 
  content: string; 
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const { refs, floatingStyles, context, placement } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    placement: 'top',
    // Auto-update position on scroll/resize
    whileElementsMounted: autoUpdate,
    middleware: [
      // 8px offset from trigger
      offset(8),
      // Flip to bottom if not enough space on top
      flip({ fallbackPlacements: ['bottom', 'left', 'right'] }),
      // Shift horizontally to stay in viewport
      shift({ padding: 8 }),
    ],
  });

  // Hover interaction - hide immediately on mouseleave
  const hover = useHover(context, { 
    move: false,
    delay: { open: 0, close: 0 }
  });
  
  // Focus interaction for accessibility
  const focus = useFocus(context);
  
  // Dismiss on Escape key, scroll, or outside interaction
  const dismiss = useDismiss(context, {
    escapeKey: true,
    ancestorScroll: true,
  });
  
  // ARIA role for accessibility
  const role = useRole(context, { role: 'tooltip' });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
    role,
  ]);

  // Determine arrow direction based on placement
  const arrowDirection = placement.startsWith('bottom') ? 'top' : 'bottom';

  return (
    <>
      <div
        ref={refs.setReference}
        className={className}
        {...getReferenceProps()}
      >
        {children}
      </div>
      {isOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            className="z-[9999]"
            {...getFloatingProps()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="px-3 py-2 text-xs text-white bg-gray-900 rounded-lg shadow-xl border border-white/20 pointer-events-none"
            >
              <span className="block max-w-[280px] break-words">{content}</span>
              {/* Arrow indicator */}
              <div 
                className={`absolute left-1/2 -translate-x-1/2 border-4 border-transparent ${
                  arrowDirection === 'bottom' 
                    ? 'top-full border-t-gray-900' 
                    : 'bottom-full border-b-gray-900'
                }`} 
              />
            </motion.div>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

// Empty state component
function EmptyState({ icon: Icon, message }: { icon: typeof Activity; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-4 text-gray-500">
      <Icon className="h-6 w-6 mb-2 opacity-50" />
      <p className="text-xs text-center">{message}</p>
    </div>
  );
}

// Error banner
function ErrorBanner({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center gap-2"
    >
      <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
      <p className="text-xs text-red-400">{message}</p>
    </motion.div>
  );
}

// Coding streak calendar (mini heatmap)
function StreakCalendar({ contributions }: { contributions: ContributionDay[] }) {
  if (!contributions || contributions.length === 0) {
    return <EmptyState icon={Code2} message="No contribution data yet. Time to write some code! 🚀" />;
  }

  const maxCount = Math.max(...contributions.map(d => d.count), 1);
  
  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-white/5';
    const ratio = count / maxCount;
    if (ratio > 0.75) return 'bg-emerald-400';
    if (ratio > 0.5) return 'bg-emerald-500/70';
    if (ratio > 0.25) return 'bg-emerald-600/50';
    return 'bg-emerald-700/30';
  };

  // Take last 21 days (3 rows of 7)
  const days = contributions.slice(-21);
  // Pad to 21 if needed
  while (days.length < 21) {
    days.unshift({ date: '', count: 0 });
  }

  return (
    <div className="flex justify-center">
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day, idx) => (
          <Tooltip 
            key={idx} 
            content={day.date ? `${new Date(day.date).toLocaleDateString()}: ${day.count} contributions` : 'No data'}
          >
            <div 
              className={`w-5 h-5 rounded-sm ${getIntensity(day.count)} transition-colors cursor-pointer hover:ring-1 hover:ring-white/30`}
            />
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

// Build status indicator
function BuildStatusCard({ build }: { build: BuildStatus }) {
  const statusConfig: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; animate?: boolean }> = {
    success: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    failure: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
    pending: { icon: Loader2, color: 'text-yellow-400', bg: 'bg-yellow-400/10', animate: true },
    in_progress: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-400/10', animate: true },
  };

  const config = statusConfig[build.status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <a 
      href={build.url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group"
    >
      <Icon className={`h-4 w-4 ${config.color} ${config.animate ? 'animate-spin' : ''}`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white truncate">{build.repository}</p>
        <p className="text-[10px] text-gray-500 truncate">{build.branch}</p>
      </div>
      <ExternalLink className="h-3 w-3 text-gray-600 group-hover:text-gray-400" />
    </a>
  );
}

// Activity item
function ActivityItem({ activity }: { activity: RecentActivity }) {
  const typeConfig = {
    commit: { icon: GitCommit, color: 'text-[#0070f3]' },
    pr_opened: { icon: GitPullRequest, color: 'text-purple-400' },
    pr_merged: { icon: GitPullRequest, color: 'text-emerald-400' },
    issue_opened: { icon: AlertCircle, color: 'text-yellow-400' },
    issue_closed: { icon: CheckCircle2, color: 'text-emerald-400' },
  };

  const config = typeConfig[activity.type as keyof typeof typeConfig] || typeConfig.commit;
  const Icon = config.icon;
  
  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'just now';
  };

  return (
    <a 
      href={activity.url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-start gap-2 py-2 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 -mx-2 rounded transition-colors"
    >
      <Icon className={`h-3 w-3 mt-0.5 flex-shrink-0 ${config.color}`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white truncate">{activity.title}</p>
        <p className="text-[10px] text-gray-500">{activity.repository} · {timeAgo(activity.timestamp)}</p>
      </div>
    </a>
  );
}

// Feedback button component
function FeedbackSection({ forceOpen = false }: { forceOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [type, setType] = useState<'feedback' | 'bug' | 'suggestion'>('feedback');
  const [submitted, setSubmitted] = useState(false);

  // Allow external control to open the feedback widget
  useEffect(() => {
    if (forceOpen && !isOpen) {
      setIsOpen(true);
    }
  }, [forceOpen]);

  const placeholders = {
    feedback: "Tell me what you think! Did you love it? Hate it? Feel meh about it? I can handle the truth... probably 😅",
    bug: "Describe the bug... What broke? What did you click? Did you try turning it off and on again? 🐛",
    suggestion: "Got a genius idea? Share it! Even if it's 'add more cat pictures' - I'm listening 🚀"
  };

  const handleSubmit = () => {
    // In a real app, this would send to an API
    console.log('Feedback submitted:', { type, feedback });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setIsOpen(false);
      setFeedback('');
    }, 2000);
  };

  return (
    <div className="border-t border-white/10 pt-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500">Got thoughts?</span>
        <div className="flex gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <MessageSquare className="h-3 w-3" />
            Feedback
          </motion.button>
          <motion.a
            href="https://github.com/vinipux28/personal-website"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Github className="h-3 w-3" />
            Contribute
          </motion.a>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            {submitted ? (
              <div className="flex items-center justify-center gap-2 py-4 text-emerald-400">
                <Heart className="h-4 w-4" />
                <span className="text-sm">Thanks for the feedback!</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  {(['feedback', 'bug', 'suggestion'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setType(t)}
                      className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg transition-colors ${
                        type === t 
                          ? 'bg-[#0070f3]/20 text-[#0070f3] border border-[#0070f3]/30' 
                          : 'bg-white/5 text-gray-400 border border-transparent hover:border-white/10'
                      }`}
                    >
                      {t === 'bug' && <Bug className="h-3 w-3" />}
                      {t === 'feedback' && <MessageSquare className="h-3 w-3" />}
                      {t === 'suggestion' && <Target className="h-3 w-3" />}
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder={placeholders[type]}
                  className="w-full h-24 px-3 py-2 text-xs text-white bg-white/5 border border-white/10 rounded-lg resize-none focus:outline-none focus:border-[#0070f3]/50 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10"
                  style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={!feedback.trim()}
                  className="w-full py-2 text-xs font-medium text-white bg-[#0070f3] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#0070f3]/90 transition-colors"
                >
                  Send Feedback
                </motion.button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const SystemStatus = forwardRef<{ toggleSidebar: () => void }>((_props, ref) => {
  // SignalR hook with change detection (sonner toasts handled internally)
  const { status, gtdVelocity, githubDashboard, isConnected, loading, error, lastSynced } = useSystemStatus();
  
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedSection, setHighlightedSection] = useState<'gym' | 'github' | 'gtd' | null>(null);
  const [highlightedElement, setHighlightedElement] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [forceFeedbackOpen, setForceFeedbackOpen] = useState(false);
  const [feedbackGlowing, setFeedbackGlowing] = useState(false);

  // Expose toggleSidebar to parent via ref
  useImperativeHandle(ref, () => ({
    toggleSidebar: () => setIsOpen(prev => !prev),
  }));

  // Navigate to section and highlight specific element
  const navigateToSection = useCallback((section: 'gym' | 'github' | 'gtd' | 'feedback', targetElement?: string) => {
    // Open the panel if not open
    setIsOpen(true);
    
    // Special handling for feedback section
    if (section === 'feedback') {
      setForceFeedbackOpen(true);
      setTimeout(() => setForceFeedbackOpen(false), 100);
      
      // Scroll to feedback section to show both button and input
      setTimeout(() => {
        const feedbackElement = document.querySelector('[data-section="feedback"]');
        if (feedbackElement) {
          // Scroll to show the entire feedback section (button + expanded content)
          feedbackElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          
          // Add glowing effect after scroll completes
          setTimeout(() => {
            setFeedbackGlowing(true);
            setTimeout(() => setFeedbackGlowing(false), 2500);
          }, 800);
        }
      }, 300);
      return;
    }
    
    // Wait for panel to open, then scroll and highlight
    setTimeout(() => {
      // Try to find specific element first, then fall back to section
      const specificElement = targetElement ? document.getElementById(targetElement) : null;
      const sectionElement = document.querySelector(`[data-section="${section}"]`);
      const elementToScroll = specificElement || sectionElement;
      
      if (elementToScroll) {
        elementToScroll.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // If we have a specific element, highlight it; otherwise highlight the section
        if (specificElement && targetElement) {
          setHighlightedElement(targetElement);
          setTimeout(() => setHighlightedElement(null), 2500);
        } else {
          setHighlightedSection(section);
          setTimeout(() => setHighlightedSection(null), 2500);
        }
      }
    }, 300);
  }, []);

  // Listen for navigation events from toast clicks
  useEffect(() => {
    const handleNavigate = (event: Event) => {
      const customEvent = event as CustomEvent<NavigateToSectionDetail>;
      navigateToSection(customEvent.detail.section, customEvent.detail.targetElement);
    };

    window.addEventListener(NAVIGATE_TO_SECTION_EVENT, handleNavigate);
    return () => window.removeEventListener(NAVIGATE_TO_SECTION_EVENT, handleNavigate);
  }, [navigateToSection]);

  // Simple sync trigger
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    
    try {
      await fetch(apiConfig.endpoints.syncTrigger, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources: ['hevy', 'github'] }),
      });
    } catch (err) {
      console.error('Sync trigger failed:', err);
    } finally {
      // Reset after 2 seconds to allow button animation
      setTimeout(() => setIsRefreshing(false), 2000);
    }
  };

  // Computed values from backend data
  const gtd = {
    tasksCompleted: status?.gtd?.tasksCompleted ?? 0,
    totalTasks: status?.gtd?.totalTasks ?? 0,
    velocityPercentage: status?.gtd?.velocityPercentage ? Math.round(status.gtd.velocityPercentage) : 0,
    averageVelocity: gtdVelocity ?? status?.gtd?.averageVelocity ?? 0,
    syncStatus: isConnected ? 'Active' : 'Disconnected',
  };

  const gym = {
    currentStreak: status?.gym?.currentStreak ?? 0,
    recoveryPercentage: status?.gym?.recoveryPercentage ?? 100,
    status: status?.gym?.status ?? 'Unknown',
    totalMinutesThisMonth: status?.gym?.totalMinutesThisMonth ?? 0,
    averageSessionMinutes: status?.gym?.averageSessionMinutes ?? 0,
    recentPRs: status?.gym?.recentPRs ?? [],
  };

  const system = {
    activeProjects: status?.system?.activeProjects ?? 0,
    codeCommits: githubDashboard?.commitStats?.totalCommits ?? status?.system?.codeCommits ?? 0,
    commitTrend: githubDashboard?.commitStats?.trend ?? status?.system?.commitTrend ?? '+0%',
  };

  const codingStreak = githubDashboard?.codingStreak ?? { currentStreak: 0, longestStreak: 0, recentContributions: [] };
  const buildStatuses = githubDashboard?.buildStatuses ?? [];
  const recentActivities = githubDashboard?.recentActivities ?? [];

  // Check if we have any real data
  const hasGtdData = gtd.totalTasks > 0;
  const hasGitHubData = system.codeCommits > 0 || codingStreak.currentStreak > 0;

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.5 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="fixed right-6 top-6 z-40 flex items-center gap-2 rounded-full border border-[#0070f3]/30 bg-[#0a0a0f]/90 px-4 py-3 backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_20px_rgba(0,112,243,0.3)]"
      >
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="h-2 w-2 rounded-full bg-[#0070f3]"
        />
        <span className="text-sm text-white">Live Status</span>
        <Activity className="h-4 w-4 text-[#0070f3]" />
      </motion.button>

      {/* Sidebar Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />

            {/* Sidebar */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 z-50 h-screen w-full max-w-xl overflow-y-auto bg-[#0a0a0f] border-l border-white/10 shadow-2xl scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
            >
              {/* Header */}
              <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0a0a0f]/95 px-6 py-4 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-[#0070f3]" />
                      <h2 className="text-white text-lg font-semibold">Command Center</h2>
                      {loading && <Loader2 className="h-4 w-4 text-gray-500 animate-spin" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Real-time life metrics</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Last synced indicator */}
                    {lastSynced && (
                      <span className="text-[10px] text-gray-500 mr-2">
                        Synced {formatDistanceToNow(lastSynced, { addSuffix: true })}
                      </span>
                    )}
                    <Tooltip content={isRefreshing ? 'Syncing...' : 'Refresh all data'}>
                      <motion.button
                        whileHover={{ scale: isRefreshing ? 1 : 1.1 }}
                        whileTap={{ scale: isRefreshing ? 1 : 0.9 }}
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 
                          ${isRefreshing ? 'text-gray-600 cursor-not-allowed' : 'text-gray-400 hover:text-white'}`}
                        aria-label="Refresh data"
                        aria-busy={isRefreshing}
                      >
                        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                      </motion.button>
                    </Tooltip>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setIsOpen(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Error Banner */}
              {error && <ErrorBanner message={error} />}

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* GitHub Development Section */}
                <section data-section="github">
                  <div className="flex items-center gap-2 mb-3">
                    <Github className="h-4 w-4 text-[#0070f3]" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Development</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">GitHub</span>
                  </div>
                  <div className={`rounded-xl border bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl space-y-4 transition-all duration-500 ${
                    highlightedSection === 'github' 
                      ? 'border-[#0070f3] shadow-[0_0_30px_rgba(0,112,243,0.6)] ring-2 ring-[#0070f3]/50' 
                      : 'border-white/10'
                  }`}>
                    {!hasGitHubData ? (
                      <EmptyState 
                        icon={Code2} 
                        message="GitHub data not available. Check your API token or try again later." 
                      />
                    ) : (
                      <>
                        {/* Commit Stats */}
                        <div className="grid grid-cols-2 gap-4">
                          <Tooltip content="Evidence that I do, in fact, write code sometimes">
                            <div 
                              id="github-commits"
                              className={`p-2 -m-2 rounded-lg transition-all duration-500 ${
                                highlightedElement === 'github-commits' 
                                  ? 'bg-[#0070f3]/20 ring-2 ring-[#0070f3] shadow-[0_0_20px_rgba(0,112,243,0.5)]' 
                                  : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <GitCommit className="h-4 w-4 text-[#0070f3]" />
                                <span className="text-xs text-gray-500">Commits (2w)</span>
                              </div>
                              <p className="text-xl font-bold text-white">{system.codeCommits}</p>
                              <p className={`text-xs ${system.commitTrend.startsWith('+') ? 'text-emerald-400' : 'text-red-400'}`}>
                                {system.commitTrend}
                              </p>
                            </div>
                          </Tooltip>
                          <Tooltip content="Days in a row pretending to be productive">
                            <div 
                              id="github-streak"
                              className={`p-2 -m-2 rounded-lg transition-all duration-500 ${
                                highlightedElement === 'github-streak' 
                                  ? 'bg-orange-400/20 ring-2 ring-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.5)]' 
                                  : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Flame className="h-4 w-4 text-orange-400" />
                                <span className="text-xs text-gray-500">Streak</span>
                              </div>
                              <p className="text-xl font-bold text-white">{codingStreak.currentStreak}d</p>
                              <p className="text-xs text-gray-500">Best: {codingStreak.longestStreak}d</p>
                            </div>
                          </Tooltip>
                        </div>

                        {/* Contribution Calendar */}
                        <div className="pt-3 border-t border-white/5">
                          <div className="flex items-center gap-1 mb-2">
                            <Code2 className="h-3 w-3 text-gray-500" />
                            <span className="text-[10px] text-gray-500 uppercase">Last 3 Weeks</span>
                          </div>
                          <StreakCalendar contributions={codingStreak.recentContributions} />
                        </div>

                        {/* Build Status */}
                        {buildStatuses.length > 0 && (
                          <div className="pt-3 border-t border-white/5">
                            <Tooltip content="Current status of my fragile house of cards">
                              <div className="flex items-center gap-1 mb-2">
                                <Activity className="h-3 w-3 text-gray-500" />
                                <span className="text-[10px] text-gray-500 uppercase">Build Health</span>
                              </div>
                            </Tooltip>
                            <div className="space-y-2">
                              {buildStatuses.slice(0, 3).map((build, idx) => (
                                <BuildStatusCard key={idx} build={build} />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recent Activity */}
                        {recentActivities.length > 0 && (
                          <div 
                            id="github-activity"
                            className={`pt-3 border-t border-white/5 rounded-lg transition-all duration-500 ${
                              highlightedElement === 'github-activity' 
                                ? 'bg-purple-400/10 ring-2 ring-purple-400 shadow-[0_0_20px_rgba(192,132,252,0.5)] p-2 -mx-2' 
                                : ''
                            }`}
                          >
                            <Tooltip content="Evidence I wasn't just reorganizing my terminal themes all week">
                              <div className="flex items-center gap-1 mb-2">
                                <Activity className="h-3 w-3 text-gray-500" />
                                <span className="text-[10px] text-gray-500 uppercase">Recent Activity</span>
                              </div>
                            </Tooltip>
                            <div 
                              className="max-h-40 overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10"
                              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
                            >
                              {recentActivities.slice(0, 5).map((activity, idx) => (
                                <ActivityItem key={idx} activity={activity} />
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </section>

                {/* Productivity Section - Notion (now includes Projects) */}
                <section data-section="gtd">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Productivity</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">Notion</span>
                  </div>
                  <div className={`rounded-xl border bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl transition-all duration-500 ${
                    highlightedSection === 'gtd' 
                      ? 'border-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.6)] ring-2 ring-emerald-400/50' 
                      : 'border-white/10'
                  }`}>
                    {!hasGtdData ? (
                      <EmptyState icon={Target} message="No tasks synced yet." />
                    ) : (
                      <div className="space-y-6">
                        
                        {/* Top Row: Quick Stats */}
                        <div className="grid grid-cols-2 gap-4">
                          <Tooltip content="Me trying to juggle all my projects at once 🤹">
                            <div className="p-3 rounded-lg bg-white/5 border border-white/5 cursor-help">
                              <div className="flex items-center gap-2 mb-1 text-gray-400">
                                <Layers className="h-3.5 w-3.5" />
                                <span className="text-[10px] uppercase font-medium">Active Projects</span>
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-white">{system.activeProjects}</span>
                              </div>
                            </div>
                          </Tooltip>

                          <Tooltip content="How fast I crush tasks. Coffee helps ☕">
                            <div 
                              id="gtd-velocity"
                              className={`p-3 rounded-lg bg-white/5 border transition-all duration-500 cursor-help ${
                                highlightedElement === 'gtd-velocity' 
                                  ? 'border-yellow-400 bg-yellow-400/10 ring-2 ring-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)]' 
                                  : 'border-white/5'
                              }`}
                            >
                               <div className="flex items-center gap-2 mb-1 text-gray-400">
                                <Zap className="h-3.5 w-3.5 text-yellow-400" />
                                <span className="text-[10px] uppercase font-medium">Daily Velocity</span>
                              </div>
                               <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-white">{gtd.averageVelocity.toFixed(1)}</span>
                                <span className="text-xs text-gray-500">tasks/day</span>
                              </div>
                            </div>
                          </Tooltip>
                        </div>

                        {/* Bottom Row: The Big Circle & Detail Stats */}
                        <div className="flex items-center gap-6 pt-2">
                          {/* Circular Progress (Fixed Alignment) */}
                          <Tooltip content="My productivity guilt meter. Must... reach... 100% 😅">
                            <div className="relative flex-shrink-0 cursor-help">
                              <svg className="w-24 h-24 -rotate-90 transform">
                                <circle
                                  cx="48" cy="48" r="38"
                                  stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="none"
                                />
                                <motion.circle
                                  cx="48" cy="48" r="38"
                                  stroke="url(#progressGradient)" strokeWidth="6" fill="none"
                                  strokeDasharray={2 * Math.PI * 38}
                                  strokeDashoffset={2 * Math.PI * 38} // Initial
                                  animate={{ strokeDashoffset: 2 * Math.PI * 38 - (gtd.velocityPercentage / 100) * 2 * Math.PI * 38 }}
                                  transition={{ duration: 1.5, ease: "easeOut" }}
                                  strokeLinecap="round"
                                />
                                <defs>
                                  <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#10b981" />
                                    <stop offset="100%" stopColor="#34d399" />
                                  </linearGradient>
                                </defs>
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-bold text-white tracking-tight">{Math.round(gtd.velocityPercentage)}%</span>
                                <span className="text-[10px] text-gray-500 font-medium uppercase mt-0.5">Done</span>
                              </div>
                            </div>
                          </Tooltip>

                          {/* Task List Details */}
                          <div className="flex-1 space-y-3">
                            <Tooltip content="Tasks I actually finished vs tasks I said I would do 👀" className="block w-full">
                              <div className="cursor-help">
                                 <div className="flex justify-between items-end mb-1">
                                    <span className="text-xs text-gray-400 font-medium">Task Completion</span>
                                    <span className="text-sm font-bold text-white">
                                      {gtd.tasksCompleted} <span className="text-gray-600 text-xs font-normal">/ {gtd.totalTasks}</span>
                                    </span>
                                 </div>
                                 {/* Linear Progress Bar */}
                                 <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                   <motion.div 
                                      className="h-full bg-emerald-500"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${gtd.velocityPercentage}%` }}
                                      transition={{ duration: 1, delay: 0.2 }}
                                   />
                                 </div>
                              </div>
                            </Tooltip>
                            
                            <div className="text-xs text-gray-500 leading-relaxed">
                              Currently <span className="text-emerald-400 font-medium">on track</span> to clear the weekly queue. Keep pushing!
                            </div>
                          </div>
                        </div>

                      </div>
                    )}
                  </div>
                </section>

                {/* Health Section - Hevy */}
                <section data-section="gym">
                  <div className="flex items-center gap-2 mb-3">
                    <Dumbbell className="h-4 w-4 text-purple-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Gym & Recovery</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">Hevy</span>
                  </div>
                  <div className={`rounded-xl border bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl space-y-4 transition-all duration-500 ${
                    highlightedSection === 'gym' 
                      ? 'border-purple-400 shadow-[0_0_30px_rgba(192,132,252,0.6)] ring-2 ring-purple-400/50' 
                      : 'border-white/10'
                  }`}>
                    {/* Recovery Bar - Always show */}
                    <Tooltip content="How close I am to being a functional human again" className="block w-full">
                      <div 
                        id="gym-recovery"
                        className={`w-full p-2 -m-2 rounded-lg transition-all duration-500 ${
                          highlightedElement === 'gym-recovery' 
                            ? 'bg-purple-400/20 ring-2 ring-purple-400 shadow-[0_0_20px_rgba(192,132,252,0.5)]' 
                            : ''
                        }`}
                      >
                        <StatusBar
                          label="Recovery"
                          status={gym.status}
                          percentage={gym.recoveryPercentage}
                        />
                      </div>
                    </Tooltip>
                    
                    {/* Stats Grid - Always show, even if 0 */}
                    <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/5">
                      <Tooltip content="Consecutive workout sessions (up to 3 rest days between counts)">
                        <div 
                          id="gym-streak"
                          className={`p-2 -m-2 rounded-lg transition-all duration-500 ${
                            highlightedElement === 'gym-streak' 
                              ? 'bg-orange-400/20 ring-2 ring-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.5)]' 
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <Flame className="h-3 w-3 text-orange-400" />
                            <span className="text-[10px] text-gray-500">Streak</span>
                          </div>
                          <p className="text-lg font-semibold text-white">{gym.currentStreak}d</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Total time spent at the gym in the last 30 days">
                        <div 
                          id="gym-minutes"
                          className={`p-2 -m-2 rounded-lg transition-all duration-500 ${
                            highlightedElement === 'gym-minutes' 
                              ? 'bg-blue-400/20 ring-2 ring-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.5)]' 
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <Clock className="h-3 w-3 text-blue-400" />
                            <span className="text-[10px] text-gray-500">Total</span>
                          </div>
                          <p className="text-lg font-semibold text-white">
                            {gym.totalMinutesThisMonth > 0 
                              ? `${Math.floor(gym.totalMinutesThisMonth / 60)}h ${gym.totalMinutesThisMonth % 60}m`
                              : '0h'}
                          </p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Average time per workout session">
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <Activity className="h-3 w-3 text-emerald-400" />
                            <span className="text-[10px] text-gray-500">Avg</span>
                          </div>
                          <p className="text-lg font-semibold text-white">{Math.round(gym.averageSessionMinutes)}m</p>
                        </div>
                      </Tooltip>
                    </div>

                    {/* Recent PRs - Show nice message if none */}
                    <div 
                      id="gym-prs"
                      className={`pt-3 border-t border-white/5 rounded-lg transition-all duration-500 ${
                        highlightedElement === 'gym-prs' 
                          ? 'bg-yellow-400/10 ring-2 ring-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)] p-2 -mx-2' 
                          : ''
                      }`}
                    >
                      <Tooltip content="Weights I've lifted exactly once and will never attempt again">
                        <div className="flex items-center gap-1 mb-2">
                          <Trophy className="h-3 w-3 text-yellow-400" />
                          <span className="text-[10px] text-gray-500 uppercase">Recent PRs</span>
                        </div>
                      </Tooltip>
                      {gym.recentPRs.length > 0 ? (
                        <div className="space-y-1.5">
                          {gym.recentPRs.slice(0, 3).map((pr, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-gray-400 truncate max-w-[180px]">{pr.exerciseName}</span>
                              <span className="text-white font-medium">
                                {pr.weight}kg × {pr.reps}
                                {pr.isNew && <span className="ml-1 text-emerald-400">✨</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 italic text-center py-2">
                          No PRs yet... the iron awaits its champion! 🏋️
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Feedback Section */}
                <div 
                  data-section="feedback"
                  className={`transition-all duration-500 rounded-lg ${
                    feedbackGlowing 
                      ? 'shadow-[0_0_30px_rgba(0,112,243,0.6)] ring-2 ring-[#0070f3]/50 p-3 -m-3' 
                      : ''
                  }`}
                >
                  <FeedbackSection forceOpen={forceFeedbackOpen} />
                </div>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 border-t border-white/10 bg-[#0a0a0f]/95 px-6 py-3 backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs text-gray-600 font-mono">
                  <span>
                    <span className="text-[#0070f3]">$</span> status:{' '}
                    <span className={isConnected ? 'text-emerald-500' : 'text-yellow-500'}>
                      {isConnected ? 'live' : 'offline'}
                    </span>
                  </span>
                  <motion.button
                    whileHover={{ x: -3 }}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-1 text-gray-400 hover:text-[#0070f3]"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    Close
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
});

SystemStatus.displayName = 'SystemStatus';
