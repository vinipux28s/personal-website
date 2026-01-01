// API Types for Guestbook

export interface Comment {
  id: number;
  authorName: string;
  authorEmail?: string;
  content: string;
  createdAt: string;
  reactions: Reaction[];
}

export interface Reaction {
  id: number;
  commentId: number;
  emoji: string;
  reactorName?: string;
  createdAt: string;
}

export interface CreateCommentRequest {
  authorName: string;
  authorEmail?: string;
  content: string;
}

export interface AddReactionRequest {
  emoji: string;
  reactorName?: string;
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
