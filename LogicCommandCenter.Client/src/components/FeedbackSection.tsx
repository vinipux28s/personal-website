import { useState, useEffect, useRef, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, Send, 
  ChevronDown, ChevronUp, Reply, Check, CheckCircle, Circle, 
  Bug, Lightbulb, HelpCircle, Sparkles, MapPin, Globe, Shield,
  MoreHorizontal
} from 'lucide-react';
import { toast } from 'sonner';
import { useGuestbookHub } from '../api/guestbookHub';
import { apiConfig } from '../api/config';
import type { 
  Comment, CreateCommentRequest, AddReactionRequest, 
  CommentLabel, CommentStatus, UpdateStatusRequest 
} from '../types/guestbook';
import { LABEL_CONFIG, STATUS_CONFIG } from '../types/guestbook';

// Admin context
interface AdminContextType {
  isAdmin: boolean;
  setIsAdmin: (value: boolean) => void;
}

const AdminContext = createContext<AdminContextType>({ isAdmin: false, setIsAdmin: () => {} });

export const useAdmin = () => useContext(AdminContext);

// Admin mode provider
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const keysPressed = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current.add(e.key.toLowerCase());
      
      // Check for Ctrl+Shift+A combination
      if (keysPressed.current.has('control') && 
          keysPressed.current.has('shift') && 
          keysPressed.current.has('a')) {
        setIsAdmin(prev => {
          const newValue = !prev;
          toast.success(newValue ? '🔓 Admin mode enabled' : '🔒 Admin mode disabled', {
            duration: 2000,
          });
          return newValue;
        });
        keysPressed.current.clear();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <AdminContext.Provider value={{ isAdmin, setIsAdmin }}>
      {children}
    </AdminContext.Provider>
  );
}

const AVAILABLE_EMOJIS = [
  { emoji: '👍', label: 'thumbs up' },
  { emoji: '❤️', label: 'heart' },
  { emoji: '🎉', label: 'party' },
  { emoji: '⚡', label: 'zap' },
  { emoji: '😄', label: 'smile' },
  { emoji: '⭐', label: 'star' },
];

const LABEL_ICONS: Record<CommentLabel, React.ReactNode> = {
  feedback: <MessageSquare className="h-3 w-3" />,
  bug: <Bug className="h-3 w-3" />,
  suggestion: <Lightbulb className="h-3 w-3" />,
  question: <HelpCircle className="h-3 w-3" />,
  feature: <Sparkles className="h-3 w-3" />,
};

interface FeedbackSectionProps {
  maxInitialComments?: number;
  glowing?: boolean;
}

