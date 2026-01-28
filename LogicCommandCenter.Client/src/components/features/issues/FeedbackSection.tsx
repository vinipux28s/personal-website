import { useState, useEffect, useRef, createContext, useContext, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  ChevronDown, ChevronUp, CheckCircle, Search, X, Check,
  LogIn, LogOut, Github, Shield, Pin, ArrowUpDown
} from 'lucide-react';
import { toast } from 'sonner';
import { IssueDetailModal } from './IssueDetailModal';
import { useGuestbookHub } from '../../../api/guestbookHub';
import { apiConfig } from '../../../api/config';
import { useAuth } from '../../../context/AuthContext';
import type {
  Comment, CreateCommentRequest, AddReactionRequest,
  CommentLabel, CommentStatus, UpdateStatusRequest
} from '../../../types/guestbook';
import { LABEL_CONFIG } from '../../../types/guestbook';
import { LabelSelector, LABEL_ICONS } from './selectors/LabelSelector';
import { ProjectSelector } from './selectors/ProjectSelector';
import { AssigneeSelector } from './selectors/AssigneeSelector';
import { MarkdownEditor } from './MarkdownEditor';
import { UserMenu } from '../../ui/UserMenu';
import { parseQuery, buildQueryString, type ParsedQuery } from '../../../utils/queryParser';

// Admin context
interface AdminContextType {
  isAdmin: boolean;
  setIsAdmin: (value: boolean) => void;
}

const AdminContext = createContext<AdminContextType>({ isAdmin: false, setIsAdmin: () => { } });

export const useAdmin = () => useContext(AdminContext);

// Admin mode provider
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);

  return (
    <AdminContext.Provider value={{ isAdmin, setIsAdmin }}>
      {children}
    </AdminContext.Provider>
  );
}

interface FeedbackSectionProps {
  maxInitialComments?: number;
}

