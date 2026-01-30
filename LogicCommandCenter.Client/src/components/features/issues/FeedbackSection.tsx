import { useState, useEffect, useRef, createContext, useContext, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { IssueDetailModal } from './IssueDetailModal';
import { useGuestbookHub } from '../../../api/guestbookHub';
import { apiConfig } from '../../../api/config';
import { useAuth } from '../../../context/AuthContext';
import type {
  Comment, CreateCommentRequest, AddReactionRequest,
  CommentLabel, CommentStatus, UpdateStatusRequest
} from '../../../types/guestbook';
import { LabelSelector } from './selectors/LabelSelector';
import { ProjectSelector } from './selectors/ProjectSelector';
import { AssigneeSelector } from './selectors/AssigneeSelector';
import { MarkdownEditor } from './MarkdownEditor';
import { parseQuery, buildQueryString, type ParsedQuery } from '../../../utils/queryParser';

// Primer React imports
import {
  ThemeProvider,
  BaseStyles,
  Text,
  Button,
  IconButton,
  TextInput,
  Avatar,
  ActionMenu,
  ActionList,
  Checkbox,
  Heading,
  FormControl,
} from '@primer/react';
import {
  CommentIcon,
  SmileyIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  SearchIcon,
  XIcon,
  MarkGithubIcon,
  SignInIcon,
  SignOutIcon,
  PinIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  GearIcon,
  TriangleDownIcon,
} from '@primer/octicons-react';
import '@primer/css/dist/markdown.css';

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

  // Sync URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get('q');
    if (urlQuery && urlQuery !== queryString) {
      setQueryString(urlQuery);
      setParsedQuery(parseQuery(urlQuery));
    }
  }, []);

  // Handle URL state for selected issue
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const issueId = params.get('issue');
      if (issueId) {
        const issue = comments.find(c => c.id === parseInt(issueId));
        if (issue) setSelectedIssueState(issue);
      } else {
        setSelectedIssueState(null);
      }
    };

    window.addEventListener('popstate', handlePopState);

    // Initial check
    const params = new URLSearchParams(window.location.search);
    const issueId = params.get('issue');
    if (issueId && comments.length > 0) {
      const issue = comments.find(c => c.id === parseInt(issueId));
      if (issue) setSelectedIssueState(issue);
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, [comments]);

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

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sectionRef.current && !sectionRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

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

      // toast.success(effectiveParentId ? 'Reply posted! ≡ƒÄë' : 'Issue created! ≡ƒÄë');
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

      // toast.success('Reaction added! ≡ƒæì');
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

  // GitHub label colors
  const getLabelColor = (label: string): string => {
    const colors: Record<string, string> = {
      bug: '#d73a4a',
      suggestion: '#a371f7',
      feedback: '#0969da',
      question: '#d4a72c',
      feature: '#238636',
    };
    return colors[label.toLowerCase()] || '#6e7681';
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
    <ThemeProvider colorMode="dark">
      <BaseStyles>
        <div
          ref={sectionRef}
          id="feedback-section"
          className="w-full"
        >
          {/* Create Issue Modal */}
          <AnimatePresence>
            {showForm && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-4xl"
                >
                  <div className="w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[#30363d] bg-[#0d1117] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-[#30363d] px-6 py-4">
                      <Heading as="h3" className="text-lg font-semibold text-white">
                        {replyingTo ? 'Reply to Issue' : 'Create New Issue'}
                      </Heading>
                      <IconButton
                        icon={XIcon}
                        aria-label="Close"
                        variant="invisible"
                        onClick={() => setShowForm(false)}
                      />
                    </div>

                    <div className="p-6">
                      <form onSubmit={(e) => handleSubmitComment(e)}>
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6">
                          {/* Main Content Area */}
                          <div className="space-y-4">
                            {/* Author Info */}
                            {!user ? (
                              <div className="flex items-center justify-between rounded-lg border border-[#30363d] bg-[#0d1117] p-3">
                                <Text className="text-sm text-gray-400">Please login to post</Text>
                                <div className="flex gap-2">
                                  <Button variant="default" onClick={() => login('github')}>
                                    <MarkGithubIcon size={14} />
                                    GitHub
                                  </Button>
                                  <Button variant="default" onClick={() => login('google')}>
                                    <SignInIcon size={14} />
                                    Google
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <Avatar
                                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                                    alt={user.name}
                                    size={20}
                                  />
                                  <Text className="text-sm font-medium text-white">{user.name}</Text>
                                </div>
                                <Button variant="invisible" onClick={logout} className="text-gray-400 hover:text-[#f85149]">
                                  <SignOutIcon size={14} />
                                  Logout
                                </Button>
                              </div>
                            )}

                            {/* Title Field */}
                            <FormControl>
                              <TextInput
                                placeholder="Title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full text-lg font-semibold"
                                required
                              />
                            </FormControl>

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
                            <AssigneeSelector
                              selectedAssignee={selectedAssignee}
                              onChange={setSelectedAssignee}
                            />
                            <LabelSelector
                              selectedLabels={selectedLabels}
                              onChange={setSelectedLabels}
                            />
                            <ProjectSelector
                              selectedProjects={selectedProjects}
                              onChange={setSelectedProjects}
                            />
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <Text className="text-xs font-semibold text-gray-400">Milestone</Text>
                                <IconButton icon={GearIcon} aria-label="Settings" variant="invisible" size="small" />
                              </div>
                              <Text className="text-xs text-gray-500">No milestone</Text>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-between gap-2 mt-6 pt-6 border-t border-[#30363d]">
                          <Text className="text-xs text-gray-500">{content.length}/2000 characters</Text>
                          <div className="flex gap-2">
                            <Button
                              variant="default"
                              onClick={() => {
                                setShowForm(false);
                                setTitle('');
                              }}
                            >
                              Cancel
                            </Button>
                            <Button variant="primary" type="submit" disabled={isSubmitting}>
                              {isSubmitting ? 'Creating...' : 'Create issue'}
                            </Button>
                          </div>
                        </div>
                      </form>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Comments/Issues List - GitHub Style */}
          <div className="rounded-md border border-[#30363d] overflow-hidden">
            {/* GitHub-Style Search Bar */}
            <div className="bg-[#0d1117] px-4 py-4 flex items-center gap-4">
              {/* Search Input */}
              <div className="flex-1 relative">
                <TextInput
                  ref={searchInputRef}
                  leadingVisual={SearchIcon}
                  trailingAction={
                    queryString && queryString !== 'is:open' ? (
                      <TextInput.Action
                        onClick={() => {
                          handleSearchInput('is:open');
                          if (searchInputRef.current) searchInputRef.current.value = 'is:open';
                        }}
                        icon={XIcon}
                        aria-label="Clear"
                      />
                    ) : undefined
                  }
                  value={queryString}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onFocus={() => showSearchSuggestions && setShowSearchSuggestions(true)}
                  onKeyDown={(e) => {
                    if (!showSearchSuggestions || searchSuggestions.length === 0) return;
                    switch (e.key) {
                      case 'ArrowDown':
                        e.preventDefault();
                        setSelectedSuggestionIndex((prev) =>
                          prev < searchSuggestions.length - 1 ? prev + 1 : prev
                        );
                        break;
                      case 'ArrowUp':
                        e.preventDefault();
                        setSelectedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : -1));
                        break;
                      case 'Enter':
                        e.preventDefault();
                        if (selectedSuggestionIndex >= 0) {
                          const suggestion = searchSuggestions[selectedSuggestionIndex];
                          const baseQuery = queryString.split(/\s+/).slice(0, -1).join(' ');
                          const newQuery = baseQuery ? `${baseQuery} ${suggestion} ` : `${suggestion} `;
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
                  className="w-full"
                />

                {/* Search Suggestions Dropdown */}
                {showSearchSuggestions && searchSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-1 left-0 right-0 z-50 bg-[#161b22] border border-[#30363d] rounded-lg shadow-lg"
                  >
                    <ActionList>
                      {searchSuggestions.map((suggestion, idx) => {
                        const lastWord = queryString.split(/\s+/).pop()?.toLowerCase() || '';
                        if (lastWord.toLowerCase() === suggestion.toLowerCase()) return null;
                        return (
                          <ActionList.Item
                            key={idx}
                            onSelect={() => {
                              const words = queryString.split(/\s+/);
                              const baseQuery = words.slice(0, -1).join(' ');
                              const newQuery = baseQuery ? `${baseQuery} ${suggestion} ` : `${suggestion} `;
                              handleSearchInput(newQuery);
                              if (searchInputRef.current) {
                                searchInputRef.current.value = newQuery;
                                searchInputRef.current.focus();
                              }
                              setSelectedSuggestionIndex(-1);
                            }}
                            active={selectedSuggestionIndex === idx}
                          >
                            {suggestion}
                          </ActionList.Item>
                        );
                      })}
                    </ActionList>
                  </motion.div>
                )}
              </div>

              {/* Right: New Issue Button */}
              <Button
                variant="primary"
                onClick={() => {
                  setReplyingTo(null);
                  setTitle('');
                  setContent('');
                  setShowForm(true);
                }}
              >
                New issue
              </Button>
            </div>

            {/* Filter Toolbar - GitHub Grey Header */}
            <div className="border-b border-[#30363d] bg-[#161b22] flex items-center px-4 py-2">
              {/* Selection Checkbox */}
              <div className="flex items-center mr-4">
                {filteredComments.length > 0 && (
                  <Checkbox
                    checked={selectedIssues.size > 0 && selectedIssues.size === displayedComments.length}
                    indeterminate={selectedIssues.size > 0 && selectedIssues.size < displayedComments.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all"
                  />
                )}
              </div>

              {/* Dynamic Content: Filters or Bulk Actions */}
              <div className="flex-1 min-w-0">
                <AnimatePresence mode="wait">
                  {selectedIssues.size > 0 ? (
                    // Bulk Actions Bar
                    <motion.div
                      key="bulk-actions"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <div className="flex items-center justify-between">
                        <Text className="text-sm font-medium text-[#adbac7]">
                          {selectedIssues.size} selected
                        </Text>
                        <div className="flex items-center gap-2">
                          <ActionMenu>
                            <ActionMenu.Button size="small">
                              Mark as
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay>
                              <ActionList>
                                <ActionList.Item onSelect={() => handleBulkStatusUpdate('open')}>
                                  <IssueOpenedIcon size={16} className="text-[#3fb950]" />
                                  <span className="ml-2">Open</span>
                                </ActionList.Item>
                                <ActionList.Item onSelect={() => handleBulkStatusUpdate('closed')}>
                                  <IssueClosedIcon size={16} className="text-[#8957e5]" />
                                  <span className="ml-2">Closed</span>
                                </ActionList.Item>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    // Normal Filter Row
                    <motion.div
                      key="filters"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <div className="flex items-center justify-between">
                        {/* Left: Status Tabs */}
                        <div className="flex items-center">
                          <button
                            onClick={() => {
                              const newQuery = queryString.replace(/is:(open|closed)\s*/g, '').trim();
                              updateQuery(`${newQuery} is:open`.trim());
                            }}
                            className={`flex items-center gap-1.5 px-2 py-1 text-sm rounded-md transition-colors ${
                              parsedQuery.status === 'open'
                                ? 'text-white font-semibold'
                                : 'text-[#7d8590] hover:text-[#adbac7]'
                            }`}
                          >
                            <IssueOpenedIcon size={16} className="text-[#3fb950]" />
                            <span>{comments.filter((c) => c.status === 'open').length} Open</span>
                          </button>
                          <button
                            onClick={() => {
                              const newQuery = queryString.replace(/is:(open|closed)\s*/g, '').trim();
                              updateQuery(`${newQuery} is:closed`.trim());
                            }}
                            className={`flex items-center gap-1.5 px-2 py-1 text-sm rounded-md transition-colors ${
                              parsedQuery.status === 'closed'
                                ? 'text-white font-semibold'
                                : 'text-[#7d8590] hover:text-[#adbac7]'
                            }`}
                          >
                            <IssueClosedIcon size={16} className="text-[#8957e5]" />
                            <span>{comments.filter((c) => c.status === 'closed').length} Closed</span>
                          </button>
                        </div>

                        {/* Right: Filter Dropdowns */}
                        <div className="flex items-center gap-1">
                          {/* Author Filter */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Author
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList selectionVariant="multiple">
                                <ActionList.Group title="Filter by author">
                                  {getUniqueAuthors().length === 0 ? (
                                    <ActionList.Item disabled>No authors found</ActionList.Item>
                                  ) : (
                                    getUniqueAuthors().map((author) => (
                                      <ActionList.Item
                                        key={author}
                                        selected={parsedQuery.authors?.includes(author)}
                                        onSelect={() => {
                                          const hasAuthor = parsedQuery.authors?.includes(author);
                                          if (hasAuthor) {
                                            const newAuthors = (parsedQuery.authors || []).filter((a) => a !== author);
                                            updateQuery(buildQueryString({ ...parsedQuery, authors: newAuthors || undefined }));
                                          } else {
                                            updateQuery(buildQueryString({ ...parsedQuery, authors: [...(parsedQuery.authors || []), author] }));
                                          }
                                        }}
                                      >
                                        {author}
                                      </ActionList.Item>
                                    ))
                                  )}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Labels Filter */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Label
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList selectionVariant="multiple">
                                <ActionList.Group title="Filter by label">
                                  {getUniqueLabels().length === 0 ? (
                                    <ActionList.Item disabled>No labels found</ActionList.Item>
                                  ) : (
                                    getUniqueLabels().map((label) => (
                                      <ActionList.Item
                                        key={label}
                                        selected={parsedQuery.labels?.includes(label)}
                                        onSelect={() => {
                                          const hasLabel = parsedQuery.labels?.includes(label);
                                          if (hasLabel) {
                                            const newLabels = (parsedQuery.labels || []).filter((l) => l !== label);
                                            updateQuery(buildQueryString({ ...parsedQuery, labels: newLabels || undefined }));
                                          } else {
                                            updateQuery(buildQueryString({ ...parsedQuery, labels: [...(parsedQuery.labels || []), label] }));
                                          }
                                        }}
                                      >
                                        <span
                                          className="inline-block w-3 h-3 rounded-full mr-2"
                                          style={{ backgroundColor: getLabelColor(label) }}
                                        />
                                        {label}
                                      </ActionList.Item>
                                    ))
                                  )}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Projects Filter */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Projects
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList selectionVariant="multiple">
                                <ActionList.Group title="Filter by project">
                                  {getUniqueProjects().length === 0 ? (
                                    <ActionList.Item disabled>No projects found</ActionList.Item>
                                  ) : (
                                    getUniqueProjects().map((project) => (
                                      <ActionList.Item
                                        key={project}
                                        selected={parsedQuery.projects?.includes(project)}
                                        onSelect={() => {
                                          const hasProject = parsedQuery.projects?.includes(project);
                                          if (hasProject) {
                                            const newProjects = (parsedQuery.projects || []).filter((p) => p !== project);
                                            updateQuery(buildQueryString({ ...parsedQuery, projects: newProjects || undefined }));
                                          } else {
                                            updateQuery(buildQueryString({ ...parsedQuery, projects: [...(parsedQuery.projects || []), project] }));
                                          }
                                        }}
                                      >
                                        {project}
                                      </ActionList.Item>
                                    ))
                                  )}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Milestones Filter (placeholder) */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Milestones
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList>
                                <ActionList.Item disabled>No milestones</ActionList.Item>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Assignees Filter */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Assignee
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList selectionVariant="multiple">
                                <ActionList.Group title="Filter by assignee">
                                  {comments
                                    .map((c) => c.assignee?.name)
                                    .filter(Boolean)
                                    .filter((v, i, a) => a.indexOf(v) === i)
                                    .sort()
                                    .length === 0 ? (
                                    <ActionList.Item disabled>No assignees found</ActionList.Item>
                                  ) : (
                                    comments
                                      .map((c) => c.assignee?.name)
                                      .filter(Boolean)
                                      .filter((v, i, a) => a.indexOf(v) === i)
                                      .sort()
                                      .map((assigneeName) => (
                                        <ActionList.Item
                                          key={assigneeName}
                                          selected={parsedQuery.assignees?.includes(assigneeName as string)}
                                          onSelect={() => {
                                            const hasAssignee = parsedQuery.assignees?.includes(assigneeName as string);
                                            if (hasAssignee) {
                                              const newAssignees = (parsedQuery.assignees || []).filter((a) => a !== assigneeName);
                                              updateQuery(buildQueryString({ ...parsedQuery, assignees: newAssignees || undefined }));
                                            } else {
                                              updateQuery(buildQueryString({ ...parsedQuery, assignees: [...(parsedQuery.assignees || []), assigneeName as string] }));
                                            }
                                          }}
                                        >
                                          {assigneeName}
                                        </ActionList.Item>
                                      ))
                                  )}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Sort Filter */}
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[#7d8590] hover:text-[#adbac7] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Sort
                              <ChevronDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList>
                                <ActionList.Group title="Sort by">
                                  {[
                                    { key: 'created', label: 'Newest' },
                                    { key: 'updated', label: 'Recently updated' },
                                    { key: 'comments', label: 'Most commented' },
                                    { key: 'reactions', label: 'Most reactions' },
                                    { key: 'best', label: 'Best match' },
                                  ].map((option) => (
                                    <ActionList.Item
                                      key={option.key}
                                      selected={sortBy === option.key}
                                      onSelect={() => {
                                        setSortBy(option.key as typeof sortBy);
                                        setReactionFilter(null);
                                      }}
                                    >
                                      {option.label}
                                    </ActionList.Item>
                                  ))}
                                </ActionList.Group>
                                <ActionList.Divider />
                                <ActionList.Group title="Order">
                                  {[
                                    { key: 'desc', label: 'Newest first' },
                                    { key: 'asc', label: 'Oldest first' },
                                  ].map((option) => (
                                    <ActionList.Item
                                      key={option.key}
                                      selected={sortOrder === option.key}
                                      onSelect={() => setSortOrder(option.key as typeof sortOrder)}
                                    >
                                      {option.label}
                                    </ActionList.Item>
                                  ))}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {filteredComments.length === 0 ? (
              /* No Results View - GitHub Style */
              <div className="py-16 px-8 text-center bg-[#0d1117]">
                <SearchIcon size={48} className="text-[#484f58] mx-auto mb-4" />
                <Heading as="h3" className="text-xl font-semibold text-[#adbac7] mb-2">
                  No results matched your search.
                </Heading>
                <Text className="text-sm text-[#7d8590] block mb-4">
                  You could search all of GitHub or try an{' '}
                  <button
                    onClick={() => {
                      handleSearchInput('is:open');
                      if (searchInputRef.current) searchInputRef.current.value = 'is:open';
                    }}
                    className="text-[#58a6ff] hover:underline bg-transparent border-none cursor-pointer"
                  >
                    advanced search
                  </button>
                  .
                </Text>
                <Button
                  variant="default"
                  onClick={() => {
                    handleSearchInput('is:open');
                    if (searchInputRef.current) searchInputRef.current.value = 'is:open';
                  }}
                >
                  Clear current search query
                </Button>
              </div>
            ) : (
              <div className="bg-[#0d1117]">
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
                <Button
                  variant="default"
                  className="w-full flex items-center justify-center gap-1"
                  onClick={() => setShowAllComments(!showAllComments)}
                >
                  {showAllComments ? (
                    <>
                      <ChevronUpIcon size={16} />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDownIcon size={16} />
                      Load {filteredComments.length - displayedComments.length} More
                    </>
                  )}
                </Button>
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
      </BaseStyles>
    </ThemeProvider>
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
  const isOpen = comment.status === 'open';

  // Strip markdown from title for display
  const stripMarkdown = (text: string): string => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1')  // Bold **text**
      .replace(/\*(.*?)\*/g, '$1')      // Italic *text*
      .replace(/`(.*?)`/g, '$1')        // Code `text`
      .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Links [text](url)
      .replace(/#{1,6}\s/g, '')         // Headers
      .trim();
  };

  const getDisplayTitle = (): string => {
    if (comment.title) {
      return stripMarkdown(comment.title);
    }
    const lines = comment.content.split('\n');
    const titleLine = lines[0] || 'Untitled Issue';
    return stripMarkdown(titleLine.replace(/^Title:\s*/i, '')).slice(0, 100);
  };

  // GitHub label colors mapping
  const getLabelStyle = (label: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      bug: { bg: '#d73a4a', text: '#ffffff', border: '#d73a4a' },
      suggestion: { bg: '#a371f7', text: '#ffffff', border: '#a371f7' },
      feedback: { bg: '#0969da', text: '#ffffff', border: '#0969da' },
      question: { bg: '#d4a72c', text: '#ffffff', border: '#d4a72c' },
      feature: { bg: '#238636', text: '#ffffff', border: '#238636' },
    };
    return colors[label.toLowerCase()] || { bg: '#6e7681', text: '#ffffff', border: '#6e7681' };
  };

  // GitHub-style issue list item
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <div
        className={`${!isLast ? 'border-b border-[#30363d]' : ''} ${isSelected ? 'bg-[#161b22]' : 'bg-transparent'} hover:bg-[#161b22] transition-colors duration-150`}
      >
        <div className="flex gap-3 px-4 py-2 items-start">
          {/* Checkbox */}
          <div className="flex-shrink-0 pt-1">
            <Checkbox
              checked={isSelected}
              onChange={(e) => onSelectChange?.(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Status Icon */}
          <div className="flex-shrink-0 pt-1">
            {isOpen ? (
              <IssueOpenedIcon size={16} className="text-[#3fb950]" />
            ) : (
              <IssueClosedIcon size={16} className="text-[#8957e5]" />
            )}
          </div>

          {/* Issue Content */}
          <div className="flex-1 min-w-0">
            {/* Title and Labels */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => onClick(comment)}
                className="text-sm font-semibold text-white text-left flex items-center gap-1 bg-transparent border-none cursor-pointer hover:text-[#58a6ff]"
              >
                {comment.isPinned && <PinIcon size={12} className="text-gray-400" />}
                {getDisplayTitle()}
              </button>

              {/* GitHub-style Labels */}
              {comment.labels && comment.labels.map((label) => {
                const style = getLabelStyle(label);
                return (
                  <span
                    key={label}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: style.bg,
                      color: style.text,
                      border: `1px solid ${style.border}`,
                    }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>

            {/* Metadata */}
            <div className="flex items-center justify-between flex-wrap mt-1">
              <div className="flex items-center gap-1.5 text-xs text-[#7d8590]">
                <span>#{comment.id}</span>
                <span>opened {formatDate(comment.createdAt)} by</span>
                <span className="flex items-center gap-1">
                  {comment.user?.avatarUrl && (
                    <Avatar src={comment.user.avatarUrl} alt={comment.authorName} size={16} />
                  )}
                  <span className="font-medium">{comment.authorName}</span>
                </span>
              </div>

              {/* Comment Count & Reactions */}
              <div className="flex items-center gap-3 flex-shrink-0 text-xs text-[#7d8590]">
                {/* Reactions */}
                {comment.reactions && comment.reactions.length > 0 && (
                  <span className="flex items-center gap-1">
                    <SmileyIcon size={14} />
                    {comment.reactions.length}
                  </span>
                )}

                {/* Comments */}
                {comment.replies && comment.replies.length > 0 && (
                  <span className="flex items-center gap-1">
                    <CommentIcon size={14} />
                    {comment.replies.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default FeedbackSection;
