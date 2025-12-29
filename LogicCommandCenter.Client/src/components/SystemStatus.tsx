import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, X, ChevronLeft, Layers, Code2, Cpu, RefreshCw } from 'lucide-react';
import { CircularProgress, StatusBar, TechRadar, MetricCard } from './DashboardWidgets';
import { useSystemStatus } from '../hooks/useSystemStatus';

export function SystemStatus() {
  const [isOpen, setIsOpen] = useState(false);
  const { status, gtdVelocity, isConnected, loading } = useSystemStatus();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // SignalR updates automatically, but we could force a fetch if we had a method
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Computed values from backend data
  const gtd = {
    tasksCompleted: status?.gtd?.tasksCompleted ?? 42,
    totalTasks: status?.gtd?.totalTasks ?? 54,
    velocityPercentage: status?.gtd?.velocityPercentage ? Math.round(status.gtd.velocityPercentage) : 78,
    averageVelocity: gtdVelocity ?? status?.gtd?.averageVelocity ?? 8.4,
    syncStatus: isConnected ? 'Active' : 'Disconnected',
  };

  const gym = {
    currentStreak: status?.gym?.currentStreak ?? 0,
    sleepQuality: status?.gym?.sleepQuality ?? 8.2,
    recoveryPercentage: status?.gym?.recoveryPercentage ?? 92,
    status: status?.gym?.status ?? 'Optimal',
    totalMinutesThisMonth: status?.gym?.totalMinutesThisMonth ?? 0,
    averageSessionMinutes: status?.gym?.averageSessionMinutes ?? 0,
    recentPRs: status?.gym?.recentPRs ?? [],
  };

  const system = {
    activeProjects: status?.system?.activeProjects ?? 3,
    codeCommits: status?.system?.codeCommits ?? 247,
    uptimePercentage: status?.system?.uptimePercentage ?? 99.9,
    commitTrend: status?.system?.commitTrend ?? '+18%',
    projectTrend: status?.system?.projectTrend ?? '+2 this month',
  };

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
              className="fixed right-0 top-0 z-50 h-screen w-full max-w-2xl overflow-y-auto bg-[#0a0a0f] border-l border-white/10 shadow-2xl"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0a0a0f]/95 px-8 py-6 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <Activity className="h-5 w-5 text-[#0070f3]" />
                      <h2 className="text-white" style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                        System Health Dashboard
                      </h2>
                      {loading && (
                        <span className="text-xs text-gray-500 ml-2">Loading...</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      Real-time metrics tracking productivity and performance
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleRefresh}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white"
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setIsOpen(false)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </motion.button>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-8 space-y-8">
                {/* Development Section */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Code2 className="h-4 w-4 text-[#0070f3]" />
                    <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Development</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <MetricCard
                        title="Active Projects"
                        value={String(system.activeProjects)}
                        icon={<Layers className="h-5 w-5 text-[#0070f3]" />}
                        trend={system.projectTrend}
                        tooltip="Projects I'm currently procrastinating on"
                      />
                      <MetricCard
                        title="Code Commits"
                        value={String(system.codeCommits)}
                        icon={<Code2 className="h-5 w-5 text-[#0070f3]" />}
                        trend={system.commitTrend}
                        tooltip="Total commits across all accounts in the last 2 weeks"
                      />
                    </div>
                    <MetricCard
                      title="API Uptime"
                      value={`${system.uptimePercentage}%`}
                      icon={<Cpu className="h-5 w-5 text-[#0070f3]" />}
                      tooltip="Time since I last broke production"
                    />
                    {/* Tech Radar */}
                    <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-white">Tech Radar</h3>
                        <span className="text-xs text-gray-600" title="Self-assessed expertise levels">📊 Self-assessed</span>
                      </div>
                      <TechRadar />
                      <div className="mt-6 pt-6 border-t border-white/5 space-y-3">
                        {[
                          { name: '.NET', level: 95, color: '#512BD4' },
                          { name: 'React', level: 90, color: '#61DAFB' },
                          { name: 'Azure', level: 85, color: '#0078D4' },
                        ].map((tech) => (
                          <div key={tech.name}>
                            <div className="flex justify-between text-sm mb-2">
                              <span className="text-gray-400">{tech.name}</span>
                              <span className="text-white">{tech.level}%</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                              <motion.div
                                className="h-full"
                                style={{ backgroundColor: tech.color }}
                                initial={{ width: 0 }}
                                animate={{ width: `${tech.level}%` }}
                                transition={{ duration: 1.5, ease: "easeOut" }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Productivity Section - Notion Integration */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Productivity</h3>
                    <span className="text-xs text-gray-600 ml-auto">via Notion</span>
                  </div>
                  {/* GTD Metric Card */}
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl">
                    <h3 className="mb-6 text-white">GTD Task Velocity</h3>
                    <div className="flex flex-col items-center justify-center gap-6">
                      <CircularProgress value={Math.round(gtd.velocityPercentage)} label="Sprint Progress" />
                      <div className="w-full space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-400">Tasks Completed</span>
                            <span className="text-white">{gtd.tasksCompleted}/{gtd.totalTasks}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-white/5">
                            <motion.div
                              className="h-full bg-gradient-to-r from-[#0070f3] to-[#00c3ff]"
                              initial={{ width: 0 }}
                              animate={{ width: `${gtd.velocityPercentage}%` }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Avg Velocity</p>
                            <p className="text-sm text-white">{gtd.averageVelocity.toFixed(1)} tasks/day</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Notion Sync</p>
                            <p className={`text-sm ${gtd.syncStatus === 'Active' ? 'text-[#0070f3]' : 'text-gray-400'}`}>{gtd.syncStatus}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Health Section - Wger Integration */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Cpu className="h-4 w-4 text-purple-400" />
                    <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Health & Recovery</h3>
                    <span className="text-xs text-gray-600 ml-auto">via wger</span>
                  </div>
                  {/* Gym Status Card */}
                  <div className="space-y-4">
                    <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-6 backdrop-blur-xl">
                      <StatusBar
                        label="System Recovery Status"
                        status={gym.status}
                        percentage={gym.recoveryPercentage}
                      />
                      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Gym Streak</p>
                          <p className="text-sm text-white">{gym.currentStreak} days</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Sleep Quality</p>
                          <p className="text-sm text-white">{gym.sleepQuality.toFixed(1)}/10</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Burnout Risk</p>
                          <p className={`text-sm ${gym.recoveryPercentage >= 80 ? 'text-emerald-400' : gym.recoveryPercentage >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                            {gym.recoveryPercentage >= 80 ? 'Low' : gym.recoveryPercentage >= 50 ? 'Medium' : 'High'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Workout Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                        <p className="text-xs text-gray-500 mb-1">Time This Month</p>
                        <p className="text-lg text-white font-semibold">
                          {Math.floor(gym.totalMinutesThisMonth / 60)}h {gym.totalMinutesThisMonth % 60}m
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                        <p className="text-xs text-gray-500 mb-1">Avg Session</p>
                        <p className="text-lg text-white font-semibold">{gym.averageSessionMinutes} min</p>
                      </div>
                    </div>

                    {/* Recent PRs */}
                    {gym.recentPRs.length > 0 && (
                      <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                        <h4 className="text-sm text-white mb-3">Recent PRs 🏆</h4>
                        <div className="space-y-2">
                          {gym.recentPRs.map((pr, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-gray-400">{pr.exerciseName}</span>
                              <span className="text-white">
                                {pr.weight}kg × {pr.reps}
                                {pr.isNew && <span className="ml-2 text-xs text-emerald-400">NEW!</span>}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 border-t border-white/10 bg-[#0a0a0f]/95 px-8 py-4 backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs text-gray-600 font-mono">
                  <span>
                    <span className="text-[#0070f3]">$</span> dashboard.refresh: <span className="text-emerald-500">live</span>
                  </span>
                  <motion.button
                    whileHover={{ x: -5 }}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2 text-gray-400 transition-colors hover:text-[#0070f3]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Close panel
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
