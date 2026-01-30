// Primer React imports

import {
  Heading,
  Text,
  Button,
  Avatar,
  IconButton,
  BaseStyles,
  ThemeProvider,
  TextInput,
  ActionMenu,
  ActionList,
  FormControl,
  Checkbox,
} from '@primer/react';
import {
  SearchIcon,
  XIcon,
  MarkGithubIcon,
  CommentIcon,
  SmileyIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  SignOutIcon,
  TriangleDownIcon,
  PinIcon,
} from '@primer/octicons-react';
import '@primer/css/dist/markdown.css';

import { useState, useRef, useEffect, useCallback, createContext, useContext } from 'react';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { apiConfig } from '../../../api';
import { useAuth } from '../../../context/AuthContext';


import { IssueDetailModal } from './IssueDetailModal';
import type { Comment, CreateCommentRequest, AddReactionRequest, UpdateStatusRequest, CommentStatus, CommentLabel } from '../../../types/guestbook';
import { useGuestbookHub } from '../../../api/guestbookHub';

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

// Helper to parse search query
interface ParsedQuery {
  status?: 'open' | 'closed';
  authors: string[];
  labels: string[];
  projects: string[];
  assignees: string[];
  searchText: string;
}

const parseQuery = (query: string): ParsedQuery => {
  const result: ParsedQuery = {
    authors: [],
    labels: [],
    projects: [],
    assignees: [],
    searchText: ''
  };

  const parts = query.split(/\s+/);
  const searchParts: string[] = [];

  parts.forEach(part => {
    if (part.startsWith('is:')) {
      const status = part.substring(3);
      if (status === 'open' || status === 'closed') {
        result.status = status;
      }
    } else if (part.startsWith('author:')) {
      result.authors.push(part.substring(7));
    } else if (part.startsWith('label:')) {
      result.labels.push(part.substring(6));
    } else if (part.startsWith('project:')) {
      result.projects.push(part.substring(8));
    } else if (part.startsWith('assignee:')) {
      result.assignees.push(part.substring(9));
    } else {
      searchParts.push(part);
    }
  });

  result.searchText = searchParts.join(' ');
  return result;
};

