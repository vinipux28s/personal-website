import { useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';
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

export type UpdateNotification = {
  id: string;
  type: 'gym' | 'github' | 'gtd';
  title: string;
  message: string;
  timestamp: Date;
};

export interface UseSystemStatusResult {
  status: SystemStatusResponse | null;
  gtdVelocity: number | null;
  githubDashboard: GitHubDashboard | null;
  isConnected: boolean;
  loading: boolean;
  error: string | null;
  notifications: UpdateNotification[];
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
}

export function useSystemStatus(): UseSystemStatusResult {
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [gtdVelocity, setGtdVelocity] = useState<number | null>(null);
  const [githubDashboard, setGithubDashboard] = useState<GitHubDashboard | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<UpdateNotification[]>([]);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const addNotification = (type: UpdateNotification['type'], title: string, message: string) => {
    // Don't show notifications during initial load
    if (isInitialLoad) return;
    
    const notification: UpdateNotification = {
      id: `${type}-${Date.now()}`,
      type,
      title,
      message,
      timestamp: new Date(),
    };
    setNotifications(prev => [...prev, notification]);
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  useEffect(() => {
    // Fetch initial status via HTTP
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
        setLoading(false);
        setError(null);
        // Mark initial load as complete after a short delay
        setTimeout(() => setIsInitialLoad(false), 2000);
      } catch (err) {
        console.error('Error fetching initial system status:', err);
        setError('Failed to fetch status data');
        setLoading(false);
        setIsInitialLoad(false);
      }
    };

    fetchInitialStatus();

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(apiConfig.signalR.systemHealthHub)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Full status update (rarely used now)
    connection.on('ReceiveSystemStatus', (newStatus: SystemStatusResponse) => {
      console.log('Received full system status update:', newStatus);
      setStatus(newStatus);
      setLoading(false);
    });

    // Partial update: Gym data only (merge with existing)
    connection.on('ReceiveGymStatus', (gymStatus: GymStatus) => {
      console.log('Received gym status update:', gymStatus);
      setStatus(prev => {
        // Generate notification with meaningful info
        const streakInfo = gymStatus.currentStreak > 0 ? `${gymStatus.currentStreak} day streak` : '';
        const recoveryInfo = `${gymStatus.recoveryPercentage}% recovery`;
        addNotification('gym', '🏋️ Gym Data Updated', `${streakInfo}${streakInfo ? ' • ' : ''}${recoveryInfo}`);
        return prev ? { ...prev, gym: gymStatus, timestamp: new Date().toISOString() } : prev;
      });
    });

    // Partial update: GitHub dashboard (merge with existing)
    // Backend sends GitHubDashboardData format, convert to GitHubDashboard
    connection.on('ReceiveGitHubDashboard', (data: any) => {
      console.log('Received GitHub dashboard update:', data);
      // Handle both formats - direct GitHubDashboardData and nested GitHubDashboard
      const dashboard: GitHubDashboard = data.commitStats 
        ? data  // Already in GitHubDashboard format
        : {
            // Convert from GitHubDashboardData format
            commitStats: { 
              totalCommits: data.totalCommits ?? 0, 
              trend: data.commitTrend ?? '+0%' 
            },
            codingStreak: {
              currentStreak: data.currentStreak ?? 0,
              longestStreak: data.longestStreak ?? 0,
              recentContributions: data.recentContributions ?? []
            },
            buildStatuses: data.buildStatuses ?? [],
            recentActivities: data.recentActivities ?? []
          };
      
      // Generate notification
      const commits = dashboard.commitStats?.totalCommits ?? data.totalCommits ?? 0;
      const trend = dashboard.commitStats?.trend ?? data.commitTrend ?? '+0%';
      const streak = dashboard.codingStreak?.currentStreak ?? data.currentStreak ?? 0;
      addNotification('github', '🐙 GitHub Data Updated', `${commits} commits (${trend}) • ${streak}d streak`);
      
      setGithubDashboard(dashboard);
    });

    connection.on('ReceiveGtdVelocity', (velocity: number) => {
      console.log('Received GTD velocity update:', velocity);
      addNotification('gtd', '📋 GTD Velocity Updated', `${velocity.toFixed(1)} tasks/day`);
      setGtdVelocity(velocity);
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

    return () => {
      connection.stop();
    };
  }, []);

  return { status, gtdVelocity, githubDashboard, isConnected, loading, error, notifications, dismissNotification, clearNotifications };
}
