import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, ThumbsUp, Heart, Smile, Zap, Trophy, Star, LogIn, Github } from 'lucide-react';
import { toast } from 'sonner';
import { useGuestbookHub } from '../api/guestbookHub';
import { apiConfig } from '../api/config';
import { useAuth } from '../context/AuthContext';
import { normalizeComments } from '../../../types/guestbook';
import type { Comment, CreateCommentRequest, AddReactionRequest } from '../types/guestbook';

const AVAILABLE_EMOJIS = [
  { emoji: '👍', label: 'thumbs up', Icon: ThumbsUp },
  { emoji: '❤️', label: 'heart', Icon: Heart },
  { emoji: '🎉', label: 'party', Icon: Trophy },
  { emoji: '⚡', label: 'zap', Icon: Zap },
  { emoji: '😄', label: 'smile', Icon: Smile },
  { emoji: '⭐', label: 'star', Icon: Star },
];

export function PeerReviewGuestbook() {
  const { user, login, token } = useAuth();
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const { comments, setComments, activeConnections, isConnected } = useGuestbookHub({
    autoConnect: true,
  });

  // Load initial comments
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments`);
        if (response.ok) {
          const data = await response.json();
          setComments(normalizeComments(data));
        }
      } catch (error) {
        console.error('Failed to load comments:', error);
      }
    };

    loadComments();
  }, [setComments]);

  // Show toast notifications for reactions on user's comments
  useEffect(() => {
    // Listen for reaction events from SignalR
    const checkForUserReactions = () => {
      comments.forEach((comment) => {
        // Check if this comment belongs to the current user
        const isUserComment = user && (comment.user?.id === user.id || comment.authorName === user.name);

        if (isUserComment && comment.reactions.length > 0) {
          // Get the most recent reaction
          const latestReaction = comment.reactions[comment.reactions.length - 1];
          const timeSinceReaction = Date.now() - new Date(latestReaction.createdAt).getTime();
          
          // Show toast only for recent reactions (within last 5 seconds) to avoid spam on page load
          if (timeSinceReaction < 5000) {
            // Don't show toast if the reactor is the current user
            if (user && latestReaction.user?.id === user.id) {
              return;
            }

            const reactorName = latestReaction.reactorName || 'Someone';
            toast.success(
              `${reactorName} reacted ${latestReaction.emoji} to your comment`,
              {
                duration: 4000,
              }
            );
          }
        }
      });
    };

    checkForUserReactions();
  }, [comments, user]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please login to post');
      return;
    }

    if (!content.trim()) {
      toast.error('Please provide a comment');
      return;
    }

    setIsSubmitting(true);

    try {
      const request: CreateCommentRequest = {
        content: content.trim(),
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('Failed to post comment');
      }

      toast.success('Comment posted! 🎉');
      setContent('');
      setShowForm(false);
    } catch (error) {
      console.error('Failed to submit comment:', error);
      toast.error('Failed to post comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddReaction = async (commentId: number, emoji: string) => {
    if (!user) {
        toast.error('Please login to react');
        return;
    }
    try {
      const request: AddReactionRequest = {
        emoji,
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/reactions`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to add reaction');
      }

      // toast.success('Reaction added!');
    } catch (error: any) {
      console.error('Failed to add reaction:', error);
      toast.error(error.message || 'Failed to add reaction');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getReactionCount = (comment: Comment, emoji: string) => {
    return comment.reactions.filter(r => r.emoji === emoji).length;
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageSquare className="h-5 w-5 text-[#0070f3]" />
          <h3 className="text-lg font-semibold text-white">Peer Review Guestbook</h3>
          {isConnected && (
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1"
            >
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-xs text-emerald-400">Live</span>
            </motion.div>
          )}
        </div>
        <div className="text-xs text-gray-500">
          {activeConnections > 0 && `${activeConnections} online`}
        </div>
      </div>

      <p className="mb-4 text-sm text-gray-400">
        Leave your thoughts, feedback, or just say hi! Markdown supported.
      </p>

      {/* Comment Form */}
      <AnimatePresence>
        {showForm ? (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmitComment}
            className="mb-6 overflow-hidden rounded-lg border border-white/10 bg-white/5"
          >
            <div className="space-y-3 p-4">
              {!user ? (
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 p-3">
                  <span className="text-sm text-gray-400">Please login to post</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => login('github')}
                      className="flex items-center gap-2 rounded-md bg-[#24292e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2f363d]"
                    >
                      <Github className="h-3.5 w-3.5" />
                      GitHub
                    </button>
                    <button
                      type="button"
                      onClick={() => login('google')}
                      className="flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-900 hover:bg-gray-100"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Google
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-1">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="h-5 w-5 rounded-full" />
                  ) : (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm font-medium text-white">{user.name}</span>
                </div>
              )}
              <textarea
                placeholder="Write your comment... (Markdown supported)"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                maxLength={1000}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                required
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{content.length}/1000</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-400 transition-colors hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 rounded-lg bg-[#0070f3] px-4 py-2 text-sm text-white transition-colors hover:bg-[#0060d3] disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {isSubmitting ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        ) : (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setShowForm(true)}
            className="mb-6 w-full rounded-lg border border-dashed border-white/20 bg-white/5 px-4 py-3 text-sm text-gray-400 transition-all hover:border-[#0070f3]/50 hover:bg-white/10 hover:text-white"
          >
            + Add your review
          </motion.button>
        )}
      </AnimatePresence>

      {/* Comments List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {comments.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-lg border border-white/10 bg-white/5 p-4"
            >
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <span className="text-sm font-medium text-white">{comment.authorName}</span>
                  <span className="ml-2 text-xs text-gray-500">
                    commented {formatDate(comment.createdAt)}
                  </span>
                </div>
              </div>
              <div className="prose prose-invert prose-sm mb-3 max-w-none text-gray-300">
                {comment.content}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {AVAILABLE_EMOJIS.map(({ emoji, label }) => {
                  const count = getReactionCount(comment, emoji);
                  return (
                    <motion.button
                      key={emoji}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleAddReaction(comment.id, emoji)}
                      className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs transition-colors ${
                        count > 0
                          ? 'border-[#0070f3]/50 bg-[#0070f3]/10 text-[#0070f3]'
                          : 'border-white/10 bg-white/5 text-gray-500 hover:border-white/20 hover:bg-white/10'
                      }`}
                      title={label}
                    >
                      <span>{emoji}</span>
                      {count > 0 && <span className="font-medium">{count}</span>}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {comments.length === 0 && (
          <div className="rounded-lg border border-dashed border-white/10 bg-white/5 p-8 text-center">
            <MessageSquare className="mx-auto mb-2 h-8 w-8 text-gray-600" />
            <p className="text-sm text-gray-500">No comments yet. Be the first to leave a review!</p>
          </div>
        )}
      </div>
    </div>
  );
}
