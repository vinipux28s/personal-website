import { useEffect, useState, useRef } from 'react';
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
  repository: string;
  workflowName: string;
  status: string;
  branch: string;
  lastRun: string;
  url: string;
}

export interface RecentActivity {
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

export interface SystemStatusResponse {
  gtd: GtdMetrics;
  gym: GymStatus;
  system: any;
  timestamp: string;
}

export interface UseSystemStatusResult {
  status: SystemStatusResponse | null;
  gtdVelocity: number | null;
  githubDashboard: GitHubDashboard | null;
  isConnected: boolean;
  loading: boolean;
  error: string | null;
  lastSynced: Date | null;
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
  const [githubDashboard, setGithubDashboard] = useState<GitHubDashboard | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  
  // Refs to track previous values for change detection
  const prevGymRef = useRef<GymStatus | null>(null);
  const prevGitHubRef = useRef<GitHubDashboard | null>(null);
  const prevGtdVelocityRef = useRef<number | null>(null);
  const prevGtdCompletedRef = useRef<number | null>(null);
  const prevActiveProjectsRef = useRef<number | null>(null);
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    const fetchInitialStatus = async () => {
      try {
        const [statusData, githubData] = await Promise.all([
          apiFetch<SystemStatusResponse>(apiConfig.endpoints.systemStatus),
          apiFetch<GitHubDashboard>(`${apiConfig.endpoints.systemStatus}/github`).catch(() => null)
        ]);
        console.log('Fetched initial system status:', statusData);
        console.log('Fetched GitHub dashboard:', githubData);
        
        setStatus(statusData);
        setGithubDashboard(githubData);
        
        // Set lastSynced from status timestamp or current time
        if (statusData?.timestamp) {
          setLastSynced(new Date(statusData.timestamp));
        } else {
          setLastSynced(new Date());
        }
        
        // Store initial values (no toast on first load)
        prevGymRef.current = statusData?.gym ?? null;
        prevGitHubRef.current = githubData;
        prevGtdVelocityRef.current = statusData?.gtd?.averageVelocity ?? null;
        prevGtdCompletedRef.current = statusData?.gtd?.tasksCompleted ?? null;
        prevActiveProjectsRef.current = statusData?.system?.activeProjects ?? null;
        
        setLoading(false);
        setError(null);
        
        // Mark initial load complete after delay
        setTimeout(() => { isInitialLoadRef.current = false; }, 2000);
      } catch (err) {
        console.error('Error fetching initial system status:', err);
        setError('Failed to fetch status data');
        setLoading(false);
        isInitialLoadRef.current = false;
      }
    };

    fetchInitialStatus();

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(apiConfig.signalR.systemHealthHub)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    connection.on('ReceiveSystemStatus', (newStatus: SystemStatusResponse) => {
      console.log('Received full system status update:', newStatus);
      setStatus(newStatus);
      setLoading(false);
    });

