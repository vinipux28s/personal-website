import { useEffect, useRef, useState, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { apiConfig } from './config';
import type { Comment, CommentMessage, ReactionMessage } from '../types/guestbook';
import { useAuth } from '../context/AuthContext';

interface UseGuestbookHubOptions {
  autoConnect?: boolean;
  reconnectInterval?: number;
}

interface UseGuestbookHubResult {
  comments: Comment[];
  activeConnections: number;
  isConnected: boolean;
  connectionError: Error | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  setComments: React.Dispatch<React.SetStateAction<Comment[]>>;
}

/**
 * Hook for connecting to the GuestbookHub SignalR hub
 * Provides real-time comment and reaction synchronization
 */
export function useGuestbookHub(options: UseGuestbookHubOptions = {}): UseGuestbookHubResult {
  const { autoConnect = false, reconnectInterval = 5000 } = options;
  const { token } = useAuth();

  const [comments, setComments] = useState<Comment[]>([]);
  const [activeConnections, setActiveConnections] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<Error | null>(null);

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const connect = useCallback(async () => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      const connection = new signalR.HubConnectionBuilder()
        .withUrl(`${apiConfig.baseUrl}/hubs/guestbook`, {
          withCredentials: true,
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.ServerSentEvents,
          accessTokenFactory: () => token || '',
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: () => reconnectInterval,
        })
        .configureLogging(signalR.LogLevel.Information)
        .build();

      // Handle new comments
      connection.on('CommentAdded', (message: CommentMessage) => {
        console.log('New comment received:', message);
        setComments(prev => {
          // Avoid duplicates by checking if comment already exists
          if (prev.some(c => c.id === message.comment.id)) {
            return prev;
          }
          return [message.comment, ...prev];
        });
      });

      // Handle new reactions
      connection.on('ReactionAdded', (message: ReactionMessage) => {
        console.log('New reaction received:', message);
        setComments(prev => prev.map(comment => {
          if (comment.id === message.commentId) {
            // Avoid duplicates
            if (comment.reactions.some(r => r.id === message.reaction.id)) {
              return comment;
            }
            return {
              ...comment,
              reactions: [...comment.reactions, message.reaction]
            };
          }
          return comment;
        }));
      });

      // Handle connection updates
      connection.on('ConnectionUpdate', (data: { activeConnections: number }) => {
        setActiveConnections(data.activeConnections);
      });

      connection.onreconnecting(() => {
        setIsConnected(false);
        setConnectionError(new Error('Reconnecting...'));
      });

      connection.onreconnected(() => {
        setIsConnected(true);
        setConnectionError(null);
      });

      connection.onclose((error) => {
        setIsConnected(false);
        setConnectionError(error || new Error('Connection closed'));

        // Auto-reconnect
        if (autoConnect && reconnectTimeoutRef.current === null) {
          reconnectTimeoutRef.current = window.setTimeout(() => {
            reconnectTimeoutRef.current = null;
            connect();
          }, reconnectInterval);
        }
      });

      await connection.start();
      connectionRef.current = connection;
      setIsConnected(true);
      setConnectionError(null);

      console.log('Connected to GuestbookHub');
    } catch (error) {
      console.error('Failed to connect to GuestbookHub:', error);
      setConnectionError(error as Error);
      setIsConnected(false);

      // Auto-reconnect on failure
      if (autoConnect && reconnectTimeoutRef.current === null) {
        reconnectTimeoutRef.current = window.setTimeout(() => {
          reconnectTimeoutRef.current = null;
          connect();
        }, reconnectInterval);
      }
    }
  }, [autoConnect, reconnectInterval]);

  const disconnect = useCallback(async () => {
    if (reconnectTimeoutRef.current !== null) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (connectionRef.current) {
      await connectionRef.current.stop();
      connectionRef.current = null;
      setIsConnected(false);
    }
  }, []);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  return {
    comments,
    activeConnections,
    isConnected,
    connectionError,
    connect,
    disconnect,
    setComments,
  };
}
