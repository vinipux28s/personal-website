import { useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { apiConfig } from '../api/config';

export interface GymStatus {
  currentStreak: number;
  sleepQuality: number;
  recoveryPercentage: number;
  status: string;
}

export interface SystemStatusResponse {
  gtd: any; // Define properly if needed
  gym: GymStatus;
  system: any; // Define properly if needed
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
        // If we don't get an immediate update, we might want to fetch initial state via API
        // For now, we'll just set loading to false after a timeout if no data comes in
        setTimeout(() => setLoading(false), 2000);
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
