import { useState, useEffect, useCallback } from 'react';
import { apiConfig, apiFetch } from './config';
import type { SystemStatusResponse, AchievementsResponse, GtdMetrics, GymStatus } from '../types/api';

// Default fallback data for when API is unavailable
const defaultSystemStatus: SystemStatusResponse = {
  gtd: {
    tasksCompleted: 42,
    totalTasks: 54,
    velocityPercentage: 78,
    averageVelocity: 8.4,
    syncStatus: 'Active',
    lastSync: new Date().toISOString(),
  },
  gym: {
    currentStreak: 5,
    sleepQuality: 8.2,
    recoveryPercentage: 92,
    status: 'Optimal',
    recentWorkouts: [],
  },
  system: {
    activeProjects: 3,
    codeCommits: 247,
    uptimePercentage: 99.9,
    commitTrend: '+18%',
    projectTrend: '+2 this month',
  },
  timestamp: new Date().toISOString(),
};

interface UseSystemStatusResult {
  data: SystemStatusResponse | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch and poll system status from the backend API
 * Falls back to default data if API is unavailable
 */
export function useSystemStatus(pollingInterval = 30000): UseSystemStatusResult {
  const [data, setData] = useState<SystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const response = await apiFetch<SystemStatusResponse>(apiConfig.endpoints.systemStatus);
      setData(response);
      setError(null);
    } catch (err) {
      console.warn('Failed to fetch system status, using fallback data:', err);
      setData(defaultSystemStatus);
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();

    // Set up polling
    const intervalId = setInterval(fetchStatus, pollingInterval);

    return () => clearInterval(intervalId);
  }, [fetchStatus, pollingInterval]);

  return { data, loading, error, refetch: fetchStatus };
}

interface UseGtdMetricsResult {
  data: GtdMetrics | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook to fetch GTD metrics specifically
 */
export function useGtdMetrics(): UseGtdMetricsResult {
  const [data, setData] = useState<GtdMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchGtd = async () => {
      try {
        const response = await apiFetch<GtdMetrics>(apiConfig.endpoints.gtdMetrics);
        setData(response);
        setError(null);
      } catch (err) {
        console.warn('Failed to fetch GTD metrics:', err);
        setData(defaultSystemStatus.gtd);
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    };

    fetchGtd();
  }, []);

  return { data, loading, error };
}

interface UseGymStatusResult {
  data: GymStatus | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook to fetch Gym status specifically
 */
export function useGymStatus(): UseGymStatusResult {
  const [data, setData] = useState<GymStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchGym = async () => {
      try {
        const response = await apiFetch<GymStatus>(apiConfig.endpoints.gymStatus);
        setData(response);
        setError(null);
      } catch (err) {
        console.warn('Failed to fetch Gym status:', err);
        setData(defaultSystemStatus.gym);
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    };

    fetchGym();
  }, []);

  return { data, loading, error };
}

interface UseAchievementsResult {
  data: AchievementsResponse | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook to fetch achievements from the backend API
 */
export function useAchievements(featuredOnly = false): UseAchievementsResult {
  const [data, setData] = useState<AchievementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const endpoint = featuredOnly
          ? apiConfig.endpoints.featuredAchievements
          : apiConfig.endpoints.achievements;
        const response = await apiFetch<AchievementsResponse>(endpoint);
        setData(response);
        setError(null);
      } catch (err) {
        console.warn('Failed to fetch achievements:', err);
        setError(err instanceof Error ? err : new Error('Unknown error'));
      } finally {
        setLoading(false);
      }
    };

    fetchAchievements();
  }, [featuredOnly]);

  return { data, loading, error };
}
