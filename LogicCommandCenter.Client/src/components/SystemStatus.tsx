import { useState, ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, X, ChevronLeft, Layers, Code2, RefreshCw, Dumbbell, Trophy, Clock, 
  Flame, Target, GitCommit, Github, CheckCircle2, XCircle, Loader2, 
  GitPullRequest, AlertCircle, MessageSquare, Bug, Heart, ExternalLink
} from 'lucide-react';
import { CircularProgress, StatusBar } from './DashboardWidgets';
import { useSystemStatus } from '../hooks/useSystemStatus';
import type { BuildStatus, RecentActivity, ContributionDay } from '../hooks/useSystemStatus';

// Tooltip component using portal to escape container boundaries
function Tooltip({ children, content }: { children: ReactNode; content: string }) {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
    }
  }, [isVisible]);

  return (
    <div 
      ref={triggerRef}
      className="inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && createPortal(
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 5 }}
          transition={{ duration: 0.15 }}
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            transform: 'translate(-50%, -100%)',
            zIndex: 9999,
          }}
          className="px-3 py-2 text-xs text-white bg-gray-900 rounded-lg shadow-xl max-w-[280px] border border-white/20 pointer-events-none"
        >
          {content}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </motion.div>,
        document.body
      )}
    </div>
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
    <div className="grid grid-cols-7 gap-1">
      {days.map((day, idx) => (
        <Tooltip 
          key={idx} 
          content={day.date ? `${new Date(day.date).toLocaleDateString()}: ${day.count} contributions` : 'No data'}
        >
          <div 
            className={`w-4 h-4 rounded-sm ${getIntensity(day.count)} transition-colors cursor-pointer hover:ring-1 hover:ring-white/30`}
          />
        </Tooltip>
      ))}
    </div>
  );
}

// Build status indicator
function BuildStatusCard({ build }: { build: BuildStatus }) {
  const statusConfig = {
    success: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    failure: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
    pending: { icon: Loader2, color: 'text-yellow-400', bg: 'bg-yellow-400/10', animate: true },
    in_progress: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-400/10', animate: true },
  };

  const config = statusConfig[build.status as keyof typeof statusConfig] || statusConfig.pending;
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
function FeedbackSection() {
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [type, setType] = useState<'feedback' | 'bug' | 'suggestion'>('feedback');
  const [submitted, setSubmitted] = useState(false);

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

export function SystemStatus() {
  const [isOpen, setIsOpen] = useState(false);
  const { status, gtdVelocity, githubDashboard, isConnected, loading, error } = useSystemStatus();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Trigger a page reload to refetch data
    window.location.reload();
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
    projectTrend: status?.system?.projectTrend ?? '+0 this month',
  };

  const codingStreak = githubDashboard?.codingStreak ?? { currentStreak: 0, longestStreak: 0, recentContributions: [] };
  const buildStatuses = githubDashboard?.buildStatuses ?? [];
  const recentActivities = githubDashboard?.recentActivities ?? [];

  // Check if we have any real data
  const hasGymData = gym.currentStreak > 0 || gym.totalMinutesThisMonth > 0 || gym.recentPRs.length > 0;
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
                    <Tooltip content="Refresh all data">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={handleRefresh}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white"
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
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Github className="h-4 w-4 text-[#0070f3]" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Development</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">GitHub</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl space-y-4">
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
                            <div>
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
                            <div>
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
                          <div className="pt-3 border-t border-white/5">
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
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Productivity</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">Notion</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                    {!hasGtdData ? (
                      <EmptyState 
                        icon={Target} 
                        message="No tasks synced yet. Connect Notion or add some tasks!" 
                      />
                    ) : (
                      <div className="space-y-4">
                        {/* Projects count - moved from Development */}
                        <Tooltip content="Projects I'm currently juggling like a caffeinated octopus">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Layers className="h-4 w-4 text-emerald-400" />
                              <span className="text-sm text-gray-400">Active Projects</span>
                            </div>
                            <div className="text-right">
                              <span className="text-xl font-bold text-white">{system.activeProjects}</span>
                              <span className="text-xs text-emerald-400 ml-2">{system.projectTrend}</span>
                            </div>
                          </div>
                        </Tooltip>

                        <div className="border-t border-white/5 pt-4">
                          <div className="flex items-start gap-5">
                            <CircularProgress 
                              value={Math.round(gtd.velocityPercentage)} 
                              label="" 
                            />
                            <div className="flex-1 space-y-3">
                              <Tooltip content="Tasks I've actually finished vs tasks I've optimistically added">
                                <div>
                                  <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-400">Tasks</span>
                                    <span className="text-white font-medium">{gtd.tasksCompleted}/{gtd.totalTasks}</span>
                                  </div>
                                  <div className="h-2 overflow-hidden rounded-full bg-white/5">
                                    <motion.div
                                      className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${gtd.velocityPercentage}%` }}
                                      transition={{ duration: 1.5, ease: "easeOut" }}
                                    />
                                  </div>
                                </div>
                              </Tooltip>
                              <Tooltip content="How many tasks I crush per day (when I'm not watching YouTube)">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-500">Velocity</span>
                                  <span className="text-white">{gtd.averageVelocity.toFixed(1)} tasks/day</span>
                                </div>
                              </Tooltip>
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Sync</span>
                                <span className={gtd.syncStatus === 'Active' ? 'text-emerald-400' : 'text-gray-400'}>
                                  {gtd.syncStatus}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Health Section - Wger */}
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Dumbbell className="h-4 w-4 text-purple-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Gym & Recovery</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">wger</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl space-y-4">
                    {/* Recovery Bar - Always show */}
                    <Tooltip content="How close I am to being a functional human again">
                      <div>
                        <StatusBar
                          label="Recovery"
                          status={gym.status}
                          percentage={gym.recoveryPercentage}
                        />
                      </div>
                    </Tooltip>
                    
                    {/* Stats Grid - Always show, even if 0 */}
                    <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/5">
                      <Tooltip content="Days in a row I've convinced myself to leave the house">
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <Flame className="h-3 w-3 text-orange-400" />
                            <span className="text-[10px] text-gray-500">Streak</span>
                          </div>
                          <p className="text-lg font-semibold text-white">{gym.currentStreak}d</p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Total time spent pretending I know what I'm doing at the gym">
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <Clock className="h-3 w-3 text-blue-400" />
                            <span className="text-[10px] text-gray-500">Month</span>
                          </div>
                          <p className="text-lg font-semibold text-white">
                            {gym.totalMinutesThisMonth > 0 
                              ? `${Math.floor(gym.totalMinutesThisMonth / 60)}h ${gym.totalMinutesThisMonth % 60}m`
                              : '0h'}
                          </p>
                        </div>
                      </Tooltip>
                      <Tooltip content="Average time before I give up and hit the sauna">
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
                    <div className="pt-3 border-t border-white/5">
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
                <FeedbackSection />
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
}
