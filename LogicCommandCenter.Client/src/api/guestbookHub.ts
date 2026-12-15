import { useEffect, useRef, useState, useCallback } from 'react';
import type * as SignalR from '@microsoft/signalr';
import { apiConfig } from './config';
import { normalizeComment } from '../types/guestbook';
import type { Comment, CommentMessage, IssueTimelineEvent, ReactionMessage } from '../types/guestbook';
import { useAuth } from '../context/AuthContext';
import { mergeCommentState } from '../components/features/issues/comment-state';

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

const updateCommentTree = (
  comments: Comment[],
  commentId: number,
  updater: (comment: Comment) => Comment
): Comment[] =>
  comments.map((comment) => {
    if (comment.id === commentId) {
      return updater(comment);
    }

    if (comment.replies && comment.replies.length > 0) {
      return { ...comment, replies: updateCommentTree(comment.replies, commentId, updater) };
    }

    return comment;
  });

const appendTimelineEvent = (comments: Comment[], event: IssueTimelineEvent): Comment[] =>
  comments.map((comment) =>
    comment.id === event.issueId
      ? {
          ...comment,
          timelineEvents: comment.timelineEvents?.some((timelineEvent) => timelineEvent.id === event.id)
            ? comment.timelineEvents
            : [...(comment.timelineEvents || []), event],
        }
      : comment
  );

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

  const connectionRef = useRef<SignalR.HubConnection | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const connectingRef = useRef(false);

  const connect = useCallback(async () => {
    if (connectingRef.current || connectionRef.current?.state === 'Connected') {
      return;
    }

    connectingRef.current = true;

    try {
      const signalR = await import('@microsoft/signalr');
      const connection = new signalR.HubConnectionBuilder()
        .withUrl(`${apiConfig.baseUrl}/hubs/guestbook`, {
          withCredentials: true,
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.ServerSentEvents,
          accessTokenFactory: () => token || '',
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: () => reconnectInterval,
        })
        .configureLogging(import.meta.env.DEV ? signalR.LogLevel.Warning : signalR.LogLevel.None)
        .build();

      // Handle new comments
      connection.on('CommentAdded', (message: CommentMessage) => {
        console.log('New comment received:', message);
        setComments(prev => {
          const newComment = normalizeComment(message.comment);
          
          // Helper to recursively add reply
          const addReply = (comments: Comment[]): Comment[] => {
            return comments.map(c => {
              if (c.id === newComment.parentId) {
                // Found parent, add reply if not exists
                if (c.replies?.some(r => r.id === newComment.id)) return c;
                return { ...c, replies: [...(c.replies || []), newComment] };
              }
              // Check children
              if (c.replies && c.replies.length > 0) {
                return { ...c, replies: addReply(c.replies) };
              }
              return c;
            });
          };

          // If it's a reply, try to add to tree
          if (newComment.parentId) {
            // Check if we have the parent in our tree
            // Note: This simple check might miss deep nesting if we don't traverse, 
            // but the recursive map above handles traversal.
            // We just need to know if the update actually happened.
            // For now, we just run the update. If parent isn't found (e.g. not loaded), 
            // we might want to add it to top level or ignore? 
            // Usually we ignore orphans or fetch parent. 
            // Here we assume parent is loaded if user is replying to it.
            return addReply(prev);
          }

          // Top level comment
          if (prev.some(c => c.id === newComment.id)) {
            return prev;
          }
          return [newComment, ...prev];
        });
      });

      // Handle new reactions
      connection.on('ReactionAdded', (message: ReactionMessage) => {
        console.log('New reaction received:', message);
        setComments(prev => {
          const updateReactions = (comments: Comment[]): Comment[] => {
            return comments.map(c => {
              if (c.id === message.commentId) {
                // Avoid duplicates
                if (c.reactions.some(r => r.id === message.reaction.id)) {
                  return c;
                }
                return {
                  ...c,
                  reactions: [...c.reactions, message.reaction]
                };
              }
              if (c.replies && c.replies.length > 0) {
                return { ...c, replies: updateReactions(c.replies) };
              }
              return c;
            });
          };
          return updateReactions(prev);
        });
      });

      // Handle reaction removal
      connection.on('ReactionRemoved', (message: ReactionMessage) => {
        console.log('Reaction removed:', message);
        setComments(prev => {
          const removeReaction = (comments: Comment[]): Comment[] => {
            return comments.map(c => {
              if (c.id === message.commentId) {
                return {
                  ...c,
                  reactions: c.reactions.filter(r => r.id !== message.reaction.id)
                };
              }
              if (c.replies && c.replies.length > 0) {
                return { ...c, replies: removeReaction(c.replies) };
              }
              return c;
            });
          };
          return removeReaction(prev);
        });
      });

      // Handle comment updates
      connection.on('CommentUpdated', (data: { CommentId: number, Title?: string, Content?: string, Labels?: string[], Projects?: string[], Assignee?: any, Comment?: Partial<Comment> & Pick<Comment, 'id'> }) => {
        setComments(prev => {
          return updateCommentTree(prev, data.CommentId, (comment) =>
            mergeCommentState(comment, data.Comment ?? {
              id: data.CommentId,
              title: data.Title ?? comment.title,
              content: data.Content ?? comment.content,
              labels: (data.Labels as any) ?? comment.labels,
              projects: data.Projects ?? comment.projects,
              assignee: data.Assignee,
            } as Partial<Comment> & Pick<Comment, 'id'>)
          );
        });
      });

      // Handle comment deletion
      connection.on('CommentDeleted', (data: { CommentId: number }) => {
        setComments(prev => {
          const deleteComment = (comments: Comment[]): Comment[] =>
            comments
              .filter((comment) => comment.id !== data.CommentId)
              .map((comment) =>
                comment.replies && comment.replies.length > 0
                  ? { ...comment, replies: deleteComment(comment.replies) }
                  : comment
              );

          return deleteComment(prev);
        });
      });

      // Handle status updates
      connection.on('CommentStatusChanged', (data: { CommentId: number, Status: string }) => {
        setComments(prev => {
          return updateCommentTree(prev, data.CommentId, (comment) => ({ ...comment, status: data.Status as any }));
        });
      });

      connection.on('CommentPinned', (data: { CommentId: number, IsPinned: boolean }) => {
        setComments((prev) =>
          updateCommentTree(prev, data.CommentId, (comment) => ({ ...comment, isPinned: data.IsPinned }))
        );
      });

      connection.on('IssueTimelineEventAdded', (event: IssueTimelineEvent) => {
        setComments((prev) => appendTimelineEvent(prev, event));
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

      // Assign to ref BEFORE starting so disconnect() can clean it up if needed
      connectionRef.current = connection;

      await connection.start();
      setIsConnected(true);
      setConnectionError(null);

      if (import.meta.env.DEV) console.log('Connected to GuestbookHub');
    } catch (error) {
      if (import.meta.env.DEV) console.warn('Failed to connect to GuestbookHub:', error);
      setConnectionError(error as Error);
      setIsConnected(false);
      connectionRef.current = null;

      // Auto-reconnect on failure
      if (autoConnect && reconnectTimeoutRef.current === null) {
        reconnectTimeoutRef.current = window.setTimeout(() => {
          reconnectTimeoutRef.current = null;
          connect();
        }, reconnectInterval);
      }
    } finally {
      connectingRef.current = false;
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
