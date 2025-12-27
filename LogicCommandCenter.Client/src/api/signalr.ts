import { useEffect, useRef, useState, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { apiConfig } from './config';
import type { LogicNode, NodeUpdateMessage, ConnectionMessage } from '../types/api';

interface UseLogicHubOptions {
  autoConnect?: boolean;
  reconnectInterval?: number;
}

interface UseLogicHubResult {
  nodes: LogicNode[];
  activeConnections: number;
  isConnected: boolean;
  connectionError: Error | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  updateNodePosition: (nodeId: number, x: number, y: number, vx: number, vy: number) => Promise<void>;
  addNode: (x: number, y: number, label?: string, nodeType?: string) => Promise<void>;
  removeNode: (nodeId: number) => Promise<void>;
}

/**
 * Hook for connecting to the LogicHub SignalR hub
 * Provides real-time node mesh synchronization
 */
export function useLogicHub(options: UseLogicHubOptions = {}): UseLogicHubResult {
  const { autoConnect = true, reconnectInterval = 5000 } = options;
  
  const [nodes, setNodes] = useState<LogicNode[]>([]);
  const [activeConnections, setActiveConnections] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<Error | null>(null);
  
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const createConnection = useCallback(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(apiConfig.signalR.logicHub, {
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: () => reconnectInterval,
      })
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    // Handle initial node state
    connection.on('InitializeNodes', (initialNodes: LogicNode[]) => {
      console.log('[LogicHub] Received initial nodes:', initialNodes.length);
      setNodes(initialNodes);
    });

    // Handle node updates from other clients
    connection.on('NodeUpdated', (message: NodeUpdateMessage) => {
      console.log('[LogicHub] Node updated:', message);
      setNodes(prev => 
        prev.map(node => 
          node.id === message.node.id ? message.node : node
        )
      );
    });

    // Handle new nodes
    connection.on('NodeAdded', (message: NodeUpdateMessage) => {
      console.log('[LogicHub] Node added:', message);
      setNodes(prev => [...prev, message.node]);
    });

    // Handle node removal
    connection.on('NodeRemoved', (message: NodeUpdateMessage) => {
      console.log('[LogicHub] Node removed:', message);
      setNodes(prev => prev.filter(node => node.id !== message.node.id));
    });

    // Handle connection updates
    connection.on('ConnectionUpdate', (message: ConnectionMessage) => {
      console.log('[LogicHub] Connection update:', message);
      setActiveConnections(message.activeConnections);
    });

    // Handle pong responses
    connection.on('Pong', (timestamp: string) => {
      console.log('[LogicHub] Pong received:', timestamp);
    });

    // Connection state changes
    connection.onreconnecting((error) => {
      console.warn('[LogicHub] Reconnecting...', error);
      setIsConnected(false);
    });

    connection.onreconnected((connectionId) => {
      console.log('[LogicHub] Reconnected:', connectionId);
      setIsConnected(true);
      setConnectionError(null);
    });

    connection.onclose((error) => {
      console.warn('[LogicHub] Connection closed:', error);
      setIsConnected(false);
      if (error) {
        setConnectionError(error);
      }
    });

    return connection;
  }, [reconnectInterval]);

  const connect = useCallback(async () => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      if (!connectionRef.current) {
        connectionRef.current = createConnection();
      }

      await connectionRef.current.start();
      console.log('[LogicHub] Connected successfully');
      setIsConnected(true);
      setConnectionError(null);
    } catch (error) {
      console.error('[LogicHub] Connection failed:', error);
      setConnectionError(error instanceof Error ? error : new Error('Connection failed'));
      setIsConnected(false);

      // Schedule reconnection attempt
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      reconnectTimeoutRef.current = window.setTimeout(() => {
        console.log('[LogicHub] Attempting reconnection...');
        connect();
      }, reconnectInterval);
    }
  }, [createConnection, reconnectInterval]);

  const disconnect = useCallback(async () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (connectionRef.current) {
      await connectionRef.current.stop();
      connectionRef.current = null;
      setIsConnected(false);
    }
  }, []);

  const updateNodePosition = useCallback(async (
    nodeId: number,
    x: number,
    y: number,
    vx: number,
    vy: number
  ) => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      try {
        await connectionRef.current.invoke('UpdateNodePosition', nodeId, x, y, vx, vy);
      } catch (error) {
        console.error('[LogicHub] Failed to update node position:', error);
      }
    }
  }, []);

  const addNode = useCallback(async (
    x: number,
    y: number,
    label?: string,
    nodeType?: string
  ) => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      try {
        await connectionRef.current.invoke('AddNode', x, y, label, nodeType);
      } catch (error) {
        console.error('[LogicHub] Failed to add node:', error);
      }
    }
  }, []);

  const removeNode = useCallback(async (nodeId: number) => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      try {
        await connectionRef.current.invoke('RemoveNode', nodeId);
      } catch (error) {
        console.error('[LogicHub] Failed to remove node:', error);
      }
    }
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  return {
    nodes,
    activeConnections,
    isConnected,
    connectionError,
    connect,
    disconnect,
    updateNodePosition,
    addNode,
    removeNode,
  };
}