const buildQueryString = (query: ParsedQuery): string => {
  const parts: string[] = [];
  if (query.status) parts.push(`is:${query.status}`);
  query.authors.forEach(a => parts.push(`author:${a}`));
  query.labels.forEach(l => parts.push(`label:${l}`));
  query.projects.forEach(p => parts.push(`project:${p}`));
  query.assignees.forEach(a => parts.push(`assignee:${a}`));
  if (query.searchText) parts.push(query.searchText);
  return parts.join(' ');
};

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
  const [selectedLabels, setSelectedLabels] = useState<CommentLabel[]>(['feedback']);

  // Search/Filter state  
  const [queryString, setQueryString] = useState(getInitialQuery());
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>(parseQuery(getInitialQuery()));
  const [selectedIssues, setSelectedIssues] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'comments' | 'reactions' | 'best'>('created');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Filter dropdown states
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  // Dropdown filter states
  const [authorFilter, setAuthorFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  // Infinite scroll state
  const [visibleCount, setVisibleCount] = useState(20);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const sectionRef = useRef<HTMLDivElement>(null);

  const { comments, setComments } = useGuestbookHub({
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

  // Scroll-to-anchor functionality
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#feedback-section' || hash === '#feedback') {
        setTimeout(() => {
          const element = document.getElementById('feedback-section');
          if (element) {
            const offset = 80;
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - offset;

            window.scrollTo({
              top: offsetPosition,
              behavior: 'smooth'
            });
          }
        }, 100);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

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
    if (selectedIssues.size === filteredComments.length) {
      setSelectedIssues(new Set());
    } else {
      setSelectedIssues(new Set(filteredComments.map(c => c.id)));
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

  const handleBulkLabelUpdate = async (action: 'add' | 'remove', label: CommentLabel) => {
    const issueIds = Array.from(selectedIssues);
    try {
      for (const issueId of issueIds) {
        const issue = comments.find(c => c.id === issueId);
        if (!issue) continue;
        
        let newLabels = [...(issue.labels || [])];
        if (action === 'add' && !newLabels.includes(label)) {
          newLabels.push(label);
        } else if (action === 'remove') {
          newLabels = newLabels.filter(l => l !== label);
        }
        
        const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issueId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ labels: newLabels })
        });

        if (!response.ok) throw new Error('Failed to update labels');
      }

      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }

      toast.success(`Labels ${action === 'add' ? 'added to' : 'removed from'} ${issueIds.length} issues`);
      setSelectedIssues(new Set());
    } catch (error: any) {
      console.error('Failed to update labels:', error);
      toast.error('Failed to update labels');
    }
  };

  const handleBulkAssigneeUpdate = async (assigneeId: string, assigneeName: string) => {
    const issueIds = Array.from(selectedIssues);
    try {
      for (const issueId of issueIds) {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issueId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ assigneeId, assigneeName })
        });

        if (!response.ok) throw new Error('Failed to update assignee');
      }

      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }

      toast.success(`Assignee updated for ${issueIds.length} issues`);
      setSelectedIssues(new Set());
    } catch (error: any) {
      console.error('Failed to update assignee:', error);
      toast.error('Failed to update assignee');
    }
  };

  const handleBulkProjectUpdate = async (project: string) => {
    const issueIds = Array.from(selectedIssues);
    try {
      for (const issueId of issueIds) {
        const issue = comments.find(c => c.id === issueId);
        if (!issue) continue;
        
        const newProjects = [...(issue.projects || [])];
        if (!newProjects.includes(project)) {
          newProjects.push(project);
        }
        
        const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issueId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ projects: newProjects })
        });

        if (!response.ok) throw new Error('Failed to update project');
      }

      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
      if (commentsResponse.ok) {
        const data = await commentsResponse.json();
        setComments(data);
      }

      toast.success(`Project added to ${issueIds.length} issues`);
      setSelectedIssues(new Set());
    } catch (error: any) {
      console.error('Failed to update project:', error);
      toast.error('Failed to update project');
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
          comparison = (a.reactions?.length || 0) - (b.reactions?.length || 0);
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

  // Use visibleCount for infinite scroll instead of showAllComments toggle
  const displayedComments = filteredComments.slice(0, visibleCount);
  const hasMoreComments = filteredComments.length > visibleCount;

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && !isLoadingMore && visibleCount < filteredComments.length) {
          setIsLoadingMore(true);
          // Simulate loading delay for smooth UX
          setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + 20, filteredComments.length));
            setIsLoadingMore(false);
          }, 300);
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [visibleCount, filteredComments.length, isLoadingMore]);

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(20);
  }, [queryString, sortBy, sortOrder]);

  return (
    <ThemeProvider preventSSRMismatch nightScheme="dark_dimmed" colorMode="night">
      <BaseStyles>
        <div className="primer-wrapper">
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
                  <div className="w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-[var(--borderColor-muted)] px-6 py-4">
                      <Heading as="h3" className="text-lg font-semibold text-[var(--fgColor-default)]">
                        {replyingTo ? 'Reply to Issue' : 'Create New Issue'}
                      </Heading>
                      <IconButton
                        icon={XIcon}
                        aria-label="Close"
                        variant="invisible"
                        onClick={() => setShowForm(false)}
                      />
                    </div>

                    <form onSubmit={(e) => handleSubmitComment(e)} className="p-6 space-y-4">
                      {/* Form content */}
                      {/* ... existing form fields ... */}
                      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                        {/* Main Editor */}
                        <div className="lg:col-span-3 space-y-4">
                          {!replyingTo && (
                            <FormControl>
                              <FormControl.Label>Title</FormControl.Label>
                              <TextInput
                                block
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Title"
                                required
                              />
                            </FormControl>
                          )}

                          <FormControl>
                            <FormControl.Label>Description</FormControl.Label>
                            {/* <Textarea ... /> OR MarkdownEditor */}
                            <textarea
                              className="w-full min-h-[200px] p-3 rounded-md bg-[var(--bgColor-canvas-inset)] border border-[var(--borderColor-default)] text-[var(--fgColor-default)] focus:outline-none focus:ring-2 focus:ring-blue-500"
                              value={content}
                              onChange={(e) => setContent(e.target.value)}
                              placeholder={`Describe your ${replyingTo ? 'reply' : 'issue'}...`}
                              required
                            />
                            <FormControl.Caption>
                              Markdown supported
                            </FormControl.Caption>
                          </FormControl>
                        </div>

                        {/* Sidebar */}
                        <div className="space-y-6">
                          {/* Login Status */}
                          <div className="space-y-4">
                            {/* Author Info */}
                            {!user ? (
                              <div className="flex items-center justify-between rounded-lg border border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)] p-3">
                                <Text className="text-sm text-[var(--fgColor-muted)]">Please login to post</Text>
                                <div className="flex gap-2">
                                  <Button variant="default" onClick={() => login('github')}>
                                    <MarkGithubIcon size={14} />
                                    GitHub
                                  </Button>
                                  {/* <Button variant="default" onClick={() => login('google')}>
                                    <GoogleIcon />
                                  </Button> */}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between rounded-lg border border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)] px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <Avatar
                                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                                    alt={user.name}
                                    size={20}
                                  />
                                  <Text className="text-sm font-medium text-[var(--fgColor-default)]">{user.name}</Text>
                                </div>
                                <Button variant="invisible" onClick={logout} className="text-[var(--fgColor-muted)] hover:text-[var(--fgColor-danger)]">
                                  <SignOutIcon size={14} />
                                  Logout
                                </Button>
                              </div>
                            )}
                          </div>

                          {/* Labels */}
                          {!replyingTo && (
                            <div className="space-y-2">
                              <Text className="text-sm font-semibold text-[var(--fgColor-default)] block">Labels</Text>
                              <div className="flex flex-wrap gap-2">
                                {(['bug', 'feature', 'question', 'feedback'] as CommentLabel[]).map((label) => (
                                  <div key={label} className="flex items-center gap-1">
                                    <Checkbox
                                      checked={selectedLabels.includes(label)}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setSelectedLabels([...selectedLabels, label]);
                                        } else {
                                          setSelectedLabels(selectedLabels.filter(l => l !== label));
                                        }
                                      }}
                                    />
                                    <span className="text-sm capitalize text-[var(--fgColor-default)]">{label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-between gap-2 mt-6 pt-6 border-t border-[var(--borderColor-muted)]">
                          <Text className="text-xs text-[var(--fgColor-muted)]">{content.length}/2000 characters</Text>
                          <div className="flex gap-2">
                            <Button
                              variant="default"
                              onClick={() => setShowForm(false)}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="primary"
                              type="submit"
                              disabled={isSubmitting}
                            >
                              {isSubmitting ? 'Submitting...' : 'Submit new issue'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </form>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Feedback Section Header with Title and Login/Avatar */}
          <div className="flex items-center justify-between mb-6">
            <Heading as="h2" className="text-3xl font-bold text-[var(--fgColor-default)]">
              Feedback
            </Heading>
            
            {/* Login/Avatar Section */}
            <div className="flex items-center gap-3">
              {!user ? (
                <Button variant="default" size="small" onClick={() => login('github')}>
                  <MarkGithubIcon size={16} />
                  Sign in with GitHub
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Avatar
                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                    alt={user.name}
                    size={32}
                  />
                  <Text className="text-sm font-medium text-[var(--fgColor-default)]">{user.name}</Text>
                </div>
              )}
            </div>
          </div>

          {/* Fixed Height Container with Internal Scrolling - Responsive */}
          <div className="h-[400px] sm:h-[500px] md:h-[600px] max-h-[80vh] flex flex-col">
            {/* Comments/Issues List - GitHub Style */}
            <div style={{ borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--borderColor-default)', backgroundColor: 'var(--bgColor-canvas-default)', display: 'flex', flexDirection: 'column', height: '100%' }}>
              {/* GitHub-Style Search Bar */}
              <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bgColor-canvas-default)', flexShrink: 0 }}>
              {/* Search Input */}
              <div className="flex-1 relative">
                <TextInput
                  ref={searchInputRef}
                  leadingVisual={SearchIcon}
                  style={{
                    borderRadius: '6px',
                    backgroundColor: 'var(--bgColor-canvas-inset)'
                  }}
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
                    
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setSelectedSuggestionIndex(prev => 
                        prev < searchSuggestions.length - 1 ? prev + 1 : 0
                      );
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setSelectedSuggestionIndex(prev => 
                        prev > 0 ? prev - 1 : searchSuggestions.length - 1
                      );
                    } else if (e.key === 'Enter') {
                      if (selectedSuggestionIndex >= 0) {
                        e.preventDefault();
                        const suggestion = searchSuggestions[selectedSuggestionIndex];
                        // Replace last word
                        const words = queryString.split(/\s+/);
                        words.pop();
                        words.push(suggestion);
                        handleSearchInput(words.join(' ') + ' ');
                        setShowSearchSuggestions(false);
                      }
                    } else if (e.key === 'Escape') {
                      setShowSearchSuggestions(false);
                    }
                  }}
                  placeholder="is:issue label:bug"
                  className="w-full"
                />

                {/* Suggestions Dropdown */}
                <AnimatePresence>
                  {showSearchSuggestions && searchSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-1 left-0 right-0 z-50 bg-[var(--bgColor-canvas-overlay)] border border-[var(--borderColor-muted)] rounded-lg shadow-xl"
                  >
                    <ActionList>
                      {searchSuggestions.map((suggestion, idx) => {
                        const isSelected = idx === selectedSuggestionIndex;
                        return (
                          <ActionList.Item
                            key={suggestion}
                            active={isSelected}
                            onSelect={() => {
                                const words = queryString.split(/\s+/);
                                words.pop();
                                words.push(suggestion);
                                handleSearchInput(words.join(' ') + ' ');
                                setShowSearchSuggestions(false);
                            }}
                          >
                            {suggestion}
                          </ActionList.Item>
                        );
                      })}
                    </ActionList>
                  </motion.div>
                  )}
                </AnimatePresence>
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
            <div
              style={{
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'var(--bgColor-canvas-subtle)',
                borderBottom: '1px solid var(--borderColor-default)',
                borderTop: '1px solid var(--borderColor-default)'
              }}
            >
              {/* Selection Checkbox */}
              <div className="flex items-center mr-4">
                {filteredComments.length > 0 && (
                  <Checkbox
                     checked={selectedIssues.size > 0 && selectedIssues.size === filteredComments.length}
                     indeterminate={selectedIssues.size > 0 && selectedIssues.size < filteredComments.length}
                     onChange={toggleSelectAll}
                     aria-label="Select all issues"
                  />
                )}
              </div>

              {/* Left: Open/Closed Counts or Selected Count */}
              {selectedIssues.size > 0 ? (
                <div className="flex-1 flex items-center justify-between">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="selected"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <div className="flex items-center justify-between">
                        <Text className="text-sm font-medium text-[var(--fgColor-default)]">
                          {selectedIssues.size} selected
                        </Text>
                        <div className="flex items-center gap-2">
                          {/* Mark as (Status) */}
                          <ActionMenu>
                            <ActionMenu.Button size="small">
                              Mark as
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay>
                              <ActionList>
                                <ActionList.Item onSelect={() => handleBulkStatusUpdate('open')}>
                                  <IssueOpenedIcon size={16} className="text-[var(--fgColor-success)]" />
                                  <span className="ml-2">Open</span>
                                </ActionList.Item>
                                <ActionList.Item onSelect={() => handleBulkStatusUpdate('closed')}>
                                  <IssueClosedIcon size={16} className="text-[var(--fgColor-done)]" />
                                  <span className="ml-2">Closed</span>
                                </ActionList.Item>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Label */}
                          <ActionMenu>
                            <ActionMenu.Button size="small">
                              Label
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay>
                              <ActionList>
                                <ActionList.Group title="Apply labels">
                                  {(['bug', 'feature', 'question', 'feedback', 'suggestion', 'enhancement'] as CommentLabel[]).map(label => (
                                    <ActionList.Item 
                                      key={`add-${label}`} 
                                      onSelect={() => handleBulkLabelUpdate('add', label)}
                                    >
                                      <span className="capitalize">{label}</span>
                                    </ActionList.Item>
                                  ))}
                                </ActionList.Group>
                                <ActionList.Divider />
                                <ActionList.Group title="Remove labels">
                                  {(['bug', 'feature', 'question', 'feedback', 'suggestion', 'enhancement'] as CommentLabel[]).map(label => (
                                    <ActionList.Item 
                                      key={`remove-${label}`} 
                                      onSelect={() => handleBulkLabelUpdate('remove', label)}
                                    >
                                      <span className="capitalize text-[var(--fgColor-muted)]">Remove {label}</span>
                                    </ActionList.Item>
                                  ))}
                                </ActionList.Group>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Assign */}
                          <ActionMenu>
                            <ActionMenu.Button size="small">
                              Assign
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay>
                              <ActionList>
                                {comments
                                  .map(c => c.assignee)
                                  .filter(a => a?.name)
                                  .filter((v, i, a) => a.findIndex(item => item?.name === v?.name) === i)
                                  .map(assignee => (
                                    <ActionList.Item 
                                      key={assignee!.name} 
                                      onSelect={() => handleBulkAssigneeUpdate(assignee!.id || '', assignee!.name)}
                                    >
                                      <Avatar 
                                        src={assignee?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee!.name)}&background=random`} 
                                        size={20} 
                                      />
                                      <span className="ml-2">{assignee!.name}</span>
                                    </ActionList.Item>
                                  ))}
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                          {/* Project */}
                          <ActionMenu>
                            <ActionMenu.Button size="small">
                              Project
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay>
                              <ActionList>
                                {projectsData.map(project => (
                                  <ActionList.Item 
                                    key={project.id} 
                                    onSelect={() => handleBulkProjectUpdate(project.title)}
                                  >
                                    {project.title}
                                  </ActionList.Item>
                                ))}
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    {/* Status Tabs */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            if (parsedQuery.status === 'open') {
                              updateQuery(buildQueryString({ ...parsedQuery, status: undefined }));
                            } else {
                              updateQuery(buildQueryString({ ...parsedQuery, status: 'open' }));
                            }
                          }}
                          className={`flex items-center gap-1.5 px-2 py-1 text-sm rounded-md transition-colors ${
                            parsedQuery.status === 'open'
                              ? 'text-[var(--fgColor-default)] font-semibold'
                              : 'text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
                          }`}
                        >
                          <IssueOpenedIcon size={16} className="text-[var(--fgColor-success)]" />
                          <span>{comments.filter((c) => c.status === 'open').length} Open</span>
                        </button>
                        <button
                          onClick={() => {
                            if (parsedQuery.status === 'closed') {
                              updateQuery(buildQueryString({ ...parsedQuery, status: undefined }));
                            } else {
                              updateQuery(buildQueryString({ ...parsedQuery, status: 'closed' }));
                            }
                          }}
                          className={`flex items-center gap-1.5 px-2 py-1 text-sm rounded-md transition-colors ${
                            parsedQuery.status === 'closed'
                              ? 'text-[var(--fgColor-default)] font-semibold'
                              : 'text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)]'
                          }`}
                        >
                          <IssueClosedIcon size={16} className="text-[var(--fgColor-done)]" />
                          <span>{comments.filter((c) => c.status === 'closed').length} Closed</span>
                        </button>
                      </div>
                    </div>

                    {/* Filter Dropdowns */}
                    <div className="flex items-center gap-4 text-sm text-[var(--fgColor-muted)]">
                      {/* Author */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Author
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <div className="flex flex-col">
                                <div className="px-3 py-2 border-b border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)]">
                                  <div className="text-xs font-bold text-[var(--fgColor-default)] mb-2">Filter by author</div>
                                  <TextInput
                                    placeholder="Filter authors"
                                    aria-label="Filter authors"
                                    block
                                    onChange={(e) => setAuthorFilter(e.target.value)}
                                    value={authorFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueAuthors()
                                    .filter(a => a.toLowerCase().includes(authorFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>No authors found</ActionList.Item>
                                  ) : (
                                    getUniqueAuthors()
                                      .filter(a => a.toLowerCase().includes(authorFilter.toLowerCase()))
                                      .map((author) => (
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
                                          <ActionList.LeadingVisual>
                                            <Avatar src={`https://ui-avatars.com/api/?name=${encodeURIComponent(author)}&background=random`} alt={author} />
                                          </ActionList.LeadingVisual>
                                          {author}
                                        </ActionList.Item>
                                      ))
                                  )}
                                </ActionList>
                              </div>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                      </div>

                      {/* Label */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Label
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <div className="flex flex-col">
                                <div className="px-3 py-2 border-b border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)]">
                                  <div className="text-xs font-bold text-[var(--fgColor-default)] mb-2">Filter by label</div>
                                  <TextInput
                                    placeholder="Filter labels"
                                    aria-label="Filter labels"
                                    block
                                    onChange={(e) => setLabelFilter(e.target.value)}
                                    value={labelFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueLabels()
                                    .filter(l => l.toLowerCase().includes(labelFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>No labels found</ActionList.Item>
                                  ) : (
                                    getUniqueLabels()
                                      .filter(l => l.toLowerCase().includes(labelFilter.toLowerCase()))
                                      .map((label) => (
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
                                          <ActionList.LeadingVisual>
                                            <div
                                              className="w-3.5 h-3.5 rounded-full border border-[var(--borderColor-default)]"
                                              style={{ backgroundColor: getLabelColor(label) }}
                                            />
                                          </ActionList.LeadingVisual>
                                          {label}
                                        </ActionList.Item>
                                      ))
                                  )}
                                </ActionList>
                              </div>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                      </div>

                      {/* Projects */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Projects
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <div className="flex flex-col">
                                <div className="px-3 py-2 border-b border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)]">
                                  <div className="text-xs font-bold text-[var(--fgColor-default)] mb-2">Filter by project</div>
                                  <TextInput
                                    placeholder="Filter projects"
                                    aria-label="Filter projects"
                                    block
                                    onChange={(e) => setProjectFilter(e.target.value)}
                                    value={projectFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueProjects()
                                    .filter(p => p.toLowerCase().includes(projectFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>No projects found</ActionList.Item>
                                  ) : (
                                    getUniqueProjects()
                                      .filter(p => p.toLowerCase().includes(projectFilter.toLowerCase()))
                                      .map((project) => (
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
                                </ActionList>
                              </div>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                      </div>

                      {/* Milestones (Placeholder) */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Milestones
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <div className="flex flex-col">
                                <div className="px-3 py-2 border-b border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)]">
                                  <div className="text-xs font-bold text-[var(--fgColor-default)] mb-2">Filter by milestone</div>
                                  <TextInput
                                    placeholder="Filter milestones"
                                    aria-label="Filter milestones"
                                    block
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList>
                                  <ActionList.Item disabled>No milestones found</ActionList.Item>
                                </ActionList>
                              </div>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                      </div>

                      {/* Assignee */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Assignee
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <div className="flex flex-col">
                                <div className="px-3 py-2 border-b border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-default)]">
                                  <div className="text-xs font-bold text-[var(--fgColor-default)] mb-2">Filter by who's assigned</div>
                                  <TextInput
                                    placeholder="Filter users"
                                    aria-label="Filter users"
                                    block
                                    onChange={(e) => setAssigneeFilter(e.target.value)}
                                    value={assigneeFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  <ActionList.Item
                                    selected={parsedQuery.assignees?.includes('@me')}
                                    onSelect={() => {
                                      // Handle @me logic or simplfy
                                      // omitting for brevity of change but mimicking structure
                                    }}
                                  >
                                    <ActionList.LeadingVisual>
                                      <Avatar src={user?.avatarUrl || `https://ui-avatars.com/api/?name=Me&background=random`} alt="@me" />
                                    </ActionList.LeadingVisual>
                                    Assigned to you
                                  </ActionList.Item>
                                  <ActionList.Divider />
                                  {comments
                                    .map((c) => c.assignee?.name)
                                    .filter(Boolean)
                                    .filter((v, i, a) => a.indexOf(v) === i)
                                    .filter((name) => (name as string).toLowerCase().includes(assigneeFilter.toLowerCase()))
                                    .sort()
                                    .length === 0 ? (
                                    <ActionList.Item disabled>No assignees found</ActionList.Item>
                                  ) : (
                                    comments
                                      .map((c) => c.assignee)
                                      .filter(a => a?.name)
                                      .filter((v, i, a) => a.findIndex(item => item?.name === v?.name) === i) // Uniq by name
                                      .filter((assignee) => assignee!.name.toLowerCase().includes(assigneeFilter.toLowerCase()))
                                      .sort((a, b) => a!.name.localeCompare(b!.name))
                                      .map((assignee) => (
                                        <ActionList.Item
                                          key={assignee!.name}
                                          selected={parsedQuery.assignees?.includes(assignee!.name)}
                                          onSelect={() => {
                                            const assigneeName = assignee!.name;
                                            const hasAssignee = parsedQuery.assignees?.includes(assigneeName);
                                            if (hasAssignee) {
                                              const newAssignees = (parsedQuery.assignees || []).filter((a) => a !== assigneeName);
                                              updateQuery(buildQueryString({ ...parsedQuery, assignees: newAssignees || undefined }));
                                            } else {
                                              updateQuery(buildQueryString({ ...parsedQuery, assignees: [...(parsedQuery.assignees || []), assigneeName] }));
                                            }
                                          }}
                                        >
                                          <ActionList.LeadingVisual>
                                            <Avatar src={assignee?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee!.name)}&background=random`} alt={assignee!.name} />
                                          </ActionList.LeadingVisual>
                                          {assignee!.name}
                                        </ActionList.Item>
                                      ))
                                  )}
                                </ActionList>
                              </div>
                            </ActionMenu.Overlay>
                          </ActionMenu>

                      </div>

                      {/* Sort */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Button
                              as="button"
                              className="text-sm text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] bg-transparent border-none cursor-pointer flex items-center gap-1"
                            >
                              Sort
                              <TriangleDownIcon size={12} />
                            </ActionMenu.Button>
                            <ActionMenu.Overlay width="medium">
                              <ActionList>
                                <ActionList.Item selected={sortBy === 'created' && sortOrder === 'desc'} onSelect={() => { setSortBy('created'); setSortOrder('desc'); }}>
                                  Newest
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'created' && sortOrder === 'asc'} onSelect={() => { setSortBy('created'); setSortOrder('asc'); }}>
                                  Oldest
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'comments' && sortOrder === 'desc'} onSelect={() => { setSortBy('comments'); setSortOrder('desc'); }}>
                                  Most commented
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'updated' && sortOrder === 'desc'} onSelect={() => { setSortBy('updated'); setSortOrder('desc'); }}>
                                  Recently updated
                                </ActionList.Item>
                              </ActionList>
                            </ActionMenu.Overlay>
                          </ActionMenu>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Select All Banner - Shows when all visible items are selected */}
            {selectedIssues.size > 0 && selectedIssues.size === displayedComments.length && displayedComments.length < filteredComments.length && (
              <div
                className="px-4 py-2 text-sm bg-[var(--bgColor-attention-subtle)] border-b border-[var(--borderColor-default)] flex items-center justify-between flex-shrink-0"
              >
                <Text className="text-[var(--fgColor-default)]">
                  All <strong>{displayedComments.length}</strong> visible issues on this page are selected.
                </Text>
                <Button
                  variant="invisible"
                  size="small"
                  onClick={() => {
                    // Select all filtered items (simulating "select all in database")
                    setSelectedIssues(new Set(filteredComments.map(c => c.id)));
                    toast.success(`Selected all ${filteredComments.length} issues matching current filters`);
                  }}
                  className="text-[var(--fgColor-accent)] hover:underline"
                >
                  Select all <strong>{filteredComments.length}</strong> issues matching filters
                </Button>
              </div>
            )}

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto">
              {filteredComments.length === 0 ? (
                /* No Results View - GitHub Style */
                <div className="py-16 px-8 text-center bg-[#0d1117]">
                <SearchIcon size={48} className="text-[#484f58] mx-auto mb-4" />
                <Heading as="h3" className="text-2xl mb-2 text-white">No results matched your search.</Heading>
                <Text className="text-[#7d8590] block mb-6">
                  You could search for a broad term or remove filters to broaden your search.
                </Text>
                <Button
                  onClick={() => {
                    handleSearchInput('');
                    setQueryString('');
                  }}
                  variant="default"
                >
                  Clear current search
                </Button>
              </div>
            ) : (
              <div style={{ backgroundColor: 'var(--bgColor-canvas-default)' }}>
                <AnimatePresence>
                  {displayedComments.map((comment, index) => (
                    <CommentCard
                      key={comment.id}
                      comment={comment}
                      formatDate={formatDate}
                      isFirst={index === 0}
                      onClick={setSelectedIssue}
                      isSelected={selectedIssues.has(comment.id)}
                      onSelectChange={(checked) => {
                         const newSelected = new Set(selectedIssues);
                         if (checked) newSelected.add(comment.id);
                         else newSelected.delete(comment.id);
                         setSelectedIssues(newSelected);
                      }}
                    />
                  ))}
                </AnimatePresence>
                
                {/* Intersection Observer Target for Infinite Scroll */}
                {hasMoreComments && (
                  <div ref={loadMoreRef} className="py-4 text-center">
                    {isLoadingMore && (
                      <Text className="text-sm text-[var(--fgColor-muted)]">
                        Loading more issues...
                      </Text>
                    )}
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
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
        </div>
      </BaseStyles>
    </ThemeProvider>
  );
}

interface CommentCardProps {
  comment: Comment;
  formatDate: (date: string) => string;
  isFirst?: boolean;
  onClick: (comment: Comment) => void;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
}

function CommentCard({
  comment,
  formatDate,
  isFirst = false,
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

  // GitHub label colors mapping with opacity variations
  const getLabelStyle = (label: string) => {
    // GitHub's base colors for dark theme
    const baseColors: Record<string, string> = {
      bug: '#da3633',
      enhancement: '#1a7f37',
      feedback: '#0969da',
      question: '#bf8700',
      suggestion: '#8250df',
      feature: '#1a7f37',
    };
    
    const color = baseColors[label.toLowerCase()] || '#6e7681';
    
    // Return colors with proper opacity variations
    return {
      bg: `${color}15`,   // 15% opacity for background
      text: color,         // Full color for text
      border: `${color}40`, // 40% opacity for border
    };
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
        className="transition-colors duration-150 relative"
        style={{
          backgroundColor: isSelected ? 'var(--bgColor-canvas-subtle)' : 'var(--bgColor-canvas-default)',
          border: '1px solid var(--borderColor-default)',
          borderTop: isFirst ? '1px solid var(--borderColor-default)' : 'none'
        }}
        onMouseEnter={(e) => {
            if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)';
        }}
        onMouseLeave={(e) => {
            if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-default)';
        }}
      >
        <div className="flex gap-3 px-4 py-3 items-start">
          {/* Checkbox */}
          <div className="flex-shrink-0 pt-0.5">
            <Checkbox
              checked={isSelected}
              onChange={(e) => onSelectChange?.(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Status Icon */}
          <div className="flex-shrink-0 pt-0.5">
            {isOpen ? (
              <IssueOpenedIcon size={16} className="text-[var(--fgColor-success)]" />
            ) : (
              <IssueClosedIcon size={16} className="text-[var(--fgColor-done)]" />
            )}
          </div>

          {/* Issue Content */}
          <div className="flex-1 min-w-0 ml-1">
            {/* Title and Labels */}
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <button
                onClick={() => onClick(comment)}
                className="text-base font-bold text-[var(--fgColor-default)] text-left bg-transparent border-none cursor-pointer hover:text-[var(--fgColor-accent)]"
              >
                {comment.isPinned && <PinIcon size={14} className="text-[var(--fgColor-muted)] mr-1.5 align-text-bottom" />}
                {getDisplayTitle()}
              </button>

              {comment.labels && comment.labels.map((label) => {
                const style = getLabelStyle(label);
                return (
                  <span
                    key={label}
                    className="inline-flex items-center px-2 py-0.5 rounded-3xl text-xs font-medium border"
                    style={{
                      backgroundColor: style.bg,
                      color: style.text,
                      borderColor: 'transparent', // GitHub pills usually have transparent border if colored background
                    }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>

            {/* Metadata */}
            <div className="flex items-center justify-between flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-[var(--fgColor-muted)]">
                <span>#{comment.id}</span>
                <span>opened {formatDate(comment.createdAt)} by</span>
                <span className="flex items-center gap-1 hover:text-[var(--fgColor-default)] cursor-pointer">
                  {/* {comment.user?.avatarUrl && (
                    <Avatar src={comment.user.avatarUrl} alt={comment.authorName} size={16} />
                  )} */}
                  <span className="font-medium">{comment.authorName}</span>
                </span>
              </div>

              {/* Comment Count & Reactions */}
              <div className="flex items-center gap-3 flex-shrink-0 text-xs text-[var(--fgColor-muted)]">
                {/* Reactions */}
                {comment.reactions && comment.reactions.length > 0 && (
                  <span className="flex items-center gap-1 hover:text-[var(--fgColor-accent)] cursor-pointer">
                    <SmileyIcon size={14} />
                    {comment.reactions.length}
                  </span>
                )}

                {/* Comments */}
                {comment.replies && comment.replies.length > 0 && (
                  <span className="flex items-center gap-1 hover:text-[var(--fgColor-accent)] cursor-pointer">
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
