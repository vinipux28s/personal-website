// API Types for Feedback System (Issue-like)

export type CommentLabel = 'feedback' | 'bug' | 'suggestion' | 'question' | 'feature';
export type CommentStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
  isAdmin: boolean;
}

export interface Comment {
  id: number;
  title: string;
  authorName: string;
  authorEmail?: string;
  user?: User;
  content: string;
  createdAt: string;
  labels: CommentLabel[];
  isPinned: boolean;
  status: CommentStatus;
  projects: string[];
  assignee?: User;
  parentId?: number;
  // Admin-only fields
  ipAddress?: string;
  location?: string;
  userAgent?: string;
  reactions: Reaction[];
  replies: Comment[];
}

export interface Reaction {
  id: number;
  commentId: number;
  emoji: string;
  reactorName?: string;
  user?: User;
  userId?: string;
  createdAt: string;
}

export interface CreateCommentRequest {
  title: string;
  authorName?: string;
  authorEmail?: string;
  content: string;
  labels?: CommentLabel[];
  parentId?: number;
}

export interface AddReactionRequest {
  emoji: string;
  reactorName?: string;
}

export interface UpdateStatusRequest {
  status: CommentStatus;
}

export interface CommentMessage {
  action: 'add';
  comment: Comment;
  timestamp: string;
}

export interface ReactionMessage {
  action: 'add';
  commentId: number;
  reaction: Reaction;
  timestamp: string;
}

export interface CommentCount {
  total: number;
  open: number;
  resolved: number;
}

// Label configuration
export const LABEL_CONFIG: Record<CommentLabel, { color: string; bgColor: string; icon: string; description: string }> = {
  feedback: { 
    color: 'text-blue-400', 
    bgColor: 'bg-blue-500/10 border-blue-500/30', 
    icon: '💬',
    description: 'General feedback or comments'
  },
  bug: { 
    color: 'text-red-400', 
    bgColor: 'bg-red-500/10 border-red-500/30', 
    icon: '🐛',
    description: 'Something isn\'t working'
  },
  suggestion: { 
    color: 'text-purple-400', 
    bgColor: 'bg-purple-500/10 border-purple-500/30', 
    icon: '💡',
    description: 'Ideas for improvement'
  },
  question: { 
    color: 'text-yellow-400', 
    bgColor: 'bg-yellow-500/10 border-yellow-500/30', 
    icon: '❓',
    description: 'Ask a question'
  },
  feature: { 
    color: 'text-emerald-400', 
    bgColor: 'bg-emerald-500/10 border-emerald-500/30', 
    icon: '✨',
    description: 'New feature request'
  },
};

export const STATUS_CONFIG: Record<CommentStatus, { color: string; bgColor: string; label: string }> = {
  open: { color: 'text-emerald-400', bgColor: 'bg-emerald-500/10', label: 'Open' },
  'in-progress': { color: 'text-yellow-400', bgColor: 'bg-yellow-500/10', label: 'In Progress' },
  resolved: { color: 'text-blue-400', bgColor: 'bg-blue-500/10', label: 'Resolved' },
  closed: { color: 'text-gray-400', bgColor: 'bg-gray-500/10', label: 'Closed' },
};
