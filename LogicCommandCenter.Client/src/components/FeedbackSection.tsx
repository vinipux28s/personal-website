import { useState, useEffect, useRef, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare,
  ChevronDown, ChevronUp, Check, CheckCircle, Circle, 
  Bug, Lightbulb, HelpCircle, Sparkles, MapPin, Globe, Shield,
  MoreHorizontal, Bold, Italic, Code, Link as LinkIcon, Folder,
  Heading, List, ListOrdered, Smile, LogIn, LogOut, Github
} from 'lucide-react';
import { toast } from 'sonner';
import { useGuestbookHub } from '../api/guestbookHub';
import { apiConfig } from '../api/config';
import { useAuth } from '../context/AuthContext';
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

const ASSIGNEES = [{ 
  name: 'Oleksandr Vinichenko', 
  avatar: '/profile.jpg'
}];
const PROJECTS = [
  { id: 'personal-website', name: 'Personal Website', description: 'DotLink Project' },
  { id: 'logic-command', name: 'Logic Command Center', description: 'Recent' }
];

export function FeedbackSection({ maxInitialComments = 3 }: FeedbackSectionProps) {
  const { isAdmin } = useAdmin();
  const { user, login, logout, token } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [label, setLabel] = useState<CommentLabel>('feedback');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const [showLabelMenu, setShowLabelMenu] = useState(false);
  const [selectedLabels, setSelectedLabels] = useState<CommentLabel[]>([]);
  const [filterStatus, setFilterStatus] = useState<'open' | 'closed' | 'all'>('open');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const projectMenuRef = useRef<HTMLDivElement>(null);
  const labelMenuRef = useRef<HTMLDivElement>(null);

  const { comments, setComments, activeConnections, isConnected } = useGuestbookHub({
    autoConnect: true,
  });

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
  const handleHeading = () => insertMarkdown('### ', '');
  const handleOrderedList = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const beforeCursor = text.substring(0, start);
    const lineStart = beforeCursor.lastIndexOf('\n') + 1;
    const currentLine = text.substring(lineStart, start);
    
    // Check if we're continuing a list
    const match = currentLine.match(/^(\d+)\.\s/);
    const nextNum = match ? parseInt(match[1]) + 1 : 1;
    
    insertMarkdown(`${nextNum}. `, '');
  };
  const handleUnorderedList = () => insertMarkdown('* ', '');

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

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(event.target as Node)) {
        setShowProjectMenu(false);
      }
      if (labelMenuRef.current && !labelMenuRef.current.contains(event.target as Node)) {
        setShowLabelMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmitComment = async (e: React.FormEvent, parentId?: number) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please login to post');
      return;
    }

    // Use state parentId if not provided (for modal replies)
    const effectiveParentId = parentId ?? replyingTo ?? undefined;

    if (!content.trim()) {
      toast.error('Please provide a comment');
      return;
    }

    // For new issues (no parent), require title
    if (!effectiveParentId && !title.trim()) {
      toast.error('Please add a title for your issue');
      return;
    }

    setIsSubmitting(true);

    try {
      // Combine title and content for storage
      // If it's a reply, we can still include the title if provided, or just the content
      const fullContent = effectiveParentId 
        ? (title.trim() ? `**${title.trim()}**\n\n${content.trim()}` : content.trim())
        : `${title.trim()}\n\n${content.trim()}`;
      
      const request: CreateCommentRequest = {
        content: fullContent,
        label,
        parentId: effectiveParentId,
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

      toast.success(effectiveParentId ? 'Reply posted! 🎉' : 'Issue created! 🎉');
      setContent('');
      setTitle('');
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
        const errorText = await response.text();
        let errorMessage = 'Failed to add reaction';
        try {
          const error = JSON.parse(errorText);
          errorMessage = error.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }
      
      toast.success('Reaction added! 👍');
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

  const filteredComments = comments.filter(c => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'open') return c.status === 'open' || c.status === 'in-progress';
    if (filterStatus === 'closed') return c.status === 'closed' || c.status === 'resolved';
    return true;
  });

  const displayedComments = showAllComments ? filteredComments : filteredComments.slice(0, maxInitialComments);
  const hasMoreComments = filteredComments.length > maxInitialComments;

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
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            {activeConnections > 0 && <span>{activeConnections} online</span>}
            <span>{comments.length} issue{comments.length !== 1 ? 's' : ''}</span>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setReplyingTo(null);
              setTitle('');
              setContent('');
              setShowForm(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-[#238636] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2ea043]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            New Issue
          </motion.button>
        </div>
      </div>

      <p className="mb-4 text-sm text-gray-400">
        Report bugs, suggest features, or share your thoughts. Your feedback shapes this site!
      </p>

      {/* Create Issue Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#30363d] bg-[#0d1117] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#30363d] px-6 py-4">
                <h3 className="text-lg font-semibold text-white">
                  {replyingTo ? 'Reply to Issue' : 'Create New Issue'}
                </h3>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="p-6">
                <form onSubmit={(e) => handleSubmitComment(e)}>
                  {/* GitHub-like Layout: Main + Sidebar */}
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6">
                    {/* Main Content Area */}
                    <div className="space-y-4">
                      {/* Author Info */}
                      {!user ? (
                        <div className="col-span-full flex items-center justify-between rounded-lg border border-[#30363d] bg-[#0d1117] p-3">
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
                        <div className="col-span-full flex items-center justify-between rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2">
                          <div className="flex items-center gap-2">
                            {user.avatarUrl ? (
                              <img src={user.avatarUrl} alt={user.name} className="h-5 w-5 rounded-full" />
                            ) : (
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
                                {user.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span className="text-sm font-medium text-white">{user.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#f85149]"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Logout
                          </button>
                        </div>
                      )}

                      {/* Title Field */}
                      <div>
                        <input
                          type="text"
                          placeholder="Title"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className="w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2 text-lg font-semibold text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none focus:ring-1 focus:ring-[#58a6ff]"
                          required
                        />
                      </div>

                      {/* Description with Toolbar */}
                      <div>
                        {/* Write/Preview Tabs */}
                        <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#0d1117]">
                          <div className="flex items-center border-b border-[#30363d] bg-[#161b22]">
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
                              <div className="flex items-center gap-0.5 p-2 border-b border-[#30363d] bg-[#0d1117]">
                                <button
                                  type="button"
                                  onClick={handleBold}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Bold"
                                >
                                  <Bold className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleItalic}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Italic"
                                >
                                  <Italic className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCode}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Code"
                                >
                                  <Code className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleLink}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Link"
                                >
                                  <LinkIcon className="h-4 w-4" />
                                </button>
                                <div className="w-px h-5 bg-[#30363d] mx-1" />
                                <button
                                  type="button"
                                  onClick={handleHeading}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Heading"
                                >
                                  <Heading className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleUnorderedList}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Unordered List"
                                >
                                  <List className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleOrderedList}
                                  className="p-1.5 rounded hover:bg-[#21262d] text-gray-400 hover:text-white transition-colors"
                                  title="Ordered List"
                                >
                                  <ListOrdered className="h-4 w-4" />
                                </button>
                              </div>
                              <textarea
                                ref={textareaRef}
                                placeholder="Leave a comment"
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
                                  {content.split('\n').map((line, i) => {
                                    // Check for headers
                                    if (line.startsWith('### ')) {
                                      return <h3 key={i} className="text-base font-semibold text-white mt-3 mb-2">{line.slice(4)}</h3>;
                                    }
                                    if (line.startsWith('## ')) {
                                      return <h2 key={i} className="text-lg font-semibold text-white mt-3 mb-2">{line.slice(3)}</h2>;
                                    }
                                    if (line.startsWith('# ')) {
                                      return <h1 key={i} className="text-xl font-semibold text-white mt-3 mb-2">{line.slice(2)}</h1>;
                                    }
                                    
                                    // Check for lists
                                    if (line.match(/^\d+\.\s/)) {
                                      const text = line.replace(/^\d+\.\s/, '');
                                      return (
                                        <div key={i} className="flex gap-2 mb-1">
                                          <span className="text-gray-400">{line.match(/^\d+/)?.[0]}.</span>
                                          <span>{text}</span>
                                        </div>
                                      );
                                    }
                                    if (line.match(/^[*-]\s/)) {
                                      const text = line.replace(/^[*-]\s/, '');
                                      return (
                                        <div key={i} className="flex gap-2 mb-1">
                                          <span className="text-gray-400">•</span>
                                          <span>{text}</span>
                                        </div>
                                      );
                                    }
                                    
                                    return (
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
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500 italic">Nothing to preview</p>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="mt-2 flex justify-between items-center">
                          <div className="text-xs text-gray-500">
                            <a href="https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax" target="_blank" rel="noopener noreferrer" className="hover:text-[#58a6ff]">
                              Markdown supported
                            </a>
                          </div>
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
                  {!selectedAssignee && (
                    <div className="text-xs text-gray-500 mb-2">
                      No one — <button type="button" onClick={() => setSelectedAssignee(ASSIGNEES[0].name)} className="text-[#0070f3] hover:underline">Assign Oleksandr</button>
                    </div>
                  )}
                  {selectedAssignee && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white/5">
                      <img 
                        src={ASSIGNEES[0].avatar} 
                        alt={selectedAssignee}
                        className="h-6 w-6 rounded-full"
                      />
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
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={() => setShowLabelMenu(!showLabelMenu)}
                      className="text-xs font-semibold text-gray-400 hover:text-gray-300 transition-colors"
                    >
                      Labels
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowLabelMenu(!showLabelMenu)}
                      className="text-gray-500 hover:text-gray-400"
                    >
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  
                  {/* Selected Labels Display */}
                  {selectedLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedLabels.map((l) => (
                        <span
                          key={l}
                          className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded-full ${LABEL_CONFIG[l].bgColor} ${LABEL_CONFIG[l].color} border border-transparent`}
                        >
                          {LABEL_ICONS[l]}
                          <span className="capitalize">{l}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 mb-2">
                      None yet
                    </div>
                  )}
                  
                  {/* Label Selection Modal */}
                  <AnimatePresence>
                    {showLabelMenu && (
                      <motion.div
                        ref={labelMenuRef}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute right-0 z-50 w-72 mt-1 rounded-lg border border-[#30363d] bg-[#161b22] shadow-2xl"
                        style={{ maxHeight: '400px', overflowY: 'auto' }}
                      >
                        <div className="p-2">
                          <div className="px-2 py-1.5 text-xs font-semibold text-gray-400 border-b border-[#30363d]">
                            Apply labels to this issue
                          </div>
                          <div className="mt-2">
                            <input
                              type="text"
                              placeholder="Filter labels"
                              className="w-full px-2 py-1.5 text-xs bg-[#0d1117] border border-[#30363d] rounded text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none"
                            />
                          </div>
                          <div className="mt-2 max-h-60 overflow-y-auto">
                            {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map((l) => {
                              const isSelected = selectedLabels.includes(l);
                              return (
                                <button
                                  key={l}
                                  type="button"
                                  onClick={() => {
                                    if (isSelected) {
                                      setSelectedLabels(selectedLabels.filter(label => label !== l));
                                      if (label === l) setLabel('feedback');
                                    } else {
                                      setSelectedLabels([...selectedLabels, l]);
                                      setLabel(l);
                                    }
                                  }}
                                  className="w-full flex items-start gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] last:border-0 text-left group transition-colors"
                                >
                                  <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5 ${isSelected ? 'visible' : 'invisible group-hover:visible'}`}>
                                    <Check className="h-4 w-4 text-white" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <div className={`w-2.5 h-2.5 rounded-full ${LABEL_CONFIG[l].color.replace('text-', 'bg-')}`} />
                                      <span className="font-medium text-white capitalize">{l}</span>
                                    </div>
                                    <div className="text-gray-500 mt-1 leading-relaxed">
                                      {l === 'bug' && 'Something isn\'t working'}
                                      {l === 'suggestion' && 'New feature or request'}
                                      {l === 'question' && 'Further information is requested'}
                                      {l === 'feature' && 'Enhancement to existing functionality'}
                                      {l === 'feedback' && 'General feedback or comments'}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Projects */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      onClick={() => setShowProjectMenu(!showProjectMenu)}
                      className="text-xs font-semibold text-gray-400 hover:text-gray-300 transition-colors"
                    >
                      Projects
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowProjectMenu(!showProjectMenu)}
                      className="text-gray-500 hover:text-gray-400"
                    >
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                      </svg>
                    </button>
                  </div>
                  
                  {/* Selected Project Display */}
                  {selectedProject ? (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white/5 mb-2">
                      <Folder className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-300">
                        {PROJECTS.find(p => p.id === selectedProject)?.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedProject('')}
                        className="ml-auto text-gray-500 hover:text-gray-400"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 mb-2">
                      None yet
                    </div>
                  )}
                  
                  {/* Project Selection Modal */}
                  <AnimatePresence>
                    {showProjectMenu && (
                      <motion.div
                        ref={projectMenuRef}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute right-0 z-50 w-72 mt-1 rounded-lg border border-[#30363d] bg-[#161b22] shadow-2xl"
                        style={{ maxHeight: '400px', overflowY: 'auto' }}
                      >
                        <div className="p-2">
                          <div className="px-2 py-1.5 text-xs font-semibold text-gray-400 border-b border-[#30363d] mb-2">
                            Select projects
                          </div>
                          <input
                            type="text"
                            placeholder="Filter projects"
                            className="w-full px-2 py-1.5 text-xs bg-[#0d1117] border border-[#30363d] rounded text-white placeholder-gray-500 focus:border-[#58a6ff] focus:outline-none mb-2"
                          />
                          <div className="text-xs text-gray-500 px-2 py-1">Recent</div>
                          <div className="space-y-0.5">
                            {PROJECTS.map((project) => {
                              const isSelected = selectedProject === project.id;
                              return (
                                <button
                                  key={project.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedProject(isSelected ? '' : project.id);
                                    setShowProjectMenu(false);
                                  }}
                                  className="w-full flex items-start gap-3 px-4 py-2.5 text-xs hover:bg-[#21262d] border-b border-[#30363d] last:border-0 text-left group transition-colors"
                                >
                                  <div className={`w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5 ${isSelected ? 'visible' : 'invisible group-hover:visible'}`}>
                                    <Check className="h-4 w-4 text-white" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <Folder className="h-4 w-4 text-gray-400" />
                                      <span className="font-medium text-white">{project.name}</span>
                                    </div>
                                    <div className="text-gray-500 leading-relaxed">{project.description}</div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          <div className="text-xs text-gray-500 px-2 py-2 mt-2 border-t border-[#30363d]">
                            Organization
                          </div>
                          <div className="px-2 py-1 text-xs text-gray-500">
                            No projects
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
                  <div className="flex items-center justify-between gap-2 mt-6 pt-6 border-t border-[#30363d]">
                    <div className="text-xs text-gray-500">{content.length}/2000 characters</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          setShowPreview(false);
                          setTitle('');
                        }}
                        className="rounded-lg border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm text-gray-300 transition-colors hover:bg-[#30363d]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex items-center gap-2 rounded-lg bg-[#238636] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2ea043] disabled:opacity-50"
                      >
                        {isSubmitting ? 'Creating...' : 'Create issue'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Comments/Issues List - GitHub Style */}
      <div className="rounded-lg border border-[#30363d] bg-[#0d1117]">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-[#30363d] px-4 py-3">
          <button 
            onClick={() => setFilterStatus('open')}
            className={`flex items-center gap-2 hover:text-white transition-colors ${filterStatus === 'open' ? 'text-white font-semibold' : 'text-gray-500'}`}
          >
            <Circle className="h-4 w-4" />
            <span className="text-sm">
              {comments.filter(c => c.status === 'open' || c.status === 'in-progress').length} Open
            </span>
          </button>
          <button 
            onClick={() => setFilterStatus('closed')}
            className={`flex items-center gap-2 hover:text-white transition-colors ${filterStatus === 'closed' ? 'text-white font-semibold' : 'text-gray-500'}`}
          >
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm">
              {comments.filter(c => c.status === 'closed' || c.status === 'resolved').length} Closed
            </span>
          </button>
        </div>

        {filteredComments.length === 0 ? (
          <div className="p-8 text-center">
            <MessageSquare className="mx-auto mb-2 h-8 w-8 text-gray-600" />
            <p className="text-sm text-gray-500">No issues found.</p>
          </div>
        ) : (
          <div>
            <AnimatePresence mode="sync" initial={false}>
              {displayedComments.map((comment, index) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  isAdmin={isAdmin}
                  onReact={handleAddReaction}
                  onUpdateStatus={handleUpdateStatus}
                  onReply={(parentId) => {
                    setReplyingTo(parentId);
                    setTitle(''); // Clear title or maybe set it to "Re: ..."
                    setContent('');
                    setShowForm(true);
                  }}
                  replyingTo={replyingTo}
                  onSubmitReply={(e, parentId) => handleSubmitComment(e, parentId)}
                  replyContent={content}
                  setReplyContent={setContent}
                  isSubmitting={isSubmitting}
                  onCancelReply={() => setReplyingTo(null)}
                  formatDate={formatDate}
                  getReactionCount={getReactionCount}
                  isLast={index === displayedComments.length - 1}
                  selectedProject={selectedProject}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Load More Button */}
        {hasMoreComments && (
          <div className="border-t border-[#30363d] px-4 py-3">
            <button
              onClick={() => setShowAllComments(!showAllComments)}
              className="w-full rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm text-gray-300 transition-colors hover:bg-[#30363d] hover:text-white flex items-center justify-center gap-2"
            >
              {showAllComments ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Load {filteredComments.length - displayedComments.length} More
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface CommentCardProps {
  comment: Comment;
  isAdmin: boolean;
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
  isLast?: boolean;
  selectedProject?: string;
}

function CommentCard({
  comment,
  isAdmin,
  onReact,
  onUpdateStatus,
  onReply,
  replyingTo,
  onSubmitReply,
  replyContent,
  setReplyContent,
  isSubmitting,
  onCancelReply,
  selectedProject,
  formatDate,
  getReactionCount,
  depth = 0,
  isLast = false,
}: CommentCardProps) {
  const { user } = useAuth();
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const labelConfig = LABEL_CONFIG[comment.label as CommentLabel] || LABEL_CONFIG.feedback;
  const statusConfig = STATUS_CONFIG[comment.status as CommentStatus] || STATUS_CONFIG.open;
  const isOpen = comment.status === 'open' || comment.status === 'in-progress';
  
  // Check if current user has reacted
  const userReaction = comment.reactions?.find(r => r.userId === user?.id || (user?.name && r.reactorName === user.name))?.emoji;
  const AVAILABLE_REACTIONS = ['👍', '👎', '❤️', '🎉', '🚀', '👀', '😄', '😕'];

  if (depth > 0) {
    // Nested reply - Threaded styling
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative pl-4 mt-3 group/reply"
      >
        {/* Thread line */}
        <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#30363d] group-hover/reply:bg-[#58a6ff]/50 transition-colors rounded-full" />
        
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {comment.user?.avatarUrl ? (
                <img src={comment.user.avatarUrl} alt={comment.authorName} className="h-4 w-4 rounded-full" />
              ) : (
                <div className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500 text-[8px] font-bold text-white">
                  {comment.authorName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-sm font-semibold text-white">{comment.authorName}</span>
              <span className="text-xs text-gray-500">commented {formatDate(comment.createdAt)}</span>
              
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${labelConfig.bgColor} ${labelConfig.color} border border-transparent`}>
                {LABEL_ICONS[comment.label as CommentLabel]}
                <span className="capitalize">{comment.label}</span>
              </span>
            </div>
          </div>
          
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
          
          <p className="whitespace-pre-wrap text-sm text-gray-300 break-words leading-relaxed">{comment.content}</p>
          
          <div className="mt-3 flex items-center gap-4">
            <button
              onClick={() => onReply(comment.id)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-[#58a6ff] transition-colors"
            >
              <MessageSquare className="h-3 w-3" />
              Reply
            </button>
            
            {/* Reactions for replies */}
            <div className="flex items-center gap-2">
              {AVAILABLE_REACTIONS.map(emoji => {
                const count = getReactionCount(comment, emoji);
                if (count === 0) return null;
                const isUserReaction = userReaction === emoji;
                return (
                  <button
                    key={emoji}
                    onClick={() => onReact(comment.id, emoji)}
                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs transition-colors ${
                      isUserReaction 
                        ? 'bg-[#58a6ff]/10 text-[#58a6ff] border border-[#58a6ff]/20' 
                        : 'bg-white/5 text-gray-400 hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    {emoji} {count}
                  </button>
                );
              })}
              
              {/* Add reaction button for replies */}
              <div className="relative">
                <button
                  onClick={() => setShowReactionPicker(!showReactionPicker)}
                  className="flex items-center gap-1 text-xs text-gray-400 hover:text-[#58a6ff] transition-colors opacity-0 group-hover/reply:opacity-100"
                >
                  <Smile className="h-3 w-3" />
                </button>
                
                <AnimatePresence>
                  {showReactionPicker && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setShowReactionPicker(false)} 
                      />
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="absolute bottom-full left-0 mb-2 z-50 flex gap-1 p-1 rounded-lg border border-[#30363d] bg-[#161b22] shadow-xl"
                      >
                        {AVAILABLE_REACTIONS.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => {
                              onReact(comment.id, emoji);
                              setShowReactionPicker(false);
                            }}
                            className={`p-1.5 rounded hover:bg-[#30363d] transition-colors text-lg ${
                              userReaction === emoji ? 'bg-[#58a6ff]/20' : ''
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // GitHub-style issue list item
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`group ${!isLast ? 'border-b border-[#30363d]' : ''}`}
    >
      <div className="flex gap-3 px-4 py-3 hover:bg-[#161b22] transition-colors">
        {/* Status Icon */}
        <div className="flex-shrink-0 pt-1">
          {isOpen ? (
            <Circle className="h-4 w-4 text-[#3fb950]" />
          ) : (
            <CheckCircle className="h-4 w-4 text-[#8957e5]" />
          )}
        </div>

        {/* Issue Content */}
        <div className="flex-1 min-w-0">
          {/* Title and Labels */}
          <div className="flex items-start gap-2 mb-1">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm font-semibold text-white hover:text-[#58a6ff] text-left flex-1"
            >
              {(() => {
                const lines = comment.content.split('\n');
                const titleLine = lines[0] || 'Untitled Issue';
                return titleLine.replace(/^Title:\s*/i, '').slice(0, 100);
              })()}
            </button>
            
            {/* Labels */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${labelConfig.bgColor} ${labelConfig.color} border border-transparent`}>
                {LABEL_ICONS[comment.label as CommentLabel]}
                <span className="capitalize">{comment.label}</span>
              </span>
            </div>
          </div>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
            <div className="flex items-center gap-1">
              <span>#{comment.id} opened {formatDate(comment.createdAt)} by</span>
              <div className="flex items-center gap-1">
                {comment.user?.avatarUrl ? (
                  <img src={comment.user.avatarUrl} alt={comment.authorName} className="h-3.5 w-3.5 rounded-full" />
                ) : null}
                <span className="font-medium text-gray-400">{comment.authorName}</span>
              </div>
            </div>
            
            {/* Comment count */}
            {comment.replies && comment.replies.length > 0 && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  {comment.replies.length}
                </span>
              </>
            )}
            
            {/* Total reaction count */}
            {comment.reactions && comment.reactions.length > 0 && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1">
                  {AVAILABLE_REACTIONS.reduce((total, emoji) => {
                    return total + getReactionCount(comment, emoji);
                  }, 0)} reactions
                </span>
              </>
            )}

            {/* Admin Info - Inline */}
            {isAdmin && (comment.ipAddress || comment.location) && (
              <>
                <span>•</span>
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
              </>
            )}
          </div>

          {/* Expanded Content */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
                className="overflow-hidden"
              >
                <div className="pt-3">
                  <div className="rounded-md border border-[#30363d] bg-[#161b22] p-4">
                    <div className="whitespace-pre-wrap text-sm text-gray-300 break-words markdown-content">
                      {(() => {
                        const lines = comment.content.split('\n');
                        const descriptionLines = lines.slice(1).filter(line => line.trim());
                        const description = descriptionLines.join('\n');
                        
                        if (!description) return <span className="text-gray-500 italic">No description provided.</span>;
                        
                        // Parse markdown (simplified)
                        return description.split('\n').map((line, i) => {
                          if (line.startsWith('### ')) return <h3 key={i} className="text-base font-semibold text-white mt-3 mb-2">{line.slice(4)}</h3>;
                          if (line.startsWith('## ')) return <h2 key={i} className="text-lg font-semibold text-white mt-3 mb-2">{line.slice(3)}</h2>;
                          if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-semibold text-white mt-3 mb-2">{line.slice(2)}</h1>;
                          if (line.match(/^\d+\.\s/)) return <div key={i} className="flex gap-2 mb-1"><span className="text-gray-400">{line.match(/^\d+/)?.[0]}.</span><span>{line.replace(/^\d+\.\s/, '')}</span></div>;
                          if (line.match(/^[*-]\s/)) return <div key={i} className="flex gap-2 mb-1"><span className="text-gray-400">•</span><span>{line.replace(/^[*-]\s/, '')}</span></div>;
                          return <p key={i} className="mb-2 last:mb-0">{line}</p>;
                        });
                      })()}
                    </div>
                  </div>
                  
                  {/* Reactions */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {AVAILABLE_REACTIONS.map(emoji => {
                      const count = getReactionCount(comment, emoji);
                      if (count === 0) return null;
                      const isUserReaction = userReaction === emoji;
                      return (
                        <motion.button
                          key={emoji}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onReact(comment.id, emoji)}
                          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-all border ${
                            isUserReaction 
                              ? 'bg-[#58a6ff]/10 border-[#58a6ff]/30 text-[#58a6ff]' 
                              : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20'
                          }`}
                        >
                          <span>{emoji}</span>
                          <span className="font-medium">{count}</span>
                        </motion.button>
                      );
                    })}
                    
                    {/* Add Reaction Button */}
                    <div className="relative">
                      <button
                        onClick={() => setShowReactionPicker(!showReactionPicker)}
                        className="flex items-center justify-center w-7 h-7 rounded-full border border-dashed border-gray-600 text-gray-400 hover:text-white hover:border-gray-400 transition-colors"
                      >
                        <Smile className="h-4 w-4" />
                      </button>
                      
                      <AnimatePresence>
                        {showReactionPicker && (
                          <>
                            <div 
                              className="fixed inset-0 z-40" 
                              onClick={() => setShowReactionPicker(false)} 
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.9, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.9, y: 10 }}
                              className="absolute bottom-full left-0 mb-2 z-50 flex gap-1 p-2 rounded-lg border border-[#30363d] bg-[#161b22] shadow-xl w-max"
                            >
                              {AVAILABLE_REACTIONS.map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={() => {
                                    onReact(comment.id, emoji);
                                    setShowReactionPicker(false);
                                  }}
                                  className={`p-2 rounded hover:bg-[#30363d] transition-colors text-xl ${
                                    userReaction === emoji ? 'bg-[#58a6ff]/20' : ''
                                  }`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  
                  {/* Project Badge */}
                  {selectedProject && (
                    <div className="mt-3 flex items-center gap-2">
                      <Folder className="h-3 w-3 text-gray-500" />
                      <span className="text-xs text-gray-400">
                        Project: <span className="text-gray-300">{PROJECTS.find(p => p.id === selectedProject)?.name || selectedProject}</span>
                      </span>
                    </div>
                  )}
                  
                  {/* Actions */}
                  <div className="mt-3 flex items-center gap-4">
                      <button
                        onClick={() => onReply(comment.id)}
                        className="flex items-center gap-1 text-xs text-gray-400 hover:text-[#58a6ff] transition-colors"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Reply
                      </button>
                      
                      {isAdmin && (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowStatusMenu(!showStatusMenu);
                            }}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white"
                          >
                            <MoreHorizontal className="h-3 w-3" />
                            Change Status
                          </button>
                          
                          <AnimatePresence>
                            {showStatusMenu && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="absolute left-0 top-full mt-1 z-20 w-40 rounded-lg border border-[#30363d] bg-[#161b22] shadow-xl overflow-hidden"
                              >
                                {(Object.keys(STATUS_CONFIG) as CommentStatus[]).map((status) => (
                                  <button
                                    key={status}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onUpdateStatus(comment.id, status);
                                      setShowStatusMenu(false);
                                    }}
                                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-[#21262d] transition-colors text-left ${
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

                    {/* Nested Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-3 space-y-3">
                        {comment.replies.map((reply) => (
                          <CommentCard
                            key={reply.id}
                            comment={reply}
                            isAdmin={isAdmin}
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
                            selectedProject={selectedProject}
                          />
                        ))}
                      </div>
                    )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

export default FeedbackSection;
