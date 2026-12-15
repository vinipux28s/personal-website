import { recordExploration } from '../../../lib/exploration';
import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ReactNode } from 'react';
import { 
  Activity, X, ChevronLeft, Layers, Code2, RefreshCw, Dumbbell, Trophy, Clock, 
  Flame, Target, GitCommit, Gitlab, CheckCircle2, XCircle, Loader2,
  GitPullRequest, AlertCircle, MessageSquare, ExternalLink, ArrowUpRight,
  Zap
} from 'lucide-react';
import { StatusBar } from './DashboardWidgets';
import { useSystemStatus, NAVIGATE_TO_SECTION_EVENT } from '../../../hooks/useSystemStatus';
import type { BuildStatus, RecentActivity, ContributionDay, NavigateToSectionDetail } from '../../../hooks/useSystemStatus';
import { apiConfig } from '../../../api/config';
import { formatDistanceToNow } from 'date-fns';
import { bg, de, enUS, ru, uk } from 'date-fns/locale';
import { useSiteLocale } from '../../../i18n/locale-context';
import { portfolioPolishCopy } from '../../../i18n/portfolio-polish-copy';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';
import { useReducedMotion } from '../../../hooks/useReducedMotion';

const dateFnsLocaleMap = {
  en: enUS,
  bg,
  de,
  uk,
  ru,
} as const;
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
  const { isLightTheme } = useThemeMode();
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
              className={`px-3 py-2 text-xs rounded-lg shadow-xl pointer-events-none ${
                isLightTheme
                  ? 'border border-slate-200 bg-white text-slate-900'
                  : 'border border-white/20 bg-gray-900 text-white'
              }`}
            >
              <span className="block max-w-[280px] break-words">{content}</span>
              {/* Arrow indicator */}
              <div 
                className={`absolute left-1/2 -translate-x-1/2 border-4 border-transparent ${
                  arrowDirection === 'bottom' 
                    ? isLightTheme ? 'top-full border-t-white' : 'top-full border-t-gray-900'
                    : isLightTheme ? 'bottom-full border-b-white' : 'bottom-full border-b-gray-900'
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
function StreakCalendar({
  contributions,
  emptyMessage,
  noDataLabel,
  contributionsLabel,
}: {
  contributions: ContributionDay[];
  emptyMessage: string;
  noDataLabel: string;
  contributionsLabel: string;
}) {
  const { isLightTheme } = useThemeMode();

  if (!contributions || contributions.length === 0) {
    return <EmptyState icon={Code2} message={emptyMessage} />;
  }

  const maxCount = Math.max(...contributions.map(d => d.count), 1);
  
  const getIntensity = (count: number) => {
    if (count === 0) return isLightTheme ? 'bg-slate-200' : 'bg-white/5';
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
            content={day.date ? `${new Date(day.date).toLocaleDateString()}: ${day.count} ${contributionsLabel}` : noDataLabel}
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
    running: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-400/10', animate: true },
    canceled: { icon: XCircle, color: 'text-gray-400', bg: 'bg-gray-400/10' },
    skipped: { icon: CheckCircle2, color: 'text-gray-400', bg: 'bg-gray-400/10' },
    manual: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-400/10' },
    in_progress: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-400/10', animate: true },
  };

  const config = statusConfig[build.status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <a 
      onClick={() => recordExploration('status.link')} href={build.url}
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group"
    >
      <Icon className={`h-4 w-4 ${config.color} ${config.animate ? 'animate-spin' : ''}`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-950 truncate dark:text-white">{build.repository}</p>
        <p className="text-[10px] text-gray-500 truncate">{build.provider === 'gitlab' ? 'GitLab' : 'GitHub'} · {build.branch}</p>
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
      onClick={() => recordExploration('status.link')} href={activity.url}
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-start gap-2 py-2 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 -mx-2 rounded transition-colors"
    >
      <Icon className={`h-3 w-3 mt-0.5 flex-shrink-0 ${config.color}`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-950 truncate dark:text-white">{activity.title}</p>
        <p className="text-[10px] text-gray-500">{activity.provider === 'gitlab' ? 'GitLab' : 'GitHub'} · {activity.repository} · {timeAgo(activity.timestamp)}</p>
      </div>
    </a>
  );
}

export const SystemStatus = forwardRef<{ toggleSidebar: () => void; openMetricDrawer: () => void }, { showLauncher?: boolean; initiallyOpen?: boolean }>(({ showLauncher = true, initiallyOpen = false }, ref) => {
  const { locale, copy } = useSiteLocale();
  const developmentCopy = portfolioPolishCopy(locale);
  const { isLightTheme } = useThemeMode();
  const reducedMotion = useReducedMotion();
  const s = copy.systemStatus;
  const iconButtonClass = isLightTheme
    ? 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
    : 'border-white/10 bg-white/5 text-gray-400 hover:text-white';
  const sectionBorderClass = isLightTheme ? 'border-slate-200' : 'border-white/10';
  const dividerClass = isLightTheme ? 'border-slate-200' : 'border-white/5';
  const actionChipClass = isLightTheme
    ? 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
    : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10';
  // SignalR hook with change detection (sonner toasts handled internally)
  const { status, gtdVelocity, developmentDashboard, isConnected, loading, error, lastSynced, refreshStatus, applySnapshot } = useSystemStatus();
  
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const drawerGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 16,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  }, isOpen);
  useEffect(() => { if (isOpen) recordExploration('status.open'); }, [isOpen]);
  useEffect(() => { if (isOpen && status) recordExploration('status.data'); }, [isOpen, status]);
  const [highlightedSection, setHighlightedSection] = useState<'gym' | 'github' | 'gtd' | null>(null);
  const [highlightedElement, setHighlightedElement] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Expose toggleSidebar to parent via ref
  useImperativeHandle(ref, () => ({
    toggleSidebar: () => setIsOpen(prev => !prev),
    openMetricDrawer: () => setIsOpen(true),
  }));

  // Navigate to section and highlight specific element
  const navigateToSection = useCallback((section: 'gym' | 'github' | 'gtd' | 'feedback', targetElement?: string) => {
    // Open the panel if not open
    setIsOpen(true);
    
    // Special handling for feedback section - navigate to footer
    if (section === 'feedback') {
      setIsOpen(false);
      // Scroll to feedback section in footer
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('lcc:assistant-action', { detail: { type: 'scroll_to_feedback' } }));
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
        elementToScroll.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
        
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
      const response = await fetch(apiConfig.endpoints.syncTrigger, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources: ['hevy', 'github', 'gitlab'] }),
      });
      if (response.ok) {
        recordExploration('status.refresh');
        const payload = await response.json().catch(() => null);
        if (payload?.snapshot) {
          applySnapshot(payload.snapshot);
        } else {
          setTimeout(() => { void refreshStatus(); }, 1800);
        }
      }
    } catch (err) {
      console.error('Sync trigger failed:', err);
    } finally {
      // Reset after 2 seconds to allow button animation
      setTimeout(() => setIsRefreshing(false), 2000);
    }
  };

  const openMotionCard = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setIsOpen(false);
    recordExploration('status.link');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('lcc:assistant-action', {
        detail: { type: 'scroll_to_project', target: 'motion', label: 'Motion' },
      }));
    }, reducedMotion ? 0 : 180);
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
    codeCommits: developmentDashboard?.commitStats?.totalCommits ?? status?.system?.codeCommits ?? 0,
    commitTrend: developmentDashboard?.commitStats?.trend ?? status?.system?.commitTrend ?? '+0%',
  };

  const codingStreak = developmentDashboard?.codingStreak ?? { currentStreak: 0, longestStreak: 0, recentContributions: [] };
  const buildStatuses = developmentDashboard?.buildStatuses ?? [];
  const recentActivities = developmentDashboard?.recentActivities ?? [];

  // Check if we have any real data
  const hasGtdData = gtd.totalTasks > 0;
  const hasGitHubData = !!developmentDashboard?.providers?.some(provider => provider.lastSuccessAt);

  return (
    <>
      {/* Floating Toggle Button */}
      {showLauncher && <motion.button
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.5 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="fixed right-4 top-4 z-40 flex items-center gap-2 rounded-full border border-[#0070f3]/25 bg-white/90 px-4 py-3 text-slate-900 shadow-[0_18px_42px_rgba(15,23,42,0.12)] backdrop-blur-xl transition-all hover:border-[#0070f3]/50 hover:shadow-[0_0_20px_rgba(0,112,243,0.22)] dark:bg-[#0a0a0f]/90 dark:text-white md:right-6 md:top-6"
      >
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="h-2 w-2 rounded-full bg-[#0070f3]"
        />
        <span className="text-sm font-semibold text-slate-900 dark:text-white">{s.liveStatus}</span>
        <Activity className="h-4 w-4 text-[#0070f3]" />
      </motion.button>}

      {/* Sidebar Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div data-exploration-blocking
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />

            {/* Sidebar */}
            <motion.div
              ref={drawerGlassRef}
              initial={reducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', damping: 30, stiffness: 300 }}
              className={`liquid-glass-modal fixed right-0 top-0 z-50 flex h-dvh w-full max-w-xl flex-col overflow-hidden border-l ${
                isLightTheme ? 'text-slate-900' : 'text-white'
              }`}
            >
              {/* Header */}
              <div className={`shrink-0 border-b px-6 py-4 backdrop-blur-xl ${
                isLightTheme ? 'border-slate-900/10 bg-white/55' : 'border-white/12 bg-[#0d1422]/45'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-[#0070f3]" />
                      <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{s.commandCenter}</h2>
                      {loading && <Loader2 className="h-4 w-4 text-gray-500 animate-spin" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{s.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Last synced indicator */}
                    {lastSynced && (
                      <span className="text-[10px] text-gray-500 mr-2">
                        {s.synced.replace(
                          '{time}',
                          formatDistanceToNow(lastSynced, {
                            addSuffix: true,
                            locale: dateFnsLocaleMap[locale] ?? enUS,
                          }),
                        )}
                      </span>
                    )}
                    <Tooltip content={isRefreshing ? s.syncing : s.refresh}>
                      <motion.button
                        whileHover={{ scale: isRefreshing ? 1 : 1.08 }}
                        whileTap={{ scale: isRefreshing ? 1 : 0.92 }}
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className={`liquid-glass-pill flex h-9 w-9 items-center justify-center rounded-full
                          ${isRefreshing ? 'cursor-not-allowed opacity-60' : ''}`}
                        aria-label={s.refreshData}
                        aria-busy={isRefreshing}
                      >
                        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                      </motion.button>
                    </Tooltip>
                    <motion.button
                      whileHover={{ scale: 1.08, rotate: 90 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setIsOpen(false)}
                      aria-label={developmentCopy.close}
                      className="liquid-glass-pill flex h-9 w-9 items-center justify-center rounded-full"
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Scrollable Body */}
              <div
                className="flex-1 overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-300 hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-white/10 dark:hover:scrollbar-thumb-white/20"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
              >
              {/* Error Banner */}
              {error && <ErrorBanner message={error} />}

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* GitHub Development Section */}
                <section data-section="github">
                  <div className="flex items-center gap-2 mb-3">
                    <Gitlab aria-hidden="true" className="h-4 w-4 text-[#0070f3]" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">{s.development}</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">GitHub + GitLab</span>
                  </div>
                  <div className={`rounded-xl border bg-white/80 p-4 text-slate-900 shadow-[0_14px_38px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-500 dark:bg-gradient-to-br dark:from-[#0a0a0f] dark:to-[#14141c] dark:text-white ${
                    highlightedSection === 'github' 
                      ? 'border-[#0070f3] shadow-[0_0_30px_rgba(0,112,243,0.6)] ring-2 ring-[#0070f3]/50' 
                      : sectionBorderClass
                  }`}>
                    <div data-development-providers className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-gray-400" aria-live="polite">
                      {(developmentDashboard?.providers ?? [{ provider: 'github', status: 'pending', lastSuccessAt: null }, { provider: 'gitlab', status: 'pending', lastSuccessAt: null }]).map(provider => (
                        <span key={provider.provider} title={provider.lastSuccessAt ? `${developmentCopy.updated}: ${new Date(provider.lastSuccessAt).toLocaleString(locale)}` : undefined}>
                          {provider.provider === 'gitlab' ? 'GitLab' : 'GitHub'} · {developmentCopy[provider.status]}
                          {provider.lastSuccessAt && <time className="mt-1 block text-[10px]" dateTime={provider.lastSuccessAt} aria-label={`${developmentCopy.updated}: ${new Date(provider.lastSuccessAt).toLocaleString(locale)}`}>{formatDistanceToNow(new Date(provider.lastSuccessAt), { addSuffix: true, locale: dateFnsLocaleMap[locale] })}</time>}
                        </span>
                      ))}
                    </div>
                    {!hasGitHubData ? (
                      <EmptyState 
                        icon={Code2} 
                        message={developmentCopy.unavailable}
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
                                <span className="text-xs text-gray-500">{s.commits2w}</span>
                              </div>
                              <p className="text-xl font-bold text-slate-950 dark:text-white">{system.codeCommits}</p>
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
                                <span className="text-xs text-gray-500">{s.streak}</span>
                              </div>
                              <p className="text-xl font-bold text-slate-950 dark:text-white">{codingStreak.currentStreak}d</p>
                              <p className="text-xs text-gray-500">{s.best.replace('{days}', String(codingStreak.longestStreak))}</p>
                            </div>
                          </Tooltip>
                        </div>

                        <p className="mt-3 text-[11px] leading-relaxed text-slate-600 dark:text-gray-400">{developmentCopy.recorded}</p>
                        {/* Contribution Calendar */}
                        <div className={`pt-3 border-t ${dividerClass}`}>
                          <div className="flex items-center gap-1 mb-2">
                            <Code2 className="h-3 w-3 text-gray-500" />
                            <span className="text-[10px] text-gray-500 uppercase">{s.last3Weeks}</span>
                          </div>
                          <StreakCalendar
                            contributions={codingStreak.recentContributions}
                            emptyMessage={s.emptyContributions}
                            noDataLabel={s.noData}
                            contributionsLabel={s.contributions}
                          />
                        </div>

                        {/* Build Status */}
                        {buildStatuses.length > 0 && (
                          <div className={`pt-3 border-t ${dividerClass}`}>
                            <Tooltip content="Current status of my fragile house of cards">
                              <div className="flex items-center gap-1 mb-2">
                                <Activity className="h-3 w-3 text-gray-500" />
                                <span className="text-[10px] text-gray-500 uppercase">{s.buildHealth}</span>
                              </div>
                            </Tooltip>
                            <div className="space-y-2">
                              {buildStatuses.slice(0, 3).map((build) => (
                                <BuildStatusCard key={`${build.provider}:${build.repository}:${build.workflowName}`} build={build} />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recent Activity */}
                        {recentActivities.length > 0 && (
                          <div 
                            id="github-activity"
                            className={`pt-3 border-t rounded-lg transition-all duration-500 ${dividerClass} ${
                              highlightedElement === 'github-activity' 
                                ? 'bg-purple-400/10 ring-2 ring-purple-400 shadow-[0_0_20px_rgba(192,132,252,0.5)] p-2 -mx-2' 
                                : ''
                            }`}
                          >
                            <Tooltip content="Evidence I wasn't just reorganizing my terminal themes all week">
                              <div className="flex items-center gap-1 mb-2">
                                <Activity className="h-3 w-3 text-gray-500" />
                                <span className="text-[10px] text-gray-500 uppercase">{s.recentActivity}</span>
                              </div>
                            </Tooltip>
                            <div 
                              className="max-h-40 overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10"
                              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
                            >
                              {recentActivities.slice(0, 5).map((activity) => (
                                <ActivityItem key={`${activity.provider}:${activity.id ?? activity.url}`} activity={activity} />
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </section>

                {/* Productivity Section - Migrating from Notion to Motion */}
                <section data-section="gtd">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">{s.productivity}</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">{s.notionMigrationBadge}</span>
                  </div>
                  <div className={`rounded-xl border bg-white/80 p-4 text-slate-900 shadow-[0_14px_38px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-500 dark:bg-gradient-to-br dark:from-[#0a0a0f] dark:to-[#14141c] dark:text-white ${
                    highlightedSection === 'gtd' 
                      ? 'border-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.6)] ring-2 ring-emerald-400/50' 
                      : sectionBorderClass
                  }`}>
                    {!hasGtdData ? (
                      <div className={`rounded-xl border p-4 ${isLightTheme ? 'border-emerald-500/25 bg-emerald-500/[0.06]' : 'border-emerald-400/20 bg-emerald-500/[0.07]'}`}>
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500 dark:text-emerald-400">
                            <Layers className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-sm font-semibold text-slate-950 dark:text-white">{s.notionMigrationTitle}</p>
                            <p className="text-xs leading-relaxed text-slate-600 dark:text-gray-300">{s.notionMigrationBody}</p>
                            <a
                              href="?project=motion#projects"
                              onClick={openMotionCard}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0070f3] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0060d3]"
                            >
                              <span>{s.notionMigrationCta}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        
                        {/* Top Row: Quick Stats */}
                        <div className="grid grid-cols-2 gap-4">
                          <Tooltip content="Me trying to juggle all my projects at once 🤹">
                            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 cursor-help dark:border-white/5 dark:bg-white/5">
                              <div className="flex items-center gap-2 mb-1 text-gray-400">
                                <Layers className="h-3.5 w-3.5" />
                                <span className="text-[10px] uppercase font-medium">{s.activeProjects}</span>
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-slate-950 dark:text-white">{system.activeProjects}</span>
                              </div>
                            </div>
                          </Tooltip>

                          <Tooltip content="How fast I crush tasks. Coffee helps ☕">
                            <div 
                              id="gtd-velocity"
                              className={`p-3 rounded-lg border bg-slate-50/80 transition-all duration-500 cursor-help dark:bg-white/5 ${
                                highlightedElement === 'gtd-velocity' 
                                  ? 'border-yellow-400 bg-yellow-400/10 ring-2 ring-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)]' 
                                  : isLightTheme ? 'border-slate-200' : 'border-white/5'
                              }`}
                            >
                               <div className="flex items-center gap-2 mb-1 text-gray-400">
                                <Zap className="h-3.5 w-3.5 text-yellow-400" />
                                <span className="text-[10px] uppercase font-medium">{s.dailyVelocity}</span>
                              </div>
                               <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-slate-950 dark:text-white">{gtd.averageVelocity.toFixed(1)}</span>
                                <span className="text-xs text-gray-500">{s.tasksPerDay}</span>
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
                                <span className="text-2xl font-bold text-slate-950 tracking-tight dark:text-white">{Math.round(gtd.velocityPercentage)}%</span>
                                <span className="text-[10px] text-gray-500 font-medium uppercase mt-0.5">{s.done}</span>
                              </div>
                            </div>
                          </Tooltip>

                          {/* Task List Details */}
                          <div className="flex-1 space-y-3">
                            <Tooltip content="Tasks I actually finished vs tasks I said I would do 👀" className="block w-full">
                              <div className="cursor-help">
                                 <div className="flex justify-between items-end mb-1">
                                    <span className="text-xs text-gray-400 font-medium">Task Completion</span>
                                    <span className="text-sm font-bold text-slate-950 dark:text-white">
                                      {gtd.tasksCompleted} <span className="text-gray-600 text-xs font-normal">/ {gtd.totalTasks}</span>
                                    </span>
                                 </div>
                                 {/* Linear Progress Bar */}
                                 <div className={`h-1.5 w-full rounded-full overflow-hidden ${isLightTheme ? 'bg-slate-200' : 'bg-white/5'}`}>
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
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">{s.gym}</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">Hevy</span>
                  </div>
                  <div className={`rounded-xl border bg-white/80 p-4 text-slate-900 shadow-[0_14px_38px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-500 dark:bg-gradient-to-br dark:from-[#0a0a0f] dark:to-[#14141c] dark:text-white ${
                    highlightedSection === 'gym' 
                      ? 'border-purple-400 shadow-[0_0_30px_rgba(192,132,252,0.6)] ring-2 ring-purple-400/50' 
                      : sectionBorderClass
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
                          label={s.recovery}
                          status={gym.status}
                          percentage={gym.recoveryPercentage}
                        />
                      </div>
                    </Tooltip>
                    
                    {/* Stats Grid - Always show, even if 0 */}
                    <div className={`grid grid-cols-3 gap-4 pt-3 border-t ${dividerClass}`}>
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
                          <p className="text-lg font-semibold text-slate-950 dark:text-white">{gym.currentStreak}d</p>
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
                            <span className="text-[10px] text-gray-500">{s.total}</span>
                          </div>
                          <p className="text-lg font-semibold text-slate-950 dark:text-white">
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
                            <span className="text-[10px] text-gray-500">{s.avg}</span>
                          </div>
                          <p className="text-lg font-semibold text-slate-950 dark:text-white">{Math.round(gym.averageSessionMinutes)}m</p>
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
                          <span className="text-[10px] text-gray-500 uppercase">{s.recentPrs}</span>
                        </div>
                      </Tooltip>
                      {gym.recentPRs.length > 0 ? (
                        <div className="space-y-1.5">
                          {gym.recentPRs.slice(0, 3).map((pr, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-gray-400 truncate max-w-[180px]">{pr.exerciseName}</span>
                              <span className="font-medium text-slate-950 dark:text-white">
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

                {/* Share Feedback Button (links to footer) */}
                <div 
                  data-section="feedback"
                  className={`border-t pt-4 ${dividerClass}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-gray-500">{s.gotThoughts}</span>
                    <div className="flex gap-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => { navigateToSection('feedback'); recordExploration('status.feedback'); }}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${actionChipClass}`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        {s.shareFeedback}
                      </motion.button>
                      <motion.a
                        onClick={() => recordExploration('status.link')} href="https://gitlab.com/vinipux28/personal-website"
                        target="_blank"
                        rel="noopener noreferrer"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${actionChipClass}`}
                      >
                        <Gitlab aria-hidden="true" className="h-3 w-3" />
                        {s.contribute}
                      </motion.a>
                    </div>
                  </div>
                </div>
              </div>
              </div>

              {/* Footer */}
              <div className={`shrink-0 border-t px-6 py-3 backdrop-blur-xl ${
                isLightTheme ? 'border-slate-900/10 bg-white/55' : 'border-white/12 bg-[#0d1422]/45'
              }`}>
                <div className="flex items-center justify-between text-xs text-gray-600 font-mono">
                  <span>
                    <span className="text-[#0070f3]">$</span>{' '}
                    <span className={isConnected ? 'text-emerald-500' : 'text-yellow-500'}>
                      {isConnected ? s.statusLive : s.statusOffline}
                    </span>
                  </span>
                  <motion.button
                    whileHover={{ x: -3 }}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-1 text-gray-400 hover:text-[#0070f3]"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    {s.close}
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