export function FeedbackSection({ maxInitialComments = 3, glowing = false }: FeedbackSectionProps) {
  const { isAdmin } = useAdmin();
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [content, setContent] = useState('');
  const [label, setLabel] = useState<CommentLabel>('feedback');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);

  const { comments, setComments, activeConnections, isConnected } = useGuestbookHub({
    autoConnect: true,
  });

  // Load initial comments
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
        if (response.ok) {
          const data = await response.json();
          setComments(data);
        }
      } catch (error) {
        console.error('Failed to load comments:', error);
      }
    };

    loadComments();
  }, [setComments, isAdmin]);

  const handleSubmitComment = async (e: React.FormEvent, parentId?: number) => {
    e.preventDefault();

    if (!authorName.trim() || !content.trim()) {
      toast.error('Please provide your name and a comment');
      return;
    }

    setIsSubmitting(true);

    try {
      const request: CreateCommentRequest = {
        authorName: authorName.trim(),
        authorEmail: authorEmail.trim() || undefined,
        content: content.trim(),
        label,
        parentId,
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('Failed to post comment');
      }

      toast.success(parentId ? 'Reply posted! 🎉' : 'Issue created! 🎉');
      setContent('');
      setShowForm(false);
      setReplyingTo(null);
    } catch (error) {
      console.error('Failed to submit comment:', error);
      toast.error('Failed to post. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddReaction = async (commentId: number, emoji: string) => {
    try {
      const request: AddReactionRequest = {
        emoji,
        reactorName: authorName.trim() || undefined,
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to add reaction');
      }
    } catch (error: any) {
      console.error('Failed to add reaction:', error);
      toast.error(error.message || 'Failed to add reaction');
    }
  };

  const handleUpdateStatus = async (commentId: number, status: CommentStatus) => {
    try {
      const request: UpdateStatusRequest = { status };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      toast.success(`Status updated to ${STATUS_CONFIG[status].label}`);
      
      // Reload comments
      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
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

  const displayedComments = showAllComments ? comments : comments.slice(0, maxInitialComments);
  const hasMoreComments = comments.length > maxInitialComments;

  return (
    <div 
      ref={sectionRef}
      id="feedback-section"
      className={`w-full transition-all duration-700 rounded-2xl p-6 ${
        glowing 
          ? 'ring-2 ring-[#0070f3] shadow-[0_0_40px_rgba(0,112,243,0.4)]' 
          : ''
      }`}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageSquare className="h-5 w-5 text-[#0070f3]" />
          <h3 className="text-lg font-semibold text-white">Feedback & Issues</h3>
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
          {isAdmin && (
            <div className="flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-1">
              <Shield className="h-3 w-3 text-amber-400" />
              <span className="text-xs text-amber-400">Admin</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          {activeConnections > 0 && <span>{activeConnections} online</span>}
          <span>{comments.length} issue{comments.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <p className="mb-4 text-sm text-gray-400">
        Report bugs, suggest features, or share your thoughts. Your feedback shapes this site!
      </p>

      {/* New Issue Button / Form */}
      <AnimatePresence mode="wait">
        {showForm ? (
          <motion.form
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={(e) => handleSubmitComment(e)}
            className="mb-6 overflow-hidden rounded-xl border border-white/10 bg-white/5"
          >
            <div className="space-y-3 p-4">
              {/* Label Selection */}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLabel(l)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-all ${
                      label === l 
                        ? `${LABEL_CONFIG[l].bgColor} ${LABEL_CONFIG[l].color} border-current` 
                        : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'
                    }`}
                  >
                    {LABEL_ICONS[l]}
                    <span className="capitalize">{l}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Your name *"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                  required
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={authorEmail}
                  onChange={(e) => setAuthorEmail(e.target.value)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                />
              </div>
              <textarea
                placeholder={`Describe your ${label}... (Markdown supported)`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                maxLength={2000}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none resize-none"
                required
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{content.length}/2000</span>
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
                    {isSubmitting ? 'Creating...' : 'Create Issue'}
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        ) : (
          <motion.button
            key="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setShowForm(true)}
            className="mb-6 w-full rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-3 text-sm text-gray-400 transition-all hover:border-[#0070f3]/50 hover:bg-white/10 hover:text-white flex items-center justify-center gap-2"
          >
            <MessageSquare className="h-4 w-4" />
            Create New Issue
          </motion.button>
        )}
      </AnimatePresence>

      {/* Comments/Issues List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {displayedComments.map((comment) => (
            <CommentCard
              key={comment.id}
              comment={comment}
              isAdmin={isAdmin}
              authorName={authorName}
              onReact={handleAddReaction}
              onUpdateStatus={handleUpdateStatus}
              onReply={(parentId) => {
                setReplyingTo(parentId);
                setShowForm(false);
              }}
              replyingTo={replyingTo}
              onSubmitReply={(e, parentId) => handleSubmitComment(e, parentId)}
              replyContent={content}
              setReplyContent={setContent}
              isSubmitting={isSubmitting}
              onCancelReply={() => setReplyingTo(null)}
              formatDate={formatDate}
              getReactionCount={getReactionCount}
            />
          ))}
        </AnimatePresence>

        {comments.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/10 bg-white/5 p-8 text-center">
            <MessageSquare className="mx-auto mb-2 h-8 w-8 text-gray-600" />
            <p className="text-sm text-gray-500">No issues yet. Be the first to share feedback!</p>
          </div>
        )}

        {/* Load More Button */}
        {hasMoreComments && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAllComments(!showAllComments)}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            {showAllComments ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Load More ({comments.length - maxInitialComments} more)
              </>
            )}
          </motion.button>
        )}
      </div>
    </div>
  );
}

interface CommentCardProps {
  comment: Comment;
  isAdmin: boolean;
  authorName: string;
  onReact: (commentId: number, emoji: string) => void;
  onUpdateStatus: (commentId: number, status: CommentStatus) => void;
  onReply: (parentId: number) => void;
  replyingTo: number | null;
  onSubmitReply: (e: React.FormEvent, parentId: number) => void;
  replyContent: string;
  setReplyContent: (content: string) => void;
  isSubmitting: boolean;
  onCancelReply: () => void;
  formatDate: (date: string) => string;
  getReactionCount: (comment: Comment, emoji: string) => number;
  depth?: number;
}

function CommentCard({
  comment,
  isAdmin,
  authorName,
  onReact,
  onUpdateStatus,
  onReply,
  replyingTo,
  onSubmitReply,
  replyContent,
  setReplyContent,
  isSubmitting,
  onCancelReply,
  formatDate,
  getReactionCount,
  depth = 0,
}: CommentCardProps) {
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const labelConfig = LABEL_CONFIG[comment.label as CommentLabel] || LABEL_CONFIG.feedback;
  const statusConfig = STATUS_CONFIG[comment.status as CommentStatus] || STATUS_CONFIG.open;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`rounded-xl border border-white/10 bg-white/5 ${depth > 0 ? 'ml-6 mt-3' : ''}`}
    >
      <div className="p-4">
        {/* Header */}
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Label Badge */}
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${labelConfig.bgColor} ${labelConfig.color} border`}>
              {LABEL_ICONS[comment.label as CommentLabel]}
              <span className="capitalize">{comment.label}</span>
            </span>
            
            {/* Status Badge */}
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${statusConfig.bgColor} ${statusConfig.color}`}>
              {comment.status === 'open' && <Circle className="h-2.5 w-2.5" />}
              {comment.status === 'in-progress' && <MoreHorizontal className="h-2.5 w-2.5" />}
              {(comment.status === 'resolved' || comment.status === 'closed') && <CheckCircle className="h-2.5 w-2.5" />}
              {statusConfig.label}
            </span>

            <span className="text-sm font-medium text-white">{comment.authorName}</span>
            <span className="text-xs text-gray-500">• {formatDate(comment.createdAt)}</span>
          </div>

          {/* Admin Controls */}
          {isAdmin && (
            <div className="relative">
              <button
                onClick={() => setShowStatusMenu(!showStatusMenu)}
                className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              
              <AnimatePresence>
                {showStatusMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute right-0 top-full mt-1 z-20 w-40 rounded-lg border border-white/10 bg-[#1a1a24] shadow-xl overflow-hidden"
                  >
                    {(Object.keys(STATUS_CONFIG) as CommentStatus[]).map((status) => (
                      <button
                        key={status}
                        onClick={() => {
                          onUpdateStatus(comment.id, status);
                          setShowStatusMenu(false);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-white/10 transition-colors ${
                          comment.status === status ? STATUS_CONFIG[status].color : 'text-gray-400'
                        }`}
                      >
                        {comment.status === status && <Check className="h-3 w-3" />}
                        {STATUS_CONFIG[status].label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Admin Info */}
        {isAdmin && (comment.ipAddress || comment.location) && (
          <div className="mb-2 flex items-center gap-3 text-xs text-gray-500">
            {comment.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {comment.location}
              </span>
            )}
            {comment.ipAddress && (
              <span className="flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {comment.ipAddress}
              </span>
            )}
          </div>
        )}

        {/* Content */}
        <div className="prose prose-invert prose-sm mb-3 max-w-none text-gray-300">
          {comment.content}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Reactions */}
          {AVAILABLE_EMOJIS.map(({ emoji, label }) => {
            const count = getReactionCount(comment, emoji);
            return (
              <motion.button
                key={emoji}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onReact(comment.id, emoji)}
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

          {/* Reply Button */}
          <button
            onClick={() => onReply(comment.id)}
            className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-gray-500 hover:border-white/20 hover:bg-white/10 hover:text-white transition-colors"
          >
            <Reply className="h-3 w-3" />
            Reply
          </button>
        </div>

        {/* Reply Form */}
        <AnimatePresence>
          {replyingTo === comment.id && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={(e) => onSubmitReply(e, comment.id)}
              className="mt-3 pt-3 border-t border-white/10"
            >
              <textarea
                placeholder="Write a reply..."
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none resize-none mb-2"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onCancelReply}
                  className="px-3 py-1.5 text-xs text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1 rounded-lg bg-[#0070f3] px-3 py-1.5 text-xs text-white hover:bg-[#0060d3] disabled:opacity-50"
                >
                  <Send className="h-3 w-3" />
                  {isSubmitting ? 'Posting...' : 'Reply'}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Nested Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="border-t border-white/5 px-4 pb-4">
          {comment.replies.map((reply) => (
            <CommentCard
              key={reply.id}
              comment={reply}
              isAdmin={isAdmin}
              authorName={authorName}
              onReact={onReact}
              onUpdateStatus={onUpdateStatus}
              onReply={onReply}
              replyingTo={replyingTo}
              onSubmitReply={onSubmitReply}
              replyContent={replyContent}
              setReplyContent={setReplyContent}
              isSubmitting={isSubmitting}
              onCancelReply={onCancelReply}
              formatDate={formatDate}
              getReactionCount={getReactionCount}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default FeedbackSection;
