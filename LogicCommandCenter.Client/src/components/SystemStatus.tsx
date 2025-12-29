import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, X, ChevronLeft, Layers, Code2, RefreshCw, Dumbbell, Trophy, Clock, Flame, Target, GitCommit } from 'lucide-react';
import { CircularProgress, StatusBar } from './DashboardWidgets';
import { useSystemStatus } from '../hooks/useSystemStatus';

export function SystemStatus() {
  const [isOpen, setIsOpen] = useState(false);
  const { status, gtdVelocity, isConnected, loading } = useSystemStatus();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 500);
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
    codeCommits: status?.system?.codeCommits ?? 0,
    commitTrend: status?.system?.commitTrend ?? '+0%',
    projectTrend: status?.system?.projectTrend ?? '+0 this month',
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
              className="fixed right-0 top-0 z-50 h-screen w-full max-w-md overflow-y-auto bg-[#0a0a0f] border-l border-white/10 shadow-2xl"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0a0a0f]/95 px-6 py-4 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-[#0070f3]" />
                      <h2 className="text-white text-lg font-semibold">Command Center</h2>
                      {loading && <span className="text-xs text-gray-500">...</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Real-time life metrics</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleRefresh}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-gray-400 hover:text-white"
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    </motion.button>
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

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* Development Section - Compact */}
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Code2 className="h-4 w-4 text-[#0070f3]" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Development</h3>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                    <div className="grid grid-cols-2 gap-4">
                      <div title="Projects I'm currently juggling like a caffeinated octopus">
                        <div className="flex items-center gap-2 mb-1">
                          <Layers className="h-4 w-4 text-[#0070f3]" />
                          <span className="text-xs text-gray-500">Projects</span>
                        </div>
                        <p className="text-xl font-bold text-white">{system.activeProjects}</p>
                        <p className="text-xs text-emerald-400">{system.projectTrend}</p>
                      </div>
                      <div title="Evidence that I do, in fact, write code sometimes">
                        <div className="flex items-center gap-2 mb-1">
                          <GitCommit className="h-4 w-4 text-[#0070f3]" />
                          <span className="text-xs text-gray-500">Commits (2w)</span>
                        </div>
                        <p className="text-xl font-bold text-white">{system.codeCommits}</p>
                        <p className={`text-xs ${system.commitTrend.startsWith('+') ? 'text-emerald-400' : 'text-red-400'}`}>
                          {system.commitTrend}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Productivity Section - Notion */}
                <section>
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Productivity</h3>
                    <span className="text-[10px] text-gray-600 ml-auto">Notion</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c] p-4 backdrop-blur-xl">
                    <div className="flex items-center gap-4">
                      <CircularProgress 
                        value={Math.round(gtd.velocityPercentage)} 
                        label="" 
                      />
                      <div className="flex-1 space-y-3">
                        <div title="Tasks I've actually finished vs tasks I've optimistically added">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-400">Tasks</span>
                            <span className="text-white">{gtd.tasksCompleted}/{gtd.totalTasks}</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                            <motion.div
                              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                              initial={{ width: 0 }}
                              animate={{ width: `${gtd.velocityPercentage}%` }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                            />
                          </div>
                        </div>
                        <div className="flex justify-between text-xs" title="How many tasks I crush per day (when I'm not watching YouTube)">
                          <span className="text-gray-500">Velocity</span>
                          <span className="text-white">{gtd.averageVelocity.toFixed(1)}/day</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500">Sync</span>
                          <span className={gtd.syncStatus === 'Active' ? 'text-emerald-400' : 'text-gray-400'}>
                            {gtd.syncStatus}
                          </span>
                        </div>
                      </div>
                    </div>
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
                    {/* Recovery Bar */}
                    <div title="How close I am to being a functional human again">
                      <StatusBar
                        label="Recovery"
                        status={gym.status}
                        percentage={gym.recoveryPercentage}
                      />
                    </div>
                    
                    {/* Stats Grid - Compact */}
                    <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/5">
                      <div title="Days in a row I've convinced myself to leave the house">
                        <div className="flex items-center gap-1 mb-1">
                          <Flame className="h-3 w-3 text-orange-400" />
                          <span className="text-[10px] text-gray-500">Streak</span>
                        </div>
                        <p className="text-sm font-semibold text-white">{gym.currentStreak}d</p>
                      </div>
                      <div title="Total time spent pretending I know what I'm doing at the gym">
                        <div className="flex items-center gap-1 mb-1">
                          <Clock className="h-3 w-3 text-blue-400" />
                          <span className="text-[10px] text-gray-500">Month</span>
                        </div>
                        <p className="text-sm font-semibold text-white">
                          {Math.floor(gym.totalMinutesThisMonth / 60)}h {gym.totalMinutesThisMonth % 60}m
                        </p>
                      </div>
                      <div title="Average time before I give up and hit the sauna">
                        <div className="flex items-center gap-1 mb-1">
                          <Activity className="h-3 w-3 text-emerald-400" />
                          <span className="text-[10px] text-gray-500">Avg</span>
                        </div>
                        <p className="text-sm font-semibold text-white">{Math.round(gym.averageSessionMinutes)}m</p>
                      </div>
                    </div>

                    {/* Recent PRs - Compact */}
                    {gym.recentPRs.length > 0 && (
                      <div className="pt-3 border-t border-white/5">
                        <div className="flex items-center gap-1 mb-2" title="Weights I've lifted exactly once and will never attempt again">
                          <Trophy className="h-3 w-3 text-yellow-400" />
                          <span className="text-[10px] text-gray-500 uppercase">Recent PRs</span>
                        </div>
                        <div className="space-y-1">
                          {gym.recentPRs.slice(0, 3).map((pr, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <span className="text-gray-400 truncate max-w-[120px]">{pr.exerciseName}</span>
                              <span className="text-white">
                                {pr.weight}kg×{pr.reps}
                                {pr.isNew && <span className="ml-1 text-emerald-400">✨</span>}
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
              <div className="sticky bottom-0 border-t border-white/10 bg-[#0a0a0f]/95 px-6 py-3 backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs text-gray-600 font-mono">
                  <span>
                    <span className="text-[#0070f3]">$</span> status: <span className="text-emerald-500">live</span>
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