export function FeedbackSection({ maxInitialComments = 3 }: FeedbackSectionProps) {
  const { isAdmin } = useAdmin();
  const { user, login, logout, token } = useAuth();

  // Initialize query string from URL
  const getInitialQuery = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get('q') || 'is:open';
  };

  // Form state
  const [title, setTitle] = useState('');
  const [selectedIssue, setSelectedIssueState] = useState<Comment | null>(null);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedLabels, setSelectedLabels] = useState<CommentLabel[]>(['feedback']);

  // Search/Filter state  
  const [queryString, setQueryString] = useState(getInitialQuery());
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>(parseQuery(getInitialQuery()));
  const [selectedIssues, setSelectedIssues] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'comments' | 'reactions' | 'best'>('created');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [reactionFilter, setReactionFilter] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Filter dropdown states
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const sectionRef = useRef<HTMLDivElement>(null);

  const { comments, setComments, activeConnections, isConnected } = useGuestbookHub({
    autoConnect: true,
  });

  const setSelectedIssue = (issue: Comment | null) => {
    setSelectedIssueState(issue);
    const url = new URL(window.location.href);
    if (issue) {
      url.searchParams.set('issue', issue.id.toString());
    } else {
      url.searchParams.delete('issue');
    }
    window.history.pushState({}, '', url);
  };

  // Update query string and URL
  const updateQuery = useCallback((newQuery: string) => {
    setQueryString(newQuery);
    setParsedQuery(parseQuery(newQuery));

    const url = new URL(window.location.href);
    url.searchParams.set('q', newQuery);
    window.history.pushState({}, '', url);
  }, []);

  // Handle search input change with debouncing
  const handleSearchInput = (value: string) => {
    if (searchInputRef.current) {
      searchInputRef.current.value = value;
    }
    setQueryString(value);

    // Show suggestions
    if (value.trim()) {
      const suggestions = generateSearchSuggestions(value);
      setSearchSuggestions(suggestions);
      setShowSearchSuggestions(suggestions.length > 0);
    } else {
      setShowSearchSuggestions(false);
    }

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new debounce timer for query update
    debounceTimerRef.current = setTimeout(() => {
      updateQuery(value);
    }, 300);
  };

                      [
                        { key: 'created', label: 'Created on' },
                        { key: 'updated', label: 'Last updated' },
                        { key: 'comments', label: 'Total comments' },
                        { key: 'best', label: 'Best match' },
                      ].map((option) => (
                        <button
                          key={option.key}
                          onClick={() => {
                            setSortBy(option.key as typeof sortBy);
                            setReactionFilter(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                            sortBy === option.key
                              ? 'bg-[#21262d] text-white'
                              : 'text-gray-300 hover:bg-[#21262d]'
                          }`}
                        >
                          {sortBy === option.key && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                          {sortBy !== option.key && <span className="h-3.5 w-3.5" />}
                          {option.label}
                        </button>
                      ))}

                      <div className="relative group">
                        <button
                          onClick={() => {
                            setSortBy('reactions');
                            setReactionFilter(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 ${
                            sortBy === 'reactions'
                              ? 'bg-[#21262d] text-white'
                              : 'text-gray-300 hover:bg-[#21262d]'
                          }`}
                        >
                          {sortBy === 'reactions' && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                          {sortBy !== 'reactions' && <span className="h-3.5 w-3.5" />}
                          <span className="flex-1">Reactions</span>
                          <ChevronDown className="h-3 w-3 rotate-[-90deg]" />
                        </button>
                        <div className="absolute left-full top-0 ml-2 w-56 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity">
                          <div className="p-2">
                            <button
                              onClick={() => {
                                setSortBy('reactions');
                                setReactionFilter(null);
                                setOpenDropdown(null);
                              }}
                              className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                                sortBy === 'reactions' && reactionFilter === null
                                  ? 'bg-[#21262d] text-white'
                                  : 'text-gray-300 hover:bg-[#21262d]'
                              }`}
                            >
                              {sortBy === 'reactions' && reactionFilter === null && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                              {!(sortBy === 'reactions' && reactionFilter === null) && <span className="h-3.5 w-3.5" />}
                              Total reactions
                            </button>
                            {[
                              { emoji: '👍', name: 'Thumbs up' },
                              { emoji: '❤️', name: 'Heart' },
                              { emoji: '😂', name: 'Laughing' },
                              { emoji: '😮', name: 'Surprised' },
                              { emoji: '😢', name: 'Sad' },
                              { emoji: '🎉', name: 'Celebration' },
                            ].map(({ emoji, name }) => (
                              <button
                                key={emoji}
                                onClick={() => {
                                  setSortBy('reactions');
                                  setReactionFilter(emoji);
                                  setOpenDropdown(null);
                                }}
                                className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                                  sortBy === 'reactions' && reactionFilter === emoji
                                    ? 'bg-[#21262d] text-white'
                                    : 'text-gray-300 hover:bg-[#21262d]'
                                }`}
                              >
                                {sortBy === 'reactions' && reactionFilter === emoji && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                                {!(sortBy === 'reactions' && reactionFilter === emoji) && <span className="h-3.5 w-3.5" />}
                                <span className="text-base">{emoji}</span>
                                <span className="text-gray-500">{name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
    if (openDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openDropdown]);

  // Close menus when clicking outside
  // useEffect(() => {
  //   const handleClickOutside = (event: MouseEvent) => {
  //     if (projectMenuRef.current && !projectMenuRef.current.contains(event.target as Node)) {
  //       setShowProjectMenu(false);
  //     }
  //     if (labelMenuRef.current && !labelMenuRef.current.contains(event.target as Node)) {
  //       setShowLabelMenu(false);
  //     }
  //   };

  //   document.addEventListener('mousedown', handleClickOutside);
  //   return () => document.removeEventListener('mousedown', handleClickOutside);
  // }, []);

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
      const request: CreateCommentRequest = {
        title: effectiveParentId ? '' : title.trim(),
        content: content.trim(),
        labels: selectedLabels,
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

      // toast.success(effectiveParentId ? 'Reply posted! 🎉' : 'Issue created! 🎉');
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

  const handleModalComment = async (content: string, parentId?: number) => {
    if (!user) {
      toast.error('Please login to post');
      throw new Error('Not logged in');
    }

    try {
      const request: CreateCommentRequest = {
        title: '',
        content: content,
        labels: ['feedback'],
        parentId: parentId,
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error('Failed to post comment');
    } catch (error) {
      console.error('Error posting comment:', error);
      throw error;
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

      // toast.success('Reaction added! 👍');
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
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || `Failed to update status (${response.status})`);
      }

      // toast.success(`Status updated to ${STATUS_CONFIG[status].label}`);

      // Reload comments
      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }
    } catch (error: any) {
      console.error('Failed to update status:', error);
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleUpdateIssue = async (commentId: number, title: string, content: string, labels: CommentLabel[], projects: string[], assigneeId?: string) => {
    try {
      const payload = {
        title,
        content,
        labels,
        projects,
        assigneeId: assigneeId || null
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || `Failed to update issue (${response.status})`);
      }

      const updatedComment = await response.json();

      // Update selected issue if it's the one being edited
      if (selectedIssue && selectedIssue.id === commentId) {
        setSelectedIssueState(updatedComment);
      }

      // toast.success('Issue updated');
    } catch (error: any) {
      console.error('Failed to update issue:', error);
      toast.error(error.message || 'Could not update issue. You may not have permission to edit this issue.');
    }
  };

  const handleTogglePin = async (commentId: number) => {
    if (!token) return;
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/pin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to toggle pin');

      const updatedComment = await response.json();

      // Update local state
      setComments(prev => prev.map(c => c.id === commentId ? updatedComment : c));
      if (selectedIssue?.id === commentId) {
        setSelectedIssueState(updatedComment);
      }

      // toast.success(updatedComment.isPinned ? 'Issue pinned' : 'Issue unpinned');
    } catch (error) {
      console.error('Failed to toggle pin:', error);
      toast.error('Failed to update pin status');
    }
  };

  const handleDeleteIssue = async (commentId: number) => {
    if (!confirm('Are you sure you want to delete this issue?')) return;
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete');

      setSelectedIssue(null);
      // toast.success('Issue deleted');
    } catch (error) {
      toast.error('Failed to delete issue');
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete');

      // toast.success('Comment deleted');
    } catch (error) {
      toast.error('Failed to delete comment');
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

  const toggleSelectAll = () => {
    if (selectedIssues.size === displayedComments.length) {
      setSelectedIssues(new Set());
    } else {
      setSelectedIssues(new Set(displayedComments.map(c => c.id)));
    }
  };

  const handleBulkStatusUpdate = async (status: CommentStatus) => {
    const issueIds = Array.from(selectedIssues);
    const request: UpdateStatusRequest = { status };

    try {
      for (const issueId of issueIds) {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issueId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || errorData.error || `Failed to update issue ${issueId}`);
        }
      }

      // Reload comments
      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }

      setSelectedIssues(new Set());
      toast.success(`Updated ${issueIds.length} issue${issueIds.length > 1 ? 's' : ''}`);
    } catch (error: any) {
      console.error('Failed to bulk update issues:', error);
      toast.error(error.message || 'Failed to update issues');
    }
  };

  // Get unique values for filter dropdowns
  const getUniqueAuthors = () => {
    const authors = new Set(comments.map(c => c.authorName).filter(Boolean));
    return Array.from(authors).sort();
  };

  const getUniqueLabels = () => {
    const labels = new Set<string>();
    comments.forEach(c => {
      (c.labels || []).forEach(label => labels.add(label));
    });
    return Array.from(labels).sort();
  };

  const getUniqueProjects = () => {
    const projects = new Set(comments.flatMap(c => c.projects || []));
    return Array.from(projects).sort();
  };

  // Generate search suggestions based on current query
  const generateSearchSuggestions = (query: string) => {
    const suggestions: string[] = [];
    const lastWord = query.split(/\s+/).pop()?.toLowerCase() || '';

    // If user is typing a qualifier
    if (lastWord.includes(':')) {
      const [key, value] = lastWord.split(':');

      if (key === 'author') {
        getUniqueAuthors()
          .filter(a => a.toLowerCase().includes(value))
          .slice(0, 5)
          .forEach(a => suggestions.push(`author:${a}`));
      } else if (key === 'label') {
        getUniqueLabels()
          .filter(l => l.toLowerCase().includes(value))
          .slice(0, 5)
          .forEach(l => suggestions.push(`label:${l}`));
      } else if (key === 'project') {
        getUniqueProjects()
          .filter(p => p.toLowerCase().includes(value))
          .slice(0, 5)
          .forEach(p => suggestions.push(`project:${p}`));
      } else if (key === 'is') {
        ['open', 'closed'].filter(s => s.startsWith(value)).forEach(s => suggestions.push(`is:${s}`));
      }
    } else if (lastWord.length > 0) {
      // Suggest available qualifiers
      if ('author'.startsWith(lastWord)) suggestions.push('author:');
      if ('label'.startsWith(lastWord)) suggestions.push('label:');
      if ('project'.startsWith(lastWord)) suggestions.push('project:');
      if ('is'.startsWith(lastWord)) suggestions.push('is:');
    }

    return suggestions.slice(0, 5);
  };

  const filteredComments = comments
    .filter(c => {
      // Status filter
      if (parsedQuery.status === 'open' && c.status !== 'open') return false;
      if (parsedQuery.status === 'closed' && c.status !== 'closed') return false;

      // Label filter
      if (parsedQuery.labels.length > 0) {
        const commentLabels = (c.labels || []).map(l => l.toLowerCase());
        const hasAnyLabel = parsedQuery.labels.some(label => commentLabels.includes(label));
        if (!hasAnyLabel) return false;
      }

      // Author filter
      if (parsedQuery.authors.length > 0) {
        const hasAuthor = parsedQuery.authors.some(author =>
          c.authorName.toLowerCase().includes(author)
        );
        if (!hasAuthor) return false;
      }

      // Assignee filter
      if (parsedQuery.assignees.length > 0) {
        const assigneeName = c.assignee?.name?.toLowerCase() || '';
        const hasAssignee = parsedQuery.assignees.some(assignee =>
          assigneeName.includes(assignee)
        );
        if (!hasAssignee) return false;
      }

      // Project filter
      if (parsedQuery.projects.length > 0) {
        const commentProjects = (c.projects || []).map(p => p.toLowerCase());
        const hasAnyProject = parsedQuery.projects.some(project => commentProjects.includes(project));
        if (!hasAnyProject) return false;
      }

      // Free text search
      if (parsedQuery.searchText) {
        const searchTerms = parsedQuery.searchText.toLowerCase().split(/\s+/);
        const title = (c.title || '').toLowerCase();
        const content = c.content.toLowerCase();
        const author = c.authorName.toLowerCase();
        const searchableText = `${title} ${content} ${author}`;

        const hasAllTerms = searchTerms.every(term => searchableText.includes(term));
        if (!hasAllTerms) return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Sort by pinned status first (pinned items first)
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      
      let comparison = 0;
      
      // Apply the selected sort method
      switch (sortBy) {
        case 'created':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'updated':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'comments':
          comparison = (a.replies?.length || 0) - (b.replies?.length || 0);
          break;
        case 'reactions':
          if (reactionFilter) {
            const aCount = (a.reactions?.filter(r => r.emoji === reactionFilter).length || 0);
            const bCount = (b.reactions?.filter(r => r.emoji === reactionFilter).length || 0);
            comparison = aCount - bCount;
          } else {
            comparison = (a.reactions?.length || 0) - (b.reactions?.length || 0);
          }
          break;
        case 'best':
          // Best match: combination of recent and comments
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        default:
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      
      // Apply sort order
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const displayedComments = showAllComments ? filteredComments : filteredComments.slice(0, maxInitialComments);
  const hasMoreComments = filteredComments.length > maxInitialComments;

  return (
    <div
      ref={sectionRef}
      id="feedback-section"
      className="w-full rounded-2xl p-6 min-h-[70vh] max-h-[85vh] overflow-y-auto"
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
          <UserMenu />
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
                            <img
                              src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                              alt={user.name}
                              className="h-5 w-5 rounded-full"
                            />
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
                        <MarkdownEditor
                          value={content}
                          onChange={setContent}
                          placeholder="Leave a comment"
                          minHeight="200px"
                        />
                      </div>
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-6">
                      {/* Assignees */}
                      <AssigneeSelector
                        selectedAssignee={selectedAssignee}
                        onChange={setSelectedAssignee}
                      />

                      {/* Labels */}
                      <LabelSelector
                        selectedLabels={selectedLabels}
                        onChange={setSelectedLabels}
                      />

                      {/* Projects */}
                      <ProjectSelector
                        selectedProjects={selectedProjects}
                        onChange={setSelectedProjects}
                      />

                      {/* Milestone */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-xs font-semibold text-gray-400">Milestone</label>
                          <button type="button" className="text-gray-500 hover:text-gray-400">
                            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                              <path d="M8 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM1.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm13 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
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
        {/* GitHub-Style Navigation Bar */}
        <div className="border-b border-[#30363d] bg-[#0d1117] px-4 py-3 flex items-center justify-between gap-4">
          {/* Left: Search and Filters */}
          <div className="flex items-center gap-3 flex-1 relative">
            {/* Search Input */}
            <div className="flex-1 flex items-center gap-2 bg-[#21262d] rounded-md px-3 py-2 border border-[#30363d] focus-within:border-[#58a6ff] max-w-2xl">
              <Search className="h-4 w-4 text-gray-500" />
              <input
                ref={searchInputRef}
                type="text"
                value={queryString}
                onChange={(e) => handleSearchInput(e.target.value)}
                onFocus={() => showSearchSuggestions && setShowSearchSuggestions(true)}
                onKeyDown={(e) => {
                  if (!showSearchSuggestions || searchSuggestions.length === 0) return;
                  
                  switch (e.key) {
                    case 'ArrowDown':
                      e.preventDefault();
                      setSelectedSuggestionIndex(prev => 
                        prev < searchSuggestions.length - 1 ? prev + 1 : prev
                      );
                      break;
                    case 'ArrowUp':
                      e.preventDefault();
                      setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
                      break;
                    case 'Enter':
                      e.preventDefault();
                      if (selectedSuggestionIndex >= 0) {
                        const suggestion = searchSuggestions[selectedSuggestionIndex];
                        const baseQuery = queryString.split(/\s+/).slice(0, -1).join(' ');
                        const newQuery = baseQuery ? `${baseQuery} ${suggestion}` : suggestion;
                        handleSearchInput(newQuery);
                        if (searchInputRef.current) searchInputRef.current.value = newQuery;
                        setSelectedSuggestionIndex(-1);
                      }
                      break;
                    case 'Escape':
                      setShowSearchSuggestions(false);
                      setSelectedSuggestionIndex(-1);
                      break;
                  }
                }}
                placeholder="is:issue label:bug"
                className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none"
              />
              {queryString && (
                <button
                  onClick={() => {
                    handleSearchInput('is:open');
                    if (searchInputRef.current) searchInputRef.current.value = 'is:open';
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Search Suggestions Dropdown */}
            {showSearchSuggestions && searchSuggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full mt-1 left-0 z-50 w-full max-w-2xl bg-[#161b22] border border-[#30363d] rounded-md shadow-lg"
                onMouseLeave={() => setSelectedSuggestionIndex(-1)}
              >
                {searchSuggestions.map((suggestion, idx) => {
                  // Filter out suggestions that are already in the query
                  const lastWord = queryString.split(/\s+/).pop()?.toLowerCase() || '';
                  if (lastWord.toLowerCase() === suggestion.toLowerCase()) {
                    return null;
                  }
                  
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        const baseQuery = queryString.split(/\s+/).slice(0, -1).join(' ');
                        const newQuery = baseQuery ? `${baseQuery} ${suggestion}` : suggestion;
                        handleSearchInput(newQuery);
                        if (searchInputRef.current) searchInputRef.current.value = newQuery;
                        setSelectedSuggestionIndex(-1);
                      }}
                      onMouseEnter={() => setSelectedSuggestionIndex(idx)}
                      className={`w-full text-left px-3 py-2 text-xs border-b border-[#30363d] last:border-0 transition-colors ${
                        selectedSuggestionIndex === idx
                          ? 'bg-[#21262d] text-white'
                          : 'text-gray-300 hover:bg-[#21262d]'
                      }`}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </motion.div>
            )}

          </div>

          {/* Right: New Issue Button */}
          <button
            onClick={() => {
              setReplyingTo(null);
              setTitle('');
              setContent('');
              setShowForm(true);
            }}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#238636] border border-[#238636] rounded-md hover:bg-[#2ea043] transition-colors flex-shrink-0"
          >
            New issue
          </button>
        </div>

        {/* Filter Toolbar - GitHub Style or Bulk Actions */}
        <div className="border-b border-[#30363d] bg-[#0d1117]">
          <AnimatePresence mode="wait">
            {selectedIssues.size > 0 ? (
              // Bulk Actions Bar - Replace filter row when items selected
              <motion.div
                key="bulk-actions"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-4 py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  {filteredComments.length > 0 && (
                    <input
                      type="checkbox"
                      checked={selectedIssues.size > 0 && selectedIssues.size === displayedComments.length}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = selectedIssues.size > 0 && selectedIssues.size < displayedComments.length;
                        }
                      }}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded cursor-pointer accent-[#3fb950]"
                      title="Select all"
                    />
                  )}
                  <span className="text-xs font-medium text-gray-300">{selectedIssues.size} selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleBulkStatusUpdate('open')}
                    className="px-3 py-1.5 text-xs rounded-md border border-[#30363d] text-gray-300 hover:border-[#58a6ff] hover:text-[#58a6ff] hover:bg-[#0d1117] transition-colors"
                  >
                    Mark as open
                  </button>
                  <button
                    onClick={() => handleBulkStatusUpdate('closed')}
                    className="px-3 py-1.5 text-xs rounded-md border border-[#30363d] text-gray-300 hover:border-[#8957e5] hover:text-[#8957e5] hover:bg-[#0d1117] transition-colors"
                  >
                    Mark as closed
                  </button>
                </div>
              </motion.div>
            ) : (
              // Normal Filter Row
              <motion.div
                key="filters"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-4 py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  {/* Selection Checkbox */}
                  {filteredComments.length > 0 && (
                    <input
                      type="checkbox"
                      checked={selectedIssues.size > 0 && selectedIssues.size === displayedComments.length}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = selectedIssues.size > 0 && selectedIssues.size < displayedComments.length;
                        }
                      }}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded cursor-pointer accent-[#3fb950]"
                      title="Select all"
                    />
                  )}

                  {/* Status Tabs - GitHub Style */}
                  <div className="flex items-center gap-1 border-l border-[#30363d] pl-4">
                    <button
                      onClick={() => {
                        if (parsedQuery.status === 'open') {
                          updateQuery(queryString.replace(/is:open\s*/g, '').trim() || 'is:open');
                        } else {
                          const newQuery = queryString.replace(/is:(open|closed)\s*/g, '').trim();
                          updateQuery(`${newQuery} is:open`.trim());
                        }
                      }}
                      className={`flex items-center gap-2 px-3 py-1 text-sm rounded-full transition-colors ${parsedQuery.status === 'open'
                          ? 'text-white bg-[#21262d] border border-[#30363d]'
                          : 'text-gray-400 hover:text-gray-200 hover:bg-[#161b22]'
                        }`}
                    >
                      <svg className="h-4 w-4 text-[#3fb950]" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                        <circle cx="8" cy="8" r="7" />
                        <circle cx="8" cy="8" r="3" fill="currentColor" />
                      </svg>
                      <span className="font-medium">Open</span>
                      <span className="text-xs text-gray-500">{comments.filter(c => c.status === 'open').length}</span>
                    </button>
                    <button
                      onClick={() => {
                        if (parsedQuery.status === 'closed') {
                          updateQuery(queryString.replace(/is:closed\s*/g, '').trim() || 'is:open');
                        } else {
                          const newQuery = queryString.replace(/is:(open|closed)\s*/g, '').trim();
                          updateQuery(`${newQuery} is:closed`.trim());
                        }
                      }}
                      className={`flex items-center gap-2 px-3 py-1 text-sm rounded-full transition-colors ${parsedQuery.status === 'closed'
                          ? 'text-white bg-[#21262d] border border-[#30363d]'
                          : 'text-gray-400 hover:text-gray-200 hover:bg-[#161b22]'
                        }`}
                    >
                      <CheckCircle className="h-4 w-4 text-[#8957e5]" />
                      <span className="font-medium">Closed</span>
                      <span className="text-xs text-gray-500">{comments.filter(c => c.status === 'closed').length}</span>
                    </button>
                  </div>
                </div>

                {/* Filter Controls */}
                <div className="flex items-center gap-2 border-l border-[#30363d] pl-4">
              {/* Author Filter */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'author' ? null : 'author')}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${parsedQuery.authors && parsedQuery.authors.length > 0
                      ? 'border-[#3fb950] text-[#3fb950] bg-[#0d1117]'
                      : 'border-[#30363d] text-gray-400 hover:border-[#58a6ff] hover:text-[#58a6ff]'
                    }`}
                >
                  Author
                  <ChevronDown className="h-3 w-3" />
                </button>
                {openDropdown === 'author' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg z-50 min-w-48"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {getUniqueAuthors().map((author) => (
                      <button
                        key={author}
                        onClick={() => {
                          const hasAuthor = parsedQuery.authors?.includes(author);
                          if (hasAuthor) {
                            const newAuthors = (parsedQuery.authors || []).filter(a => a !== author);
                            updateQuery(buildQueryString({ ...parsedQuery, authors: newAuthors || undefined }));
                          } else {
                            updateQuery(buildQueryString({ ...parsedQuery, authors: [...(parsedQuery.authors || []), author] }));
                          }
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-[#21262d] border-b border-[#30363d] last:border-0 transition-colors flex items-center gap-2"
                      >
                        {parsedQuery.authors?.includes(author) && <Check className="h-4 w-4 text-[#3fb950]" />}
                        {!parsedQuery.authors?.includes(author) && <span className="h-4 w-4" />}
                        {author}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Labels Filter */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'labels' ? null : 'labels')}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${parsedQuery.labels && parsedQuery.labels.length > 0
                      ? 'border-[#3fb950] text-[#3fb950] bg-[#0d1117]'
                      : 'border-[#30363d] text-gray-400 hover:border-[#58a6ff] hover:text-[#58a6ff]'
                    }`}
                >
                  Labels
                  <ChevronDown className="h-3 w-3" />
                </button>
                {openDropdown === 'labels' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg z-50 min-w-48 max-h-64 overflow-y-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {getUniqueLabels().map((label) => (
                      <button
                        key={label}
                        onClick={() => {
                          const hasLabel = parsedQuery.labels?.includes(label);
                          if (hasLabel) {
                            const newLabels = (parsedQuery.labels || []).filter(l => l !== label);
                            updateQuery(buildQueryString({ ...parsedQuery, labels: newLabels || undefined }));
                          } else {
                            updateQuery(buildQueryString({ ...parsedQuery, labels: [...(parsedQuery.labels || []), label] }));
                          }
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-[#21262d] border-b border-[#30363d] last:border-0 transition-colors flex items-center gap-2"
                      >
                        {parsedQuery.labels?.includes(label) && <Check className="h-4 w-4 text-[#3fb950]" />}
                        {!parsedQuery.labels?.includes(label) && <span className="h-4 w-4" />}
                        {label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Projects Filter */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'projects' ? null : 'projects')}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${parsedQuery.projects && parsedQuery.projects.length > 0
                      ? 'border-[#3fb950] text-[#3fb950] bg-[#0d1117]'
                      : 'border-[#30363d] text-gray-400 hover:border-[#58a6ff] hover:text-[#58a6ff]'
                    }`}
                >
                  Projects
                  <ChevronDown className="h-3 w-3" />
                </button>
                {openDropdown === 'projects' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg z-50 min-w-48"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {getUniqueProjects().map((project) => (
                      <button
                        key={project}
                        onClick={() => {
                          const hasProject = parsedQuery.projects?.includes(project);
                          if (hasProject) {
                            const newProjects = (parsedQuery.projects || []).filter(p => p !== project);
                            updateQuery(buildQueryString({ ...parsedQuery, projects: newProjects || undefined }));
                          } else {
                            updateQuery(buildQueryString({ ...parsedQuery, projects: [...(parsedQuery.projects || []), project] }));
                          }
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-[#21262d] border-b border-[#30363d] last:border-0 transition-colors flex items-center gap-2"
                      >
                        {parsedQuery.projects?.includes(project) && <Check className="h-4 w-4 text-[#3fb950]" />}
                        {!parsedQuery.projects?.includes(project) && <span className="h-4 w-4" />}
                        {project}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Assignees Filter */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'assignees' ? null : 'assignees')}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${parsedQuery.assignees && parsedQuery.assignees.length > 0
                      ? 'border-[#3fb950] text-[#3fb950] bg-[#0d1117]'
                      : 'border-[#30363d] text-gray-400 hover:border-[#58a6ff] hover:text-[#58a6ff]'
                    }`}
                >
                  Assignees
                  <ChevronDown className="h-3 w-3" />
                </button>
                {openDropdown === 'assignees' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg z-50 min-w-48"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {comments
                      .map(c => c.assignee?.name)
                      .filter(Boolean)
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .sort()
                      .map((assigneeName) => (
                        <button
                          key={assigneeName}
                          onClick={() => {
                            const hasAssignee = parsedQuery.assignees?.includes(assigneeName as string);
                            if (hasAssignee) {
                              const newAssignees = (parsedQuery.assignees || []).filter(a => a !== assigneeName);
                              updateQuery(buildQueryString({ ...parsedQuery, assignees: newAssignees || undefined }));
                            } else {
                              updateQuery(buildQueryString({ ...parsedQuery, assignees: [...(parsedQuery.assignees || []), assigneeName as string] }));
                            }
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-[#21262d] border-b border-[#30363d] last:border-0 transition-colors flex items-center gap-2"
                        >
                          {parsedQuery.assignees?.includes(assigneeName as string) && <Check className="h-4 w-4 text-[#3fb950]" />}
                          {!parsedQuery.assignees?.includes(assigneeName as string) && <span className="h-4 w-4" />}
                          {assigneeName}
                        </button>
                      ))}
                  </motion.div>
                )}
              </div>

              {/* Sort Filter - Advanced */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'sort' ? null : 'sort')}
                  className="px-3 py-1.5 text-xs rounded-md border border-[#30363d] text-gray-400 hover:border-[#58a6ff] hover:text-[#58a6ff] transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  {sortBy === 'created' ? 'Newest' : sortBy === 'updated' ? 'Last updated' : sortBy === 'comments' ? 'Comments' : sortBy === 'reactions' ? 'Reactions' : 'Best match'}
                  <ChevronDown className="h-3 w-3" />
                </button>
                {openDropdown === 'sort' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md shadow-lg z-50 min-w-56"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Sort By Section */}
                    <div className="px-3 py-2 border-b border-[#30363d]">
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Sort by</div>
                      {[
                        { key: 'created', label: 'Created on' },
                        { key: 'updated', label: 'Last updated' },
                        { key: 'comments', label: 'Total comments' },
                        { key: 'best', label: 'Best match' },
                        { key: 'reactions', label: 'Reactions' },
                      ].map((option) => (
                        <button
                          key={option.key}
                          onClick={() => {
                            setSortBy(option.key as typeof sortBy);
                            if (option.key !== 'reactions') {
                              setReactionFilter(null);
                            }
                          }}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                            sortBy === option.key
                              ? 'bg-[#21262d] text-white'
                              : 'text-gray-300 hover:bg-[#21262d]'
                          }`}
                        >
                          {sortBy === option.key && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                          {sortBy !== option.key && <span className="h-3.5 w-3.5" />}
                          {option.label}
                        </button>
                      ))}
                    </div>

                    {/* Reaction Filter - Only show when Reactions is selected */}
                    {sortBy === 'reactions' && (
                      <div className="px-3 py-2 border-b border-[#30363d]">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Filter by reaction</div>
                        <button
                          onClick={() => setReactionFilter(null)}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                            reactionFilter === null
                              ? 'bg-[#21262d] text-white'
                              : 'text-gray-300 hover:bg-[#21262d]'
                          }`}
                        >
                          {reactionFilter === null && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                          {reactionFilter !== null && <span className="h-3.5 w-3.5" />}
                          All reactions
                        </button>
                        {['👍', '❤️', '😂', '😮', '😢', '🎉'].map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => setReactionFilter(emoji)}
                            className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                              reactionFilter === emoji
                                ? 'bg-[#21262d] text-white'
                                : 'text-gray-300 hover:bg-[#21262d]'
                            }`}
                          >
                            {reactionFilter === emoji && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                            {reactionFilter !== emoji && <span className="h-3.5 w-3.5" />}
                            <span className="text-base">{emoji}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Order Section */}
                    <div className="px-3 py-2">
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Order</div>
                      {[
                        { key: 'desc', label: 'Newest' },
                        { key: 'asc', label: 'Oldest' },
                      ].map((option) => (
                        <button
                          key={option.key}
                          onClick={() => {
                            setSortOrder(option.key as typeof sortOrder);
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors flex items-center gap-2 mb-1 ${
                            sortOrder === option.key
                              ? 'bg-[#21262d] text-white'
                              : 'text-gray-300 hover:bg-[#21262d]'
                          }`}
                        >
                          {sortOrder === option.key && <Check className="h-3.5 w-3.5 text-[#3fb950]" />}
                          {sortOrder !== option.key && <span className="h-3.5 w-3.5" />}
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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
                  formatDate={formatDate}
                  isLast={index === displayedComments.length - 1}
                  onClick={setSelectedIssue}
                  isSelected={selectedIssues.has(comment.id)}
                  onSelectChange={(selected) => {
                    if (selected) {
                      const newSelection = new Set(selectedIssues);
                      newSelection.add(comment.id);
                      setSelectedIssues(newSelection);
                    } else {
                      const newSelection = new Set(selectedIssues);
                      newSelection.delete(comment.id);
                      setSelectedIssues(newSelection);
                    }
                  }}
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

      {/* Issue Detail Modal */}
      <AnimatePresence>
        {selectedIssue && (
          <IssueDetailModal
            issue={selectedIssue}
            isOpen={!!selectedIssue}
            onClose={() => setSelectedIssue(null)}
            onAddComment={handleModalComment}
            onUpdateStatus={(status) => handleUpdateStatus(selectedIssue.id, status as CommentStatus)}
            onUpdateIssue={(title, content, label, project, assigneeId) => handleUpdateIssue(selectedIssue.id, title, content, label, project, assigneeId)}
            onDeleteIssue={() => handleDeleteIssue(selectedIssue.id)}
            onDeleteComment={handleDeleteComment}
            onTogglePin={() => handleTogglePin(selectedIssue.id)}
            onReact={handleAddReaction}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

interface CommentCardProps {
  comment: Comment;
  formatDate: (date: string) => string;
  isLast?: boolean;
  onClick: (comment: Comment) => void;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
}

function CommentCard({
  comment,
  formatDate,
  isLast = false,
  onClick,
  isSelected = false,
  onSelectChange,
}: CommentCardProps) {
  const primaryLabel = comment.labels?.[0] || 'feedback';
  const labelConfig = LABEL_CONFIG[primaryLabel as CommentLabel] || LABEL_CONFIG.feedback;
  const isOpen = comment.status === 'open';

  // GitHub-style issue list item
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`group ${!isLast ? 'border-b border-[#30363d]' : ''} ${isSelected ? 'bg-[#161b22]' : ''}`}
    >
      <div className="flex gap-2 px-3 py-3 hover:bg-[#161b22] transition-colors">
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelectChange?.(e.target.checked)}
          className="flex-shrink-0 mt-1 w-4 h-4 rounded cursor-pointer"
          onClick={(e) => e.stopPropagation()}
        />

        {/* Status Icon */}
        <div className="flex-shrink-0 pt-0.5">
          {isOpen ? (
            <svg className="h-4 w-4 text-[#3fb950]" viewBox="0 0 16 16" fill="currentColor">
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="8" cy="8" r="3" fill="currentColor" />
            </svg>
          ) : (
            <CheckCircle className="h-4 w-4 text-[#8957e5]" />
          )}
        </div>

        {/* Issue Content */}
        <div className="flex-1 min-w-0">
          {/* Title and Labels */}
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <button
              onClick={() => onClick(comment)}
              className="text-xs font-semibold text-white hover:text-[#58a6ff] text-left flex items-center gap-2"
            >
              {comment.isPinned && <Pin className="h-3 w-3 text-gray-400 rotate-45" />}
              {comment.title || (() => {
                const lines = comment.content.split('\n');
                const titleLine = lines[0] || 'Untitled Issue';
                return titleLine.replace(/^Title:\s*/i, '').slice(0, 100);
              })()}
            </button>

            {/* Labels - Show all */}
            {comment.labels && comment.labels.map((label) => {
              const config = LABEL_CONFIG[label as CommentLabel] || LABEL_CONFIG.feedback;
              return (
                <span key={label} className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] ${config.bgColor} ${config.color} border border-transparent`}>
                  {LABEL_ICONS[label as CommentLabel]}
                  <span className="capitalize">{label}</span>
                </span>
              );
            })}
          </div>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap justify-between">
            <div className="flex items-center gap-1">
              <span>#{comment.id}</span>
              <span>opened {formatDate(comment.createdAt)} by</span>
              <div className="flex items-center gap-1">
                {comment.user?.avatarUrl ? (
                  <img src={comment.user.avatarUrl} alt={comment.authorName} className="h-3.5 w-3.5 rounded-full" />
                ) : null}
                <span className="font-medium text-gray-400">{comment.authorName}</span>
              </div>
            </div>

            {/* Comment Count - on the right, vertically centered */}
            <div className="flex items-center gap-1 text-gray-500 hover:text-[#58a6ff] flex-shrink-0 self-center">
              {comment.replies && comment.replies.length > 0 && (
                <>
                  <MessageSquare className="h-3 w-3" />
                  <span>{comment.replies.length}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default FeedbackSection;