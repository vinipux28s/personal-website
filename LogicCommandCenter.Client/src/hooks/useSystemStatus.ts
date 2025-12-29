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

export interface SystemStatusResponse {
  gtd: GtdMetrics;
  gym: GymStatus;
  system: any;
  timestamp: string;
}

export interface UseSystemStatusResult {
  status: SystemStatusResponse | null;
  gtdVelocity: number | null;
  isConnected: boolean;
  loading: boolean;
}

export function useSystemStatus(): UseSystemStatusResult {
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [gtdVelocity, setGtdVelocity] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch initial status via HTTP
    const fetchInitialStatus = async () => {
      try {
        const data = await apiFetch<SystemStatusResponse>(apiConfig.endpoints.systemStatus);
        console.log('Fetched initial system status:', data);
        setStatus(data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching initial system status:', err);
        // Don't set loading to false here, let the timeout or SignalR handle it
        // or maybe set it to false so we show *something* (even if null)
      }
    };

    fetchInitialStatus();

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(apiConfig.signalR.systemHealthHub)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    connection.on('ReceiveSystemStatus', (newStatus: SystemStatusResponse) => {
      console.log('Received system status update:', newStatus);
      setStatus(newStatus);
      setLoading(false);
    });

    connection.on('ReceiveGtdVelocity', (velocity: number) => {
      console.log('Received GTD velocity update:', velocity);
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

  return { status, gtdVelocity, isConnected, loading };
}
