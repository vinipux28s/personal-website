import { useState, useEffect, useRef, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, Send, 
  ChevronDown, ChevronUp, Reply, Check, CheckCircle, Circle, 
  Bug, Lightbulb, HelpCircle, Sparkles, MapPin, Globe, Shield,
  MoreHorizontal, Bold, Italic, Code, Link as LinkIcon, Eye, Edit3, User, Folder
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
}

export function FeedbackSection({ maxInitialComments = 3 }: FeedbackSectionProps) {
  const { isAdmin } = useAdmin();
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [content, setContent] = useState('');
  const [label, setLabel] = useState<CommentLabel>('feedback');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<string>('personal-website');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);

  const { comments, setComments, activeConnections, isConnected } = useGuestbookHub({
    autoConnect: true,
  });

  const ASSIGNEES = ['Oleksandr Vinichenko'];
  const PROJECTS = [{ id: 'personal-website', name: 'Personal Website' }];

  // Markdown formatting helpers
  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    const beforeText = content.substring(0, start);
    const afterText = content.substring(end);

    const newText = beforeText + prefix + selectedText + suffix + afterText;
    setContent(newText);

    // Set cursor position after the inserted markdown
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + prefix.length + selectedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleBold = () => insertMarkdown('**', '**');
  const handleItalic = () => insertMarkdown('*', '*');
  const handleCode = () => insertMarkdown('`', '`');
  const handleLink = () => insertMarkdown('[', '](url)');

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
      className="w-full rounded-2xl p-6"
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
            className="mb-6 overflow-hidden"
          >
            {/* GitHub-like Layout: Main + Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4">
              {/* Main Content Area */}
              <div className="space-y-4">
                {/* Author Info */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Your name *"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="rounded-lg border border-white/10 bg-[#0d1117] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={authorEmail}
                    onChange={(e) => setAuthorEmail(e.target.value)}
                    className="rounded-lg border border-white/10 bg-[#0d1117] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                  />
                </div>

                {/* Title Field */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-2">
                    Add a title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#0d1117] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-[#0070f3]/50 focus:outline-none"
                    required
                  />
                </div>

                {/* Description with Toolbar */}
                <div>
                  <label className="block text-sm font-semibold text-white mb-2">Add a description</label>
                  
                  {/* Write/Preview Tabs */}
                  <div className="border border-white/10 rounded-lg overflow-hidden bg-[#0d1117]">
                    <div className="flex items-center border-b border-white/10 bg-[#161b22]">
                      <button
                        type="button"
                        onClick={() => setShowPreview(false)}
                        className={`px-4 py-2 text-sm transition-colors border-b-2 ${
                          !showPreview 
                            ? 'border-[#fd8c73] text-white' 
                            : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPreview(true)}
                        className={`px-4 py-2 text-sm transition-colors border-b-2 ${
                          showPreview 
                            ? 'border-[#fd8c73] text-white' 
                            : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                      >
                        Preview
                      </button>
                    </div>

                    {!showPreview ? (
                      <>
                        {/* Formatting Toolbar */}
                        <div className="flex items-center gap-0.5 p-2 border-b border-white/10 bg-[#0d1117]">
                          <button
                            type="button"
                            onClick={handleBold}
                            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                            title="Bold"
                          >
                            <Bold className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleItalic}
                            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                            title="Italic"
                          >
                            <Italic className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleCode}
                            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                            title="Code"
                          >
                            <Code className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleLink}
                            className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                            title="Link"
                          >
                            <LinkIcon className="h-4 w-4" />
                          </button>
                        </div>
                        <textarea
                          ref={textareaRef}
                          placeholder="Type your description here..."
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          rows={8}
                          maxLength={2000}
                          className="w-full bg-[#0d1117] px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none resize-none"
                          required
                        />
                      </>
                    ) : (
                      <div className="min-h-[200px] p-3">
                        {content ? (
                          <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                            {content.split('\n').map((line, i) => (
                              <p key={i} className="mb-2 last:mb-0">
                                {line.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`|\[.*?\]\(.*?\))/).map((part, j) => {
                                  if (part.startsWith('**') && part.endsWith('**')) {
                                    return <strong key={j}>{part.slice(2, -2)}</strong>;
                                  }
                                  if (part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
                                    return <em key={j}>{part.slice(1, -1)}</em>;
                                  }
                                  if (part.startsWith('`') && part.endsWith('`')) {
                                    return <code key={j} className="bg-white/10 px-1 py-0.5 rounded text-xs">{part.slice(1, -1)}</code>;
                                  }
                                  if (part.match(/\[.*?\]\(.*?\)/)) {
                                    const match = part.match(/\[(.*?)\]\((.*?)\)/);
                                    if (match) {
                                      return <a key={j} href={match[2]} className="text-[#0070f3] hover:underline">{match[1]}</a>;
                                    }
                                  }
                                  return <span key={j}>{part}</span>;
                                })}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">Nothing to preview</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Sidebar */}
              <div className="space-y-6">
                {/* Assignees */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-gray-400">Assignees</label>
                    <button type="button" className="text-gray-500 hover:text-gray-400">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  <div className="text-xs text-gray-500 mb-2">
                    No one — <button type="button" onClick={() => setSelectedAssignee(ASSIGNEES[0])} className="text-[#0070f3] hover:underline">assign yourself</button>
                  </div>
                  {selectedAssignee && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white/5">
                      <div className="h-6 w-6 rounded-full bg-[#0070f3] flex items-center justify-center text-white text-xs font-semibold">
                        {selectedAssignee.charAt(0)}
                      </div>
                      <span className="text-sm text-gray-300">{selectedAssignee}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedAssignee('')}
                        className="ml-auto text-gray-500 hover:text-gray-400"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>

                {/* Labels */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-gray-400">Labels</label>
                    <button type="button" className="text-gray-500 hover:text-gray-400">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLabel(l)}
                        className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded-full border transition-all ${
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
                </div>

                {/* Projects */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-gray-400">Projects</label>
                    <button type="button" className="text-gray-500 hover:text-gray-400">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#0d1117] px-3 py-2 text-xs text-white focus:border-[#0070f3]/50 focus:outline-none"
                  >
                    {PROJECTS.map((project) => (
                      <option key={project.id} value={project.id} className="bg-[#0d1117]">
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Milestone */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-gray-400">Milestone</label>
                    <button type="button" className="text-gray-500 hover:text-gray-400">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  <div className="text-xs text-gray-500">No milestone</div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between gap-2 mt-4">
              <div className="text-xs text-gray-500">{content.length}/2000 characters</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setShowPreview(false);
                    setTitle('');
                  }}
                  className="rounded-lg border border-white/10 bg-[#21262d] px-4 py-2 text-sm text-gray-300 transition-colors hover:bg-[#30363d]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-[#238636] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2ea043] disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create'}
                </button>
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
