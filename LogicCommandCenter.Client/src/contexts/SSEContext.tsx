import React, { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { apiConfig } from '../api/config';

// ==================== Types ====================

export type NotificationType = 
  | 'PR_HIT' 
  | 'WORKOUT_COMPLETE' 
  | 'COMMIT_PUSHED' 
  | 'PR_ACTIVITY' 
  | 'TASK_COMPLETE' 
  | 'SYNC_SUCCESS' 
  | 'ERROR' 
  | 'INFO';

export type NotificationPriority = 'Low' | 'Normal' | 'High' | 'Critical';

export interface SSENotification {
  id: string;
  type: NotificationType;
  message: string;
  targetElementId?: string;
  targetSection?: 'gym' | 'github' | 'gtd';
  priority: NotificationPriority;
  timestamp: Date;
  autoDismiss: boolean;
  dismissAfterMs: number;
}

export interface SyncStatus {
  isSyncing: boolean;
  lastSynced: Date | null;
  sources: string[];
  hasNewData: boolean;
  error: string | null;
}

export interface SSEContextType {
  // Connection state
  isConnected: boolean;
  connectionError: string | null;
  
  // Sync state
  syncStatus: SyncStatus;
  lastSyncedText: string;
  triggerSync: (sources?: string[]) => Promise<{ success: boolean; message: string }>;
  
  // Notifications
  notifications: SSENotification[];
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
  
  // Interactive navigation
  scrollToElement: (elementId: string) => void;
  highlightedSection: 'gym' | 'github' | 'gtd' | null;
  setHighlightedSection: (section: 'gym' | 'github' | 'gtd' | null) => void;
  
  // Panel control
  isPanelOpen: boolean;
  setIsPanelOpen: (open: boolean) => void;
  navigateToSection: (section: 'gym' | 'github' | 'gtd', elementId?: string) => void;
}

// ==================== Context ====================

const SSEContext = createContext<SSEContextType | undefined>(undefined);

export const useSSE = () => {
  const context = useContext(SSEContext);
  if (!context) {
    throw new Error('useSSE must be used within an SSEProvider');
  }
  return context;
};

// ==================== Provider ====================

interface SSEProviderProps {
  children: ReactNode;
}

export const SSEProvider: React.FC<SSEProviderProps> = ({ children }) => {
  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  // Sync state
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isSyncing: false,
    lastSynced: null,
    sources: [],
    hasNewData: false,
    error: null,
  });
  
  // Notifications
  const [notifications, setNotifications] = useState<SSENotification[]>([]);
  
  // UI state
  const [highlightedSection, setHighlightedSection] = useState<'gym' | 'github' | 'gtd' | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  
  // Last synced text (auto-updates)
  const [lastSyncedText, setLastSyncedText] = useState('Never');
  
  // EventSource reference for cleanup
  const eventSourceRef = useRef<EventSource | null>(null);

  // ==================== Auto-update "Last synced" text ====================
  useEffect(() => {
    const updateLastSyncedText = () => {
      if (syncStatus.lastSynced) {
        setLastSyncedText(formatDistanceToNow(syncStatus.lastSynced, { addSuffix: true }));
      } else {
        setLastSyncedText('Never');
      }
    };
    
    updateLastSyncedText();
    const interval = setInterval(updateLastSyncedText, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, [syncStatus.lastSynced]);

  // ==================== SSE Connection ====================
  useEffect(() => {
    const connectSSE = () => {
      const sseUrl = `${apiConfig.baseUrl}/api/notifications/stream`;
      console.log('🔗 Connecting to SSE:', sseUrl);
      
      const eventSource = new EventSource(sseUrl);
      eventSourceRef.current = eventSource;
      
      eventSource.onopen = () => {
        console.log('✅ SSE connected');
        setIsConnected(true);
        setConnectionError(null);
      };
      
      eventSource.onerror = (error) => {
        console.error('❌ SSE error:', error);
        setIsConnected(false);
        setConnectionError('Connection lost. Reconnecting...');
        
        // EventSource will auto-reconnect, but let's track state
        eventSource.close();
        setTimeout(connectSSE, 3000); // Retry after 3 seconds
      };
      
      // Handle 'connected' event - initial handshake
      eventSource.addEventListener('connected', (event) => {
        const data = JSON.parse(event.data);
        console.log('📡 SSE handshake:', data);
        
        if (data.lastSynced) {
          setSyncStatus(prev => ({
            ...prev,
            lastSynced: new Date(data.lastSynced),
          }));
        }
      });
      
      // Handle 'snapshot' event - initial state
      eventSource.addEventListener('snapshot', (event) => {
        const data = JSON.parse(event.data);
        console.log('📦 SSE snapshot received:', data);
        
        // Extract last sync times
        const syncTimes = [data.lastHevySync, data.lastGitHubSync, data.lastNotionSync]
          .filter(Boolean)
          .map(t => new Date(t));
        
        if (syncTimes.length > 0) {
          setSyncStatus(prev => ({
            ...prev,
            lastSynced: new Date(Math.max(...syncTimes.map(d => d.getTime()))),
          }));
        }
      });
      
      // Handle 'sync_completed' event
      eventSource.addEventListener('sync_completed', (event) => {
        const data = JSON.parse(event.data);
        console.log('✅ Sync completed:', data);
        
        setSyncStatus({
          isSyncing: false,
          lastSynced: new Date(data.lastSyncTime || data.timestamp),
          sources: data.sources || [],
          hasNewData: data.hasNewData,
          error: null,
        });
        
        // Add notification for sync complete
        if (data.wasManualTrigger) {
          addNotification({
            type: data.hasNewData ? 'SYNC_SUCCESS' : 'INFO',
            message: data.hasNewData 
              ? '🔄 Synced! New data found.' 
              : '✅ Already up to date.',
            priority: 'Normal',
            autoDismiss: true,
            dismissAfterMs: 3000,
          });
        }
      });
      
      // Handle 'sync_error' event
      eventSource.addEventListener('sync_error', (event) => {
        const data = JSON.parse(event.data);
        console.error('❌ Sync error:', data);
        
        setSyncStatus(prev => ({
          ...prev,
          isSyncing: false,
          error: data.error,
        }));
        
        addNotification({
          type: 'ERROR',
          message: `⚠️ Sync failed: ${data.error}`,
          priority: 'High',
          autoDismiss: true,
          dismissAfterMs: 8000,
        });
      });
      
      // Handle 'notification' event - high-priority toast
      eventSource.addEventListener('notification', (event) => {
        const data = JSON.parse(event.data);
        console.log('🔔 Notification:', data);
        
        addNotification({
          type: data.type,
          message: data.notificationMessage || data.message,
          targetElementId: data.targetElementId,
          targetSection: data.targetSection,
          priority: data.priority || 'Normal',
          autoDismiss: data.autoDismiss ?? true,
          dismissAfterMs: data.dismissAfterMs || 5000,
        });
      });
      
      // Handle 'workout_pr' event
      eventSource.addEventListener('workout_pr', (event) => {
        const data = JSON.parse(event.data);
        console.log('🏆 New PR:', data);
        
        addNotification({
          type: 'PR_HIT',
          message: data.message,
          targetElementId: data.targetElementId,
          targetSection: 'gym',
          priority: 'High',
          autoDismiss: true,
          dismissAfterMs: 8000,
        });
      });
      
      // Handle 'github_commit' event
      eventSource.addEventListener('github_commit', (event) => {
        const data = JSON.parse(event.data);
        console.log('📝 New commit:', data);
        
        addNotification({
          type: 'COMMIT_PUSHED',
          message: data.message,
          targetElementId: data.targetElementId,
          targetSection: 'github',
          priority: 'Normal',
          autoDismiss: true,
          dismissAfterMs: 5000,
        });
      });
      
      // Handle 'new_workout' event
      eventSource.addEventListener('new_workout', (event) => {
        const data = JSON.parse(event.data);
        console.log('💪 New workout:', data);
        
        addNotification({
          type: 'WORKOUT_COMPLETE',
          message: data.message,
          targetElementId: data.targetElementId,
          targetSection: 'gym',
          priority: 'Normal',
          autoDismiss: true,
          dismissAfterMs: 5000,
        });
      });
    };
    
    connectSSE();
    
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // ==================== Notification Helpers ====================
  const addNotification = useCallback((notification: Omit<SSENotification, 'id' | 'timestamp'>) => {
    const newNotification: SSENotification = {
      ...notification,
      id: `${notification.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };
    
    setNotifications(prev => [...prev, newNotification]);
    
    // Auto-dismiss if configured
    if (notification.autoDismiss) {
      setTimeout(() => {
        dismissNotification(newNotification.id);
      }, notification.dismissAfterMs);
    }
  }, []);
  
  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);
  
  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // ==================== Sync Trigger ====================
  const triggerSync = useCallback(async (sources: string[] = ['hevy', 'github']): Promise<{ success: boolean; message: string }> => {
    setSyncStatus(prev => ({
      ...prev,
      isSyncing: true,
      error: null,
    }));
    
    try {
      const response = await fetch(apiConfig.endpoints.syncTrigger, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources }),
      });
      
      const data = await response.json();
      
      if (response.status === 202) {
        // Sync started - UI will update when SSE sync_completed event arrives
        return { success: true, message: 'Sync started' };
      } else if (response.ok) {
        // Rate limited - data already up to date
        setSyncStatus(prev => ({
          ...prev,
          isSyncing: false,
          lastSynced: data.lastSyncTime ? new Date(data.lastSyncTime) : prev.lastSynced,
        }));
        return { success: true, message: data.message || 'Already up to date' };
      } else {
        throw new Error(data.message || 'Sync failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setSyncStatus(prev => ({
        ...prev,
        isSyncing: false,
        error: errorMessage,
      }));
      return { success: false, message: errorMessage };
    }
  }, []);

  // ==================== Interactive Navigation ====================
  const scrollToElement = useCallback((elementId: string) => {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      // Add highlight pulse animation
      element.classList.add('highlight-pulse');
      setTimeout(() => {
        element.classList.remove('highlight-pulse');
      }, 2000);
      
      // Focus for accessibility
      element.setAttribute('tabindex', '-1');
      element.focus({ preventScroll: true });
    }
  }, []);
  
  const navigateToSection = useCallback((section: 'gym' | 'github' | 'gtd', elementId?: string) => {
    // Open panel if closed
    setIsPanelOpen(true);
    
    // Highlight section
    setHighlightedSection(section);
    
    // Clear highlight after animation
    setTimeout(() => setHighlightedSection(null), 2000);
    
    // Scroll to element if provided
    if (elementId) {
      // Small delay to ensure panel is open
      setTimeout(() => scrollToElement(elementId), 300);
    }
  }, [scrollToElement]);

  // ==================== Context Value ====================
  const value: SSEContextType = {
    isConnected,
    connectionError,
    syncStatus,
    lastSyncedText,
    triggerSync,
    notifications,
    dismissNotification,
    clearNotifications,
    scrollToElement,
    highlightedSection,
    setHighlightedSection,
    isPanelOpen,
    setIsPanelOpen,
    navigateToSection,
  };

  return (
    <SSEContext.Provider value={value}>
      {children}
    </SSEContext.Provider>
  );
};
