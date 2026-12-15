import { useEffect, useState, useRef, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { toast } from 'sonner';
import { apiConfig, apiFetch } from '../api/config';

export interface PersonalRecord {
  exerciseId: number;
  exerciseName: string;
  weight: number;
  reps: number;
  date: string;
  isNew: boolean;
}

export interface GymStatus {
  currentStreak: number;
  sleepQuality: number;
  recoveryPercentage: number;
  status: string;
  totalMinutesThisMonth: number;
  averageSessionMinutes: number;
  recentPRs: PersonalRecord[];
}

export interface GtdMetrics {
  tasksCompleted: number;
  totalTasks: number;
  velocityPercentage: number;
  averageVelocity: number;
  syncStatus: string;
}

// GitHub Dashboard Types
export interface ContributionDay {
  date: string;
  count: number;
}

export interface CodingStreak {
  currentStreak: number;
  longestStreak: number;
  recentContributions: ContributionDay[];
}

export interface BuildStatus {
  provider?: 'github' | 'gitlab';
  repository: string;
  workflowName: string;
  status: string;
  branch: string;
  lastRun: string;
  url: string;
}

export interface RecentActivity {
  id?: string;
  provider?: 'github' | 'gitlab';
  type: string;
  repository: string;
  title: string;
  url: string;
  timestamp: string;
}

export interface GitHubDashboard {
  commitStats: { totalCommits: number; trend: string };
  codingStreak: CodingStreak;
  buildStatuses: BuildStatus[];
  recentActivities: RecentActivity[];
}

export interface DevelopmentDashboard extends GitHubDashboard {
  providers: { provider: 'github' | 'gitlab'; status: 'pending' | 'ready' | 'incomplete' | 'stale' | 'unavailable'; lastSuccessAt: string | null }[];
  lastUpdated: string | null;
}

export interface SystemStatusResponse {
  gtd: GtdMetrics;
  gym: GymStatus;
  system: any;
  timestamp: string;
}

export interface SystemStatusSnapshot {
  developmentData?: DevelopmentDashboard | null;
  gymStatus?: GymStatus | null;
  gtdMetrics?: GtdMetrics | null;
  timestamp?: string;
}

export interface UseSystemStatusResult {
  status: SystemStatusResponse | null;
  gtdVelocity: number | null;
  developmentDashboard: DevelopmentDashboard | null;
  isConnected: boolean;
  loading: boolean;
  error: string | null;
  lastSynced: Date | null;
  refreshStatus: () => Promise<void>;
  applySnapshot: (snapshot: SystemStatusSnapshot) => void;
}

// Custom event to trigger panel navigation
export const NAVIGATE_TO_SECTION_EVENT = 'navigateToSection';

export interface NavigateToSectionDetail {
  section: 'gym' | 'github' | 'gtd';
  targetElement?: string; // Specific element ID to highlight
}

// Show toast only when data actually changes
function showChangeToast(
  type: 'gym' | 'github' | 'gtd',
  description: string,
  targetElement?: string
) {
  const config = {
    gym: { icon: '🏋️', title: 'Gym Updated' },
    github: { icon: '🐙', title: 'GitHub Updated' },
    gtd: { icon: '📋', title: 'Tasks Updated' },
  }[type];

  toast(config.title, {
    description,
    icon: config.icon,
    duration: 5000,
    action: {
      label: 'View',
      onClick: () => {
        // Dispatch custom event that SystemStatus listens for
        window.dispatchEvent(new CustomEvent<NavigateToSectionDetail>(
          NAVIGATE_TO_SECTION_EVENT,
          { detail: { section: type, targetElement } }
        ));
      },
    },
  });
}

export function useSystemStatus(): UseSystemStatusResult {
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [gtdVelocity, setGtdVelocity] = useState<number | null>(null);
  const [developmentDashboard, setDevelopmentDashboard] = useState<DevelopmentDashboard | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  
  // Refs to track previous values for change detection
  const prevGymRef = useRef<GymStatus | null>(null);
  const developmentRevision = useRef(0);
  const prevGtdVelocityRef = useRef<number | null>(null);
  const prevGtdCompletedRef = useRef<number | null>(null);
  const prevActiveProjectsRef = useRef<number | null>(null);
  const isInitialLoadRef = useRef(true);

  const fetchLatestStatus = useCallback(async () => {
    try {
      const revision = developmentRevision.current;
      const [statusData, developmentData] = await Promise.all([
        apiFetch<SystemStatusResponse>(apiConfig.endpoints.systemStatus),
        apiFetch<DevelopmentDashboard>(`${apiConfig.endpoints.systemStatus}/development`).then(data => Array.isArray(data?.providers) ? data : null).catch(() => null)
      ]);

      setStatus(statusData);
      if (revision === developmentRevision.current && developmentData) setDevelopmentDashboard(developmentData);

      if (statusData?.timestamp) {
        setLastSynced(new Date(statusData.timestamp));
      } else {
        setLastSynced(new Date());
      }

      prevGymRef.current = statusData?.gym ?? null;
      prevGtdVelocityRef.current = statusData?.gtd?.averageVelocity ?? null;
      prevGtdCompletedRef.current = statusData?.gtd?.tasksCompleted ?? null;
      prevActiveProjectsRef.current = statusData?.system?.activeProjects ?? null;

      setLoading(false);
      setError(null);
    } catch (err) {
      console.error('Error fetching system status:', err);
      setError('Failed to fetch status data');
      setLoading(false);
    }
  }, []);

  const applySnapshot = useCallback((snapshot: SystemStatusSnapshot) => {
    if (snapshot.developmentData && Array.isArray(snapshot.developmentData.providers)) {
      developmentRevision.current++;
      setDevelopmentDashboard(snapshot.developmentData);
    }
    if (snapshot.gymStatus || snapshot.gtdMetrics) {
      setStatus(prev => ({
        gtd: snapshot.gtdMetrics ?? prev?.gtd ?? { tasksCompleted: 0, totalTasks: 0, velocityPercentage: 0, averageVelocity: 0, syncStatus: 'Active' },
        gym: snapshot.gymStatus ?? prev?.gym ?? { currentStreak: 0, sleepQuality: 0, recoveryPercentage: 0, status: 'Unknown', totalMinutesThisMonth: 0, averageSessionMinutes: 0, recentPRs: [] },
        system: prev?.system ?? { activeProjects: 0, codeCommits: 0, commitTrend: '+0%' },
        timestamp: snapshot.timestamp ?? new Date().toISOString(),
      }));
    }
    setLastSynced(snapshot.timestamp ? new Date(snapshot.timestamp) : new Date());
    setError(null);
  }, []);

  useEffect(() => {
    void fetchLatestStatus().finally(() => {
      setTimeout(() => { isInitialLoadRef.current = false; }, 2000);
    });

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(apiConfig.signalR.systemHealthHub)
      .withAutomaticReconnect()
      .configureLogging(import.meta.env.DEV ? signalR.LogLevel.Warning : signalR.LogLevel.None)
      .build();

    connection.on('ReceiveSystemStatus', (newStatus: SystemStatusResponse) => {
      setStatus(newStatus);
      setLoading(false);
    });

    // Gym update with REAL change detection
    connection.on('ReceiveGymStatus', (gymStatus: GymStatus) => {
      
      const prev = prevGymRef.current;
      
      // Only show toast if data actually changed - track what changed for specific targeting
      if (!isInitialLoadRef.current && prev) {
        // Check streak change
        if (prev.currentStreak !== gymStatus.currentStreak) {
          const diff = gymStatus.currentStreak - prev.currentStreak;
          showChangeToast('gym', `Streak ${diff > 0 ? '+' : ''}${diff} → ${gymStatus.currentStreak}d`, 'gym-streak');
        }
        // Check recovery change
        if (prev.recoveryPercentage !== gymStatus.recoveryPercentage) {
          showChangeToast('gym', `Recovery now ${gymStatus.recoveryPercentage}%`, 'gym-recovery');
        }
        // Check minutes change
        if (prev.totalMinutesThisMonth !== gymStatus.totalMinutesThisMonth) {
          const diff = gymStatus.totalMinutesThisMonth - prev.totalMinutesThisMonth;
          if (diff > 0) showChangeToast('gym', `+${diff} min this month`, 'gym-minutes');
        }
        // Check for new PRs
        const prevPRIds = new Set(prev.recentPRs?.map(p => `${p.exerciseName}-${p.weight}-${p.reps}`) ?? []);
        const newPRs = gymStatus.recentPRs?.filter(p => !prevPRIds.has(`${p.exerciseName}-${p.weight}-${p.reps}`)) ?? [];
        if (newPRs.length > 0) {
          showChangeToast('gym', `🏆 ${newPRs.length} new PR${newPRs.length > 1 ? 's' : ''}!`, 'gym-prs');
        }
      }
      
      prevGymRef.current = gymStatus;
      setStatus(prev => prev ? { ...prev, gym: gymStatus, timestamp: new Date().toISOString() } : prev);
      setLastSynced(new Date());
    });

    // Server owns aggregation and commit notifications; duplicate snapshots never replay toasts.
    connection.on('ReceiveDevelopmentDashboard', (data: DevelopmentDashboard) => {
      developmentRevision.current++;
      setDevelopmentDashboard(data);
      if (data.lastUpdated) setLastSynced(new Date(data.lastUpdated));
    });

    // Full GTD metrics update (includes completed, total, velocity)
    connection.on('ReceiveGtdMetrics', (metrics: GtdMetrics) => {
      
      const prevVelocity = prevGtdVelocityRef.current;
      const prevCompleted = prevGtdCompletedRef.current;
      const newVelocity = metrics.averageVelocity;
      const newCompleted = metrics.tasksCompleted;
      
      if (!isInitialLoadRef.current) {
        // Show velocity change toast (only if rounded diff is non-zero)
        if (prevVelocity !== null) {
          const diff = newVelocity - prevVelocity;
          const roundedDiff = Math.round(diff * 10) / 10; // Round to 1 decimal
          if (roundedDiff !== 0) {
            showChangeToast('gtd', `${newVelocity.toFixed(1)} tasks/day (${roundedDiff > 0 ? '+' : ''}${roundedDiff.toFixed(1)})`, 'gtd-velocity');
          }
        }
        
        // Show tasks completed change toast
        if (prevCompleted !== null && prevCompleted !== newCompleted) {
          const diff = newCompleted - prevCompleted;
          showChangeToast('gtd', `${newCompleted} completed (${diff > 0 ? '+' : ''}${diff})`, 'gtd-completed');
        }
      }
      
      prevGtdVelocityRef.current = newVelocity;
      prevGtdCompletedRef.current = newCompleted;
      setGtdVelocity(newVelocity);
      
      // Update full status with new GTD metrics
      setStatus(prev => prev ? { 
        ...prev, 
        gtd: metrics, 
        timestamp: new Date().toISOString() 
      } : prev);
      setLastSynced(new Date());
    });

    // GTD velocity only (legacy - no toast, just update state)
    connection.on('ReceiveGtdVelocity', (velocity: number) => {
      prevGtdVelocityRef.current = velocity;
      setGtdVelocity(velocity);
    });

    // Project metrics update
    connection.on('ReceiveProjectMetrics', (metrics: { activeProjects: number }) => {
      
      const prevProjects = prevActiveProjectsRef.current;
      const newProjects = metrics.activeProjects;
      
      if (!isInitialLoadRef.current && prevProjects !== null && prevProjects !== newProjects) {
        const diff = newProjects - prevProjects;
        showChangeToast('gtd', `${newProjects} active projects (${diff > 0 ? '+' : ''}${diff})`, 'system-projects');
      }
      
      prevActiveProjectsRef.current = newProjects;
      
      // Update system section with new project count
      setStatus(prev => prev ? { 
        ...prev, 
        system: {
          ...prev.system,
          activeProjects: metrics.activeProjects
        },
        timestamp: new Date().toISOString() 
      } : prev);
      setLastSynced(new Date());
    });

    // Task event (created, completed, etc.)
    connection.on('ReceiveTaskEvent', (event: { taskTitle: string; action: number; projectName?: string }) => {
      
      if (!isInitialLoadRef.current) {
        // action: 0 = Created, 1 = Updated, 2 = Completed, 3 = Deleted
        if (event.action === 0) {
          showChangeToast('gtd', 'New task created', 'gtd-completed');
        } else if (event.action === 2) {
          showChangeToast('gtd', 'Task completed', 'gtd-completed');
        }
      }
    });

    const startConnection = async () => {
      try {
        await connection.start();
        setIsConnected(true);
      } catch (err) {
        if (import.meta.env.DEV) console.warn('Error connecting to SystemHealthHub:', err);
        setIsConnected(false);
        setLoading(false);
      }
    };

    startConnection();

    return () => { connection.stop(); };
  }, [fetchLatestStatus]);

  return { status, gtdVelocity, developmentDashboard, isConnected, loading, error, lastSynced, refreshStatus: fetchLatestStatus, applySnapshot };
}