    // Gym update with REAL change detection
    connection.on('ReceiveGymStatus', (gymStatus: GymStatus) => {
      console.log('Received gym status update:', gymStatus);
      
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

    // GitHub update with REAL change detection
    connection.on('ReceiveGitHubDashboard', (data: any) => {
      console.log('Received GitHub dashboard update (raw):', data);
      
      // Handle both camelCase and PascalCase from backend
      const dashboard: GitHubDashboard = data.commitStats 
        ? data
        : {
            commitStats: { 
              totalCommits: data.totalCommits ?? data.TotalCommits ?? 0, 
              trend: data.commitTrend ?? data.CommitTrend ?? '+0%' 
            },
            codingStreak: {
              currentStreak: data.currentStreak ?? data.CurrentStreak ?? 0,
              longestStreak: data.longestStreak ?? data.LongestStreak ?? 0,
              recentContributions: data.recentContributions ?? data.RecentContributions ?? []
            },
            buildStatuses: data.buildStatuses ?? data.BuildStatuses ?? [],
            recentActivities: data.recentActivities ?? data.RecentActivities ?? []
          };
      
      console.log('Parsed GitHub dashboard:', dashboard);
      
      const prev = prevGitHubRef.current;
      
      // Only show toast if data actually changed - separate toasts for specific targeting
      if (!isInitialLoadRef.current && prev) {
        // Check commits change
        const newCommits = dashboard.commitStats?.totalCommits ?? 0;
        const oldCommits = prev.commitStats?.totalCommits ?? 0;
        if (newCommits !== oldCommits) {
          const diff = newCommits - oldCommits;
          showChangeToast('github', `${diff > 0 ? '+' : ''}${diff} commit${Math.abs(diff) !== 1 ? 's' : ''} → ${newCommits}`, 'github-commits');
        }
        
        // Check streak change
        const newStreak = dashboard.codingStreak?.currentStreak ?? 0;
        const oldStreak = prev.codingStreak?.currentStreak ?? 0;
        if (newStreak !== oldStreak) {
          showChangeToast('github', `Coding streak → ${newStreak}d`, 'github-streak');
        }
        
        // Check for new activities
        const oldActivityUrls = new Set(prev.recentActivities?.map(a => a.url) ?? []);
        const newActivities = dashboard.recentActivities?.filter(a => !oldActivityUrls.has(a.url)) ?? [];
        if (newActivities.length > 0) {
          showChangeToast('github', `${newActivities.length} new activit${newActivities.length !== 1 ? 'ies' : 'y'}`, 'github-activity');
        }
      }
      
      prevGitHubRef.current = dashboard;
      setGithubDashboard(dashboard);
      setLastSynced(new Date());
    });

    // Full GTD metrics update (includes completed, total, velocity)
    connection.on('ReceiveGtdMetrics', (metrics: GtdMetrics) => {
      console.log('Received GTD metrics update:', metrics);
      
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
      console.log('Received GTD velocity update (legacy):', velocity);
      prevGtdVelocityRef.current = velocity;
      setGtdVelocity(velocity);
    });

    // Project metrics update
    connection.on('ReceiveProjectMetrics', (metrics: { activeProjects: number; projectsCreatedLast30Days: number; monthlyDelta: string }) => {
      console.log('Received Project metrics update:', metrics);
      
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
          activeProjects: metrics.activeProjects,
          projectTrend: metrics.monthlyDelta
        },
        timestamp: new Date().toISOString() 
      } : prev);
      setLastSynced(new Date());
    });

    // Task event (created, completed, etc.)
    connection.on('ReceiveTaskEvent', (event: { taskTitle: string; action: number; projectName?: string }) => {
      console.log('Received task event:', event);
      
      if (!isInitialLoadRef.current) {
        // action: 0 = Created, 1 = Updated, 2 = Completed, 3 = Deleted
        const actionLabels: Record<number, { icon: string; label: string }> = {
          0: { icon: '📋', label: 'New task' },
          1: { icon: '🔄', label: 'Updated' },
          2: { icon: '✅', label: 'Completed' },
          3: { icon: '🗑️', label: 'Deleted' },
        };
        
        const actionInfo = actionLabels[event.action] ?? { icon: '📋', label: 'Task' };
        const projectSuffix = event.projectName ? ` (${event.projectName})` : '';
        
        // Only show toast for Created and Completed actions
        if (event.action === 0 || event.action === 2) {
          showChangeToast('gtd', `${actionInfo.icon} ${actionInfo.label}: ${event.taskTitle}${projectSuffix}`, 'gtd-completed');
        }
      }
    });

    const startConnection = async () => {
      try {
        await connection.start();
        setIsConnected(true);
        console.log('Connected to SystemHealthHub');
      } catch (err) {
        console.error('Error connecting to SystemHealthHub:', err);
        setIsConnected(false);
        setLoading(false);
      }
    };

    startConnection();

    return () => { connection.stop(); };
  }, []);

  return { status, gtdVelocity, githubDashboard, isConnected, loading, error, lastSynced };
}
