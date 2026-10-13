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
  PersonIcon,
  CommentIcon,
  SmileyIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  SignOutIcon,
  TriangleDownIcon,
  PinIcon,
  GearIcon,
} from '@primer/octicons-react';
import '@primer/css/dist/markdown.css';
import './github-dark-theme.css';
import { IssueThemeShell } from './IssueThemeShell';

import { useState, useRef, useEffect, useCallback, createContext, useContext } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Pin, CircleDot, CheckCircle2 } from 'lucide-react';
import { apiConfig } from '../../../api';
import { useAuth } from '../../../context/AuthContext';

import { IssueDetailModal } from './IssueDetailModal';
import { MarkdownEditor } from './MarkdownEditor';
import { OWNER_ASSIGNEE, normalizeComments } from '../../../types/guestbook';
import type { Comment, CreateCommentRequest, AddReactionRequest, UpdateCommentRequest, UpdateStatusRequest, CommentStatus, CommentLabel } from '../../../types/guestbook';
import { useGuestbookHub } from '../../../api/guestbookHub';
import { isAdminAuthor } from './admin-utils';
import { mergeCommentCollection, mergeCommentState } from './comment-state';
import { getProjectsData } from '../../../i18n/localized-data';
import { useSiteLocale } from '../../../i18n/locale-context';
import { useThemeMode } from '../../../hooks/useThemeMode';
import { LabelBadge, getLabelHexColor } from './components/LabelBadge';
import { LABEL_CONFIG } from '../../../types/guestbook';

const filterBtnStyles = `
  flex items-center gap-2 
  px-3 py-1 text-[13px] font-medium 
  text-[#c9d1d9] bg-[#21262d] 
  border border-[#30363d] rounded-md 
  hover:bg-[#30363d] hover:border-[#8b949e] hover:text-[#e6edf3] 
  transition-all cursor-pointer whitespace-nowrap
`;

const lightFilterBtnStyles = `
  flex items-center gap-2
  px-3 py-1 text-[13px] font-medium
  text-slate-700 bg-white
  border border-slate-300 rounded-md
  hover:bg-slate-50 hover:border-slate-400 hover:text-slate-950
  transition-all cursor-pointer whitespace-nowrap
`;

type FeedbackChrome = {
  frameBg: string;
  toolbarBg: string;
  border: string;
  text: string;
  muted: string;
  rowBg: string;
  rowHover: string;
  rowSelected: string;
  filterBtn: string;
  filterBtnSx: Record<string, unknown>;
  activeFilterBtnSx: Record<string, unknown>;
  sortBtnSx: Record<string, unknown>;
  menuOverlaySx: Record<string, unknown>;
  signInBtnSx: Record<string, unknown>;
  searchInputSx: Record<string, unknown>;
  overlayInputSx: Record<string, unknown>;
};

function getFilterMenuButtonSx(isLightTheme: boolean, isActive = false) {
  if (isLightTheme) {
    return {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      px: 3,
      py: 1,
      fontSize: '13px',
      fontWeight: 500,
      color: isActive ? '#0969da' : '#424a53',
      bg: isActive ? '#ddf4ff' : '#ffffff',
      border: `1px solid ${isActive ? '#54aeff' : '#d0d7de'}`,
      borderRadius: '6px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      boxShadow: 'none',
      '&:hover': {
        bg: isActive ? '#ddf4ff' : '#f6f8fa',
        borderColor: isActive ? '#54aeff' : '#afb8c1',
        color: isActive ? '#0969da' : '#1f2328',
      },
    };
  }

  return {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    px: 3,
    py: 1,
    fontSize: '13px',
    fontWeight: 500,
    color: isActive ? '#e6edf3' : '#c9d1d9',
    bg: '#21262d',
    border: `1px solid ${isActive ? '#0ea5e9' : '#30363d'}`,
    borderRadius: '6px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    boxShadow: 'none',
    '&:hover': {
      bg: '#30363d',
      borderColor: isActive ? '#0ea5e9' : '#8b949e',
      color: '#e6edf3',
    },
  };
}

function getFeedbackChrome(isLightTheme: boolean): FeedbackChrome {
  const filterBtnSx = getFilterMenuButtonSx(isLightTheme);
  const activeFilterBtnSx = getFilterMenuButtonSx(isLightTheme, true);
  const menuOverlaySx = isLightTheme
    ? {
        bg: '#ffffff',
        color: '#1f2328',
        border: '1px solid #d0d7de',
        boxShadow: '0 12px 32px rgba(140, 149, 159, 0.28)',
        '& input, & textarea': {
          color: '#1f2328 !important',
          backgroundColor: '#ffffff !important',
          borderColor: '#d0d7de !important',
          WebkitTextFillColor: '#1f2328 !important',
        },
        '& [data-component="TextInput"]': {
          backgroundColor: '#ffffff !important',
          borderColor: '#d0d7de !important',
        },
      }
    : {
        bg: '#161b22',
        color: '#e6edf3',
        border: '1px solid #30363d',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
      };

  if (isLightTheme) {
    return {
      frameBg: '#ffffff',
      toolbarBg: '#f6f8fa',
      border: '#d0d7de',
      text: '#1f2328',
      muted: '#656d76',
      rowBg: '#ffffff',
      rowHover: '#f6f8fa',
      rowSelected: '#eef6ff',
      filterBtn: lightFilterBtnStyles,
      filterBtnSx,
      activeFilterBtnSx,
      sortBtnSx: {
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '14px',
        color: '#656d76',
        bg: 'transparent',
        border: 'none',
        cursor: 'pointer',
        boxShadow: 'none',
        '&:hover': { color: '#1f2328' },
      },
      menuOverlaySx,
      signInBtnSx: {
        color: '#1f2328',
        bg: '#f6f8fa',
        border: '1px solid #d0d7de',
        boxShadow: 'none',
        '&:hover': { bg: '#eef2f6', borderColor: '#afb8c1' },
      },
      searchInputSx: {
        color: '#1f2328',
        bg: '#f6f8fa',
        border: '1px solid #d0d7de',
        borderColor: '#d0d7de',
        boxShadow: 'none',
        '& input': {
          color: '#1f2328 !important',
          backgroundColor: '#f6f8fa !important',
          WebkitTextFillColor: '#1f2328 !important',
        },
        '& input::placeholder': { color: '#656d76 !important' },
      },
      overlayInputSx: {
        bg: '#ffffff',
        color: '#1f2328',
        border: '1px solid #d0d7de',
        borderColor: '#d0d7de',
        boxShadow: 'none',
        '& input': {
          color: '#1f2328 !important',
          backgroundColor: '#ffffff !important',
          WebkitTextFillColor: '#1f2328 !important',
        },
        '& input::placeholder': { color: '#656d76 !important' },
      },
    };
  }

  return {
    frameBg: '#0d1117',
    toolbarBg: '#161b22',
    border: '#30363d',
    text: '#e6edf3',
    muted: '#8b949e',
    rowBg: '#0d1117',
    rowHover: '#161b22',
    rowSelected: '#161b22',
    filterBtn: filterBtnStyles,
    filterBtnSx,
    activeFilterBtnSx,
    sortBtnSx: {
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
      fontSize: '14px',
      color: '#8b949e',
      bg: 'transparent',
      border: 'none',
      cursor: 'pointer',
      boxShadow: 'none',
      '&:hover': { color: '#e6edf3' },
    },
    menuOverlaySx,
    signInBtnSx: {},
    searchInputSx: {},
    overlayInputSx: {},
  };
}

function getFilterTriggerStyle(isLightTheme: boolean, isActive: boolean): CSSProperties {
  if (isLightTheme) {
    return {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '4px 12px',
      fontSize: 13,
      fontWeight: 500,
      color: isActive ? '#0969da' : '#424a53',
      backgroundColor: isActive ? '#ddf4ff' : '#ffffff',
      border: `1px solid ${isActive ? '#54aeff' : '#d0d7de'}`,
      borderRadius: 6,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    };
  }

  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 12px',
    fontSize: 13,
    fontWeight: 500,
    color: isActive ? '#e6edf3' : '#c9d1d9',
    backgroundColor: '#21262d',
    border: `1px solid ${isActive ? '#0ea5e9' : '#30363d'}`,
    borderRadius: 6,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };
}

function getSortTriggerStyle(isLightTheme: boolean): CSSProperties {
  if (isLightTheme) {
    return {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: '4px 12px',
      fontSize: 13,
      fontWeight: 500,
      color: '#424a53',
      backgroundColor: '#ffffff',
      border: '1px solid #d0d7de',
      borderRadius: 6,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    };
  }

  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 12px',
    fontSize: 13,
    fontWeight: 500,
    color: '#c9d1d9',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: 6,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };
}

function getSignInButtonStyle(isLightTheme: boolean): CSSProperties {
  if (!isLightTheme) {
    return {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '5px 12px',
      fontSize: 14,
      fontWeight: 500,
      color: '#e6edf3',
      backgroundColor: '#21262d',
      border: '1px solid #30363d',
      borderRadius: 6,
      cursor: 'pointer',
    };
  }

  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '5px 12px',
    fontSize: 14,
    fontWeight: 500,
    color: '#1f2328',
    backgroundColor: '#ffffff',
    border: '1px solid #d0d7de',
    borderRadius: 6,
    cursor: 'pointer',
  };
}

const activeFilterBtnStyles = `
  flex items-center gap-2 
  px-3 py-1 text-[13px] font-medium 
  text-[#e6edf3] bg-[#21262d] 
  border border-[#0ea5e9] rounded-md 
  cursor-pointer whitespace-nowrap
`;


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

const SEARCH_QUALIFIERS = ['author', 'label', 'project', 'assignee', 'is'] as const;

const getActiveSearchToken = (query: string) => {
  const withoutTrailingWhitespace = query.replace(/\s+$/, '');
  if (!withoutTrailingWhitespace) {
    return { token: '', prefix: '' };
  }

  const lastWhitespaceIndex = withoutTrailingWhitespace.lastIndexOf(' ');
  return {
    token: withoutTrailingWhitespace.slice(lastWhitespaceIndex + 1),
    prefix: lastWhitespaceIndex >= 0 ? `${withoutTrailingWhitespace.slice(0, lastWhitespaceIndex + 1)}` : '',
  };
};

const mergeNestedComment = (comments: Comment[], updatedComment: Comment): Comment[] =>
  comments.map((comment) => {
    if (comment.id === updatedComment.id) {
      return mergeCommentState(comment, updatedComment);
    }

    if (comment.replies?.length) {
      return {
        ...comment,
        replies: mergeNestedComment(comment.replies, updatedComment),
      };
    }

    return comment;
  });

type AssignableUserLike = Pick<Comment['user'], 'id' | 'name' | 'avatarUrl' | 'isAdmin'>;
const collectAvailableAssignees = (_comments: Comment[], _currentUser?: AssignableUserLike) => [OWNER_ASSIGNEE];

export function FeedbackSection() {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const chrome = getFeedbackChrome(isLightTheme);
  const projectsData = getProjectsData(locale);
  const { isAdmin } = useAdmin();
  const { user, openAuthModal, logout, token } = useAuth();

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
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<CommentLabel[]>(['feedback']);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string | undefined>();
  const [formTab, setFormTab] = useState<'write' | 'preview'>('write');

  // Search/Filter state  
  const [queryString, setQueryString] = useState(getInitialQuery());
  const [searchInputValue, setSearchInputValue] = useState(getInitialQuery());
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>(parseQuery(getInitialQuery()));
  const [selectedIssues, setSelectedIssues] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'comments' | 'reactions' | 'best'>('created');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modalCloseGuardUntilRef = useRef(0);

  // Filter dropdown states
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [suggestionBaseValue, setSuggestionBaseValue] = useState<string | null>(null);

  // Dropdown filter states
  const [authorFilter, setAuthorFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  // Infinite scroll state
  const [visibleCount, setVisibleCount] = useState(20);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth <= 767);

  const sectionRef = useRef<HTMLDivElement>(null);

  const { comments, setComments } = useGuestbookHub({
    autoConnect: true,
  });
  const availableAssignees = collectAvailableAssignees(comments, user ?? undefined);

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
    setSearchInputValue(newQuery);
    setParsedQuery(parseQuery(newQuery));
    setSuggestionBaseValue(null);
    setSelectedSuggestionIndex(-1);

    const url = new URL(window.location.href);
    url.searchParams.set('q', newQuery);
    window.history.pushState({}, '', url);
  }, []);

  const syncSearchSuggestions = (value: string, showSuggestions: boolean) => {
    if (!showSuggestions) {
      setSearchSuggestions([]);
      setShowSearchSuggestions(false);
      setSelectedSuggestionIndex(-1);
      return;
    }

    const suggestions = generateSearchSuggestions(value);
    setSearchSuggestions(suggestions);
    setShowSearchSuggestions(suggestions.length > 0);
    setSelectedSuggestionIndex(-1);
  };

  const buildSearchValueFromSuggestion = (baseValue: string, suggestion: string) => {
    const { prefix } = getActiveSearchToken(baseValue);
    const shouldAppendSpace = !suggestion.endsWith(':');
    return `${prefix}${suggestion}${shouldAppendSpace ? ' ' : ''}`;
  };

  // Handle committed search input change with debouncing
  const handleSearchInput = (value: string, options?: { showSuggestions?: boolean }) => {
    const shouldShowSuggestions = options?.showSuggestions ?? true;
    setSearchInputValue(value);
    setQueryString(value);
    setSuggestionBaseValue(null);

    syncSearchSuggestions(value, shouldShowSuggestions);

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new debounce timer for query update
    debounceTimerRef.current = setTimeout(() => {
      updateQuery(value);
    }, 300);
  };

  const previewSearchSuggestion = (index: number) => {
    if (searchSuggestions.length === 0) {
      return;
    }

    const baseValue = suggestionBaseValue ?? searchInputValue;

    if (suggestionBaseValue === null) {
      setSuggestionBaseValue(searchInputValue);
    }

    if (index < 0) {
      setSelectedSuggestionIndex(-1);
      setSearchInputValue(baseValue);
      return;
    }

    setSelectedSuggestionIndex(index);
    setSearchInputValue(buildSearchValueFromSuggestion(baseValue, searchSuggestions[index]));
  };

  const applySearchSuggestion = (suggestion: string) => {
    const baseValue = suggestionBaseValue ?? searchInputValue;
    const nextValue = buildSearchValueFromSuggestion(baseValue, suggestion);

    if (suggestion.endsWith(':')) {
      handleSearchInput(nextValue, { showSuggestions: true });
      setSuggestionBaseValue(null);
      setShowSearchSuggestions(true);
    } else {
      handleSearchInput(nextValue);
      setShowSearchSuggestions(false);
      setSelectedSuggestionIndex(-1);
    }

    requestAnimationFrame(() => searchInputRef.current?.focus());
  };

  // Sync URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get('q');
    if (urlQuery && urlQuery !== queryString) {
      setQueryString(urlQuery);
      setSearchInputValue(urlQuery);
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

  useEffect(() => {
    if (!selectedIssue) {
      return;
    }

    const latestIssue = comments.find((comment) => comment.id === selectedIssue.id);
    if (latestIssue) {
      setSelectedIssueState((current) => mergeCommentState(current ?? latestIssue, latestIssue));
    }
  }, [comments, selectedIssue?.id]);

  // Load initial comments
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments?includeAdmin=${isAdmin}`);
        if (response.ok) {
          const data = await response.json();
          setComments(normalizeComments(data));
        }
      } catch (error) {
        console.error('Failed to load comments:', error);
      }
    };

    loadComments();
  }, [setComments, isAdmin]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleResize = () => setIsMobileViewport(window.innerWidth <= 767);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
        projects: effectiveParentId ? [] : selectedProjects,
        assigneeId: effectiveParentId ? undefined : selectedAssigneeId,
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
      closeCreateIssueModal();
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

  const closeCreateIssueModal = useCallback(() => {
    setShowForm(false);
    setReplyingTo(null);
    setFormTab('write');
  }, []);

  const closeSelectedIssueModal = useCallback(() => {
    modalCloseGuardUntilRef.current = Date.now() + 250;
    setSelectedIssue(null);
  }, []);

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
        setComments(normalizeComments(data));
      }
    } catch (error: any) {
      console.error('Failed to update status:', error);
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleUpdateIssue = async (commentId: number, title: string, content: string, labels: CommentLabel[], projects: string[], assigneeId?: string) => {
    try {
      const currentIssue = comments.find((comment) => comment.id === commentId) ?? selectedIssue ?? undefined;
      const payload: UpdateCommentRequest = {
        title,
        content,
        labels,
        projects,
        assigneeId: assigneeId ?? null,
        clearAssignee: assigneeId === undefined,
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
      const mergedComment = mergeCommentState(currentIssue, updatedComment);

      setComments(prev => mergeCommentCollection(prev, mergedComment));

      // Update selected issue if it's the one being edited
      if (selectedIssue && selectedIssue.id === commentId) {
        setSelectedIssueState(mergeCommentState(selectedIssue, mergedComment));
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
      const currentIssue = comments.find((comment) => comment.id === commentId) ?? selectedIssue ?? undefined;

      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/pin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to toggle pin');

      const updatedComment = await response.json();

      const mergedComment = mergeCommentState(currentIssue, updatedComment);

      // Update local state
      setComments(prev => mergeCommentCollection(prev, mergedComment));
      if (selectedIssue?.id === commentId) {
        setSelectedIssueState(mergeCommentState(selectedIssue, mergedComment));
      }

      // toast.success(updatedComment.isPinned ? 'Issue pinned' : 'Issue unpinned');
    } catch (error) {
      console.error('Failed to toggle pin:', error);
      toast.error('Failed to update pin status');
    }
  };

  const handleUpdateComment = async (commentId: number, content: string) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: '',
          content,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || `Failed to update comment (${response.status})`);
      }

      const updatedComment = await response.json();

      setComments((prev) => mergeNestedComment(prev, updatedComment));
      setSelectedIssueState((current) => current ? mergeCommentState(current, mergeNestedComment([current], updatedComment)[0]) : current);
    } catch (error: any) {
      console.error('Failed to update comment:', error);
      toast.error(error.message || 'Failed to update comment');
      throw error;
    }
  };

  const handleDeleteIssue = async (commentId: number) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete');

      setComments((prev) => prev.filter((comment) => comment.id !== commentId));
      setSelectedIssue(null);
      // toast.success('Issue deleted');
    } catch (error) {
      toast.error('Failed to delete issue');
      throw error;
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
        setComments(normalizeComments(data));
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
        setComments(normalizeComments(data));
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
        setComments(normalizeComments(data));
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
        setComments(normalizeComments(data));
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
    const { token } = getActiveSearchToken(query);
    const lastWord = token.toLowerCase();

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
      } else if (key === 'assignee') {
        [OWNER_ASSIGNEE.name, ...comments
          .map((comment) => comment.assignee?.name)
          .filter((name): name is string => Boolean(name))
          .filter((name, index, all) => all.indexOf(name) === index)]
          .filter((name) => name.toLowerCase().includes(value))
          .slice(0, 5)
          .forEach((name) => suggestions.push(`assignee:${name}`));
      } else if (key === 'is') {
        ['open', 'closed'].filter(s => s.startsWith(value)).forEach(s => suggestions.push(`is:${s}`));
      }
    } else if (lastWord.length > 0) {
      // Suggest available qualifiers
      SEARCH_QUALIFIERS
        .filter((qualifier) => qualifier.startsWith(lastWord))
        .forEach((qualifier) => suggestions.push(`${qualifier}:`));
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
    <>
      {/* Feedback Section Header - Outside Primer to avoid style overrides */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-4"
      >
        <div className="feedback-mobile-heading flex items-center gap-4 mb-2">
          <h2 className={`text-3xl font-bold md:text-4xl ${isLightTheme ? 'text-slate-950' : 'text-white'}`}>
            {copy.feedback.title}
          </h2>
          <div className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 backdrop-blur-sm ${isLightTheme ? 'border-slate-200/80 bg-white/80' : 'border-white/10 bg-white/5'}`}>
            <MessageSquare className="h-4 w-4 text-[#0070f3]" />
            <span className={`text-xs font-medium ${isLightTheme ? 'text-slate-600' : 'text-gray-400'}`}>{copy.feedback.subtitle}</span>
          </div>
        </div>
        <p className={`max-w-2xl text-base ${isLightTheme ? 'text-slate-600' : 'text-gray-400'}`}>
          {copy.feedback.description}
        </p>
      </motion.div>

    <ThemeProvider preventSSRMismatch colorMode={isLightTheme ? 'day' : 'night'} dayScheme="default" nightScheme="dark_dimmed">
      <BaseStyles>
        <div className="primer-wrapper github-issues-app feedback-ui" data-feedback-theme={isLightTheme ? 'light' : 'dark'}>
          <div
            ref={sectionRef}
            id="feedback-section"
            className="w-full"
          >
          {/* Create Issue Modal */}
          <CreateIssueModal
            isOpen={showForm}
            onClose={closeCreateIssueModal}
            onSubmit={handleSubmitComment}
            isSubmitting={isSubmitting}
            title={title}
            setTitle={setTitle}
            content={content}
            setContent={setContent}
            formTab={formTab}
            setFormTab={setFormTab}
            selectedLabels={selectedLabels}
            setSelectedLabels={setSelectedLabels}
            selectedProjects={selectedProjects}
            setSelectedProjects={setSelectedProjects}
            selectedAssigneeId={selectedAssigneeId}
            setSelectedAssigneeId={setSelectedAssigneeId}
            comments={comments}
          />
          {false && <AnimatePresence>
            {showForm && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-5xl"
                >
                  <div className="feedback-modal-card flex max-h-[95vh] w-full flex-col overflow-hidden rounded-[32px]">
                    <div className="feedback-modal-header flex items-center justify-between px-6 py-4">
                      <Heading as="h3" sx={{ fontSize: '16px', fontWeight: 600, color: '#e6edf3' }}>
                        {replyingTo ? copy.feedback.replyToIssue : copy.feedback.createIssue}
                      </Heading>
                      <IconButton
                        icon={XIcon}
                        aria-label="Close"
                        variant="invisible"
                        onClick={() => setShowForm(false)}
                        sx={{ color: '#7d8590' }}
                      />
                    </div>

                    <div className="flex-1 overflow-y-auto">
                      <form onSubmit={(e) => handleSubmitComment(e)} className="p-6">
                        <div className="flex flex-col lg:flex-row gap-8">
                          {/* Main Editor */}
                          <div className="flex-1 space-y-4">
                            {!replyingTo && (
                              <div className="space-y-4">
                                <TextInput
                                  block
                                  value={title}
                                  onChange={(e) => setTitle(e.target.value)}
                                  placeholder="Title"
                                  aria-label="Issue Title"
                                  required
                                  sx={{
                                    fontSize: '16px',
                                    padding: '8px 12px',
                                    backgroundColor: '#010409',
                                    borderColor: '#30363d',
                                    '&:focus-within': {
                                      borderColor: '#1f6feb',
                                      boxShadow: '0 0 0 3px rgba(31, 111, 235, 0.3)'
                                    }
                                  }}
                                />
                              </div>
                            )}

                            <div className="feedback-panel overflow-hidden rounded-2xl">

                              <div className="p-2">
                                {formTab === 'write' ? (
                                  <MarkdownEditor
                                    value={content}
                                    onChange={setContent}
                                    placeholder={`Describe your ${replyingTo ? 'reply' : 'issue'}...`}
                                    minHeight="300px"
                                  />
                                ) : (
                                  <div className="p-4 prose prose-invert max-w-none min-h-[300px] border border-transparent">
                                    {content.trim() ? (
                                      <div className="markdown-body">
                                        {/* Since we don't have Markdown renderer here directly, we'd ideally use it */}
                                        {/* But let's assume MarkdownEditor's preview or similar is fine */}
                                        <Text sx={{ color: '#e6edf3' }}>{content}</Text>
                                      </div>
                                    ) : (
                                      <Text sx={{ color: '#7d8590', fontStyle: 'italic' }}>Nothing to preview</Text>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <Text sx={{ fontSize: '12px', color: '#7d8590' }}>
                              <SmileyIcon size={14} className="mr-1 inline align-text-top" />
                              Styling with Markdown is supported
                            </Text>
                          </div>

                          {/* Sidebar - Exact GitHub Copy */}
                          <div className="w-full lg:w-72 space-y-6">
                            {/* Assignees */}
                            <div className="border-b border-white/10 pb-4 [&>div]:w-full">
                              <div className="flex items-center justify-between group mb-2">
                                <Text sx={{ fontSize: '12px', fontWeight: 600, color: '#7d8590' }}>{copy.feedback.assignees}</Text>
                                <AssigneeSelector
                                  selectedAssignee={selectedAssigneeId ?? ''}
                                  onChange={(assigneeId) => setSelectedAssigneeId(assigneeId || undefined)}
                                  trigger={
                                    <IconButton 
                                      icon={GearIcon} 
                                      variant="invisible" 
                                      size="small" 
                                      aria-label="Manage assignees"
                                      sx={{ color: '#7d8590', '&:hover': { color: '#e6edf3' } }}
                                    />
                                  }
                                />
                              </div>
                              {selectedAssigneeId ? (
                                <div className="flex items-center gap-2">
                                  <Avatar 
                                    src={selectedAssigneeId === OWNER_ASSIGNEE.id ? OWNER_ASSIGNEE.avatarUrl : ''} 
                                    size={20} 
                                  />
                                  <Text sx={{ fontSize: '14px', color: '#e6edf3' }}>
                                    {selectedAssigneeId === OWNER_ASSIGNEE.id ? OWNER_ASSIGNEE.name : 'Selected User'}
                                  </Text>
                                </div>
                              ) : (
                                <Text sx={{ fontSize: '12px', color: '#7d8590' }}>No one—assign yourself</Text>
                              )}
                            </div>

                            {/* Labels */}
                            <div className="border-b border-white/10 pb-4">
                              <div className="flex items-center justify-between group mb-2">
                                <Text sx={{ fontSize: '12px', fontWeight: 600, color: '#7d8590' }}>Labels</Text>
                                <LabelSelector
                                  selectedLabels={selectedLabels}
                                  onChange={setSelectedLabels}
                                  trigger={
                                    <IconButton 
                                      icon={GearIcon} 
                                      variant="invisible" 
                                      size="small" 
                                      aria-label="Manage labels"
                                      sx={{ color: '#7d8590', '&:hover': { color: '#e6edf3' } }}
                                    />
                                  }
                                />
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {selectedLabels.length > 0 ? selectedLabels.map(label => (
                                  <span 
                                    key={label}
                                    style={{
                                      backgroundColor: '#23863620',
                                      color: '#3fb950',
                                      borderColor: '#3fb95040'
                                    }}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-medium border"
                                  >
                                    {label}
                                  </span>
                                )) : (
                                  <Text sx={{ fontSize: '12px', color: '#7d8590' }}>None yet</Text>
                                )}
                              </div>
                            </div>

                            {/* Projects */}
                            <div className="border-b border-white/10 pb-4">
                              <div className="flex items-center justify-between group mb-2">
                                <Text sx={{ fontSize: '12px', fontWeight: 600, color: '#7d8590' }}>Projects</Text>
                                <ProjectSelector
                                  selectedProjects={selectedProjects}
                                  onChange={setSelectedProjects}
                                  trigger={
                                    <IconButton 
                                      icon={GearIcon} 
                                      variant="invisible" 
                                      size="small" 
                                      aria-label="Manage projects"
                                      sx={{ color: '#7d8590', '&:hover': { color: '#e6edf3' } }}
                                    />
                                  }
                                />
                              </div>
                              {selectedProjects.length > 0 ? (
                                <div className="space-y-1">
                                  {selectedProjects.map(p => (
                                    <div key={p} className="flex items-center gap-2 text-sm text-[#e6edf3]">
                                      <div className="w-3 h-3 bg-[#6e7681] rounded-sm" />
                                      {p}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <Text sx={{ fontSize: '12px', color: '#7d8590' }}>None yet</Text>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Footer Buttons */}
                        <div className="mt-8 flex justify-end gap-2 border-t border-white/10 pt-4">
                          <Button variant="default" onClick={() => setShowForm(false)}>
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            type="submit"
                            disabled={isSubmitting || !content.trim() || (!replyingTo && !title.trim())}
                            sx={{
                              backgroundColor: '#238636',
                              color: 'white',
                              '&:hover:not(:disabled)': { backgroundColor: '#2ea043' }
                            }}
                          >
                            {isSubmitting ? copy.feedback.submitting : replyingTo ? copy.feedback.submitReply : copy.feedback.submitIssue}
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>}

          {/* Login/Avatar - Inside Primer for proper button styling */}
          <div className="feedback-mobile-auth-row flex items-center justify-end mb-4">
            {!user ? (
              <button type="button" onClick={() => openAuthModal('login')} className="feedback-sign-in-btn" style={getSignInButtonStyle(isLightTheme)}>
                <PersonIcon size={16} />
                {copy.feedback.signIn}
              </button>
            ) : (
              <ActionMenu>
                <ActionMenu.Button
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: 'none',
                  }}
                >
                  <Avatar
                    src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                    alt={user.name}
                    size={28}
                  />
                  <Text className="text-sm font-medium text-[var(--fgColor-default)]">{user.name}</Text>
                </ActionMenu.Button>
                <ActionMenu.Overlay width="small">
                  <div className="min-w-[220px] overflow-hidden rounded-xl border border-[var(--borderColor-muted)] bg-[var(--bgColor-canvas-overlay)] shadow-xl">
                    <div className="flex items-center gap-3 border-b border-[var(--borderColor-muted)] px-4 py-3">
                      <Avatar
                        src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                        alt={user.name}
                        size={32}
                      />
                      <div className="min-w-0">
                        <div className="text-xs text-[var(--fgColor-muted)]">{copy.feedback.signedInAs}</div>
                        <div className="truncate text-sm font-semibold text-[var(--fgColor-default)]">{user.name}</div>
                      </div>
                    </div>

                    <ActionList selectionVariant="none">
                      <ActionList.Item variant="danger" onSelect={logout}>
                        <ActionList.LeadingVisual>
                          <SignOutIcon size={16} />
                        </ActionList.LeadingVisual>
                        {copy.feedback.signOut}
                      </ActionList.Item>
                    </ActionList>
                  </div>
                </ActionMenu.Overlay>
              </ActionMenu>
            )}
          </div>

          {/* Issues Container - GitHub Style */}
          <div className="feedback-issues-shell flex flex-col min-h-0">
            {/* GitHub-Style Search Bar - Outside the bordered table like real GitHub */}
            <div className="feedback-mobile-searchbar" style={{ padding: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {/* Search Input */}
              <div className="feedback-mobile-search-input flex-1 relative">
                <TextInput
                  ref={searchInputRef}
                  leadingVisual={SearchIcon}
                  className="feedback-search-input w-full"
                  sx={{
                    ...chrome.searchInputSx,
                    color: isLightTheme ? '#1f2328' : undefined,
                    bg: isLightTheme ? '#f6f8fa' : undefined,
                    borderColor: isLightTheme ? '#d0d7de' : undefined,
                    '& input': {
                      color: isLightTheme ? '#1f2328 !important' : undefined,
                      WebkitTextFillColor: isLightTheme ? '#1f2328 !important' : undefined,
                      backgroundColor: isLightTheme ? '#f6f8fa !important' : undefined,
                    },
                    '& input::placeholder': {
                      color: isLightTheme ? '#656d76 !important' : undefined,
                    },
                  }}
                  style={{
                    borderRadius: '6px',
                    border: isLightTheme ? '1px solid #d0d7de' : undefined,
                    backgroundColor: isLightTheme ? '#f6f8fa' : 'var(--bgColor-canvas-inset)',
                    color: isLightTheme ? '#1f2328' : undefined,
                  }}
                  trailingAction={
                    searchInputValue && searchInputValue !== 'is:open' ? (
                      <TextInput.Action
                        onClick={() => {
                          handleSearchInput('is:open');
                        }}
                        icon={XIcon}
                        aria-label="Clear"
                      />
                    ) : undefined
                  }
                  value={searchInputValue}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onFocus={() => {
                    syncSearchSuggestions(searchInputValue, true);
                  }}
                  onBlur={() => {
                    if (suggestionBaseValue !== null) {
                      setSearchInputValue(suggestionBaseValue);
                      setSuggestionBaseValue(null);
                    }
                    setShowSearchSuggestions(false);
                    setSelectedSuggestionIndex(-1);
                  }}
                  onKeyDown={(e) => {
                    const isVerticalSuggestionNav = e.key === 'ArrowDown' || e.key === 'ArrowUp';
                    const canNavigateSuggestions = isVerticalSuggestionNav && searchSuggestions.length > 0;

                    if (canNavigateSuggestions) {
                      e.preventDefault();
                      setShowSearchSuggestions(true);
                    }

                    if ((!showSearchSuggestions && !canNavigateSuggestions) || searchSuggestions.length === 0) return;

                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      previewSearchSuggestion(
                        selectedSuggestionIndex < searchSuggestions.length - 1
                          ? selectedSuggestionIndex + 1
                          : searchSuggestions.length - 1
                      );
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      previewSearchSuggestion(selectedSuggestionIndex > 0 ? selectedSuggestionIndex - 1 : -1);
                    } else if (e.key === 'Enter' || e.key === 'Tab') {
                      if (selectedSuggestionIndex >= 0) {
                        e.preventDefault();
                        applySearchSuggestion(searchSuggestions[selectedSuggestionIndex]);
                      }
                    } else if (e.key === 'Escape') {
                      if (suggestionBaseValue !== null) {
                        setSearchInputValue(suggestionBaseValue);
                        setSuggestionBaseValue(null);
                      }
                      setShowSearchSuggestions(false);
                      setSelectedSuggestionIndex(-1);
                    } else if (
                      suggestionBaseValue !== null &&
                      ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace', 'Delete'].includes(e.key)
                    ) {
                      handleSearchInput(searchInputValue);
                    }
                  }}
                  placeholder="is:issue label:bug"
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
                    <ActionList selectionVariant="single">
                      {searchSuggestions.map((suggestion, idx) => {
                        const isSelected = idx === selectedSuggestionIndex;
                        return (
                          <ActionList.Item
                            key={suggestion}
                            selected={isSelected}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() => previewSearchSuggestion(idx)}
                            onSelect={() => applySearchSuggestion(suggestion)}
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
                className="feedback-mobile-search-cta"
                onClick={() => {
                  setReplyingTo(null);
                  setTitle('');
                  setContent('');
                  setFormTab('write');
                  setSelectedLabels(['feedback']);
                  setSelectedProjects([]);
                  setSelectedAssigneeId(undefined);
                  setShowForm(true);
                }}
                sx={{
                  backgroundColor: '#238636',
                  color: 'white',
                  border: '1px solid rgba(240, 246, 252, 0.1)',
                  '&:hover': {
                    backgroundColor: '#2ea043',
                  },
                  '&:active': {
                    backgroundColor: '#238636',
                  }
                }}
              >
                {copy.feedback.newIssue}
              </Button>
            </div>

            {/* Bordered Issue Table - starts with filter header like GitHub */}
            <div className="feedback-issues-frame" style={{ borderRadius: '6px', overflow: 'visible', border: `1px solid ${chrome.border}`, backgroundColor: chrome.frameBg, display: 'flex', flexDirection: 'column', flex: '1 1 0', minHeight: 0 }}>

            {/* Filter Toolbar - GitHub Grey Header */}
            <div
              className="feedback-mobile-toolbar"
              style={{
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                backgroundColor: chrome.toolbarBg,
                borderBottom: `1px solid ${chrome.border}`,
                position: 'relative',
                zIndex: 5,
              }}
            >
              {/* Selection Checkbox */}
              <div className="flex items-center mr-4">
                {filteredComments.length > 0 && (
                  <Checkbox
                     checked={selectedIssues.size > 0 && selectedIssues.size === filteredComments.length}
                     indeterminate={selectedIssues.size > 0 && selectedIssues.size < filteredComments.length}
                     onChange={toggleSelectAll}
                     aria-label={copy.feedback.selectAllIssues}
                     sx={{ width: '14px', height: '14px' }}
                  />
                )}
              </div>

              {/* Left: Open/Closed Counts or Selected Count */}
              {selectedIssues.size > 0 ? (
                <div className="flex-1 flex items-center">
                  <Text sx={{ fontSize: '14px', fontWeight: 600, color: chrome.text }}>
                    {selectedIssues.size} {copy.feedback.selected}
                  </Text>
                  <div className="flex items-center gap-4 ml-6">
                    <button 
                      onClick={() => handleBulkStatusUpdate('open')} 
                      className={`text-[14px] bg-transparent border-none cursor-pointer flex items-center gap-1 ${isLightTheme ? 'text-slate-600 hover:text-[#0969da]' : 'text-[#7d8590] hover:text-[#58a6ff]'}`}
                    >
                      {copy.feedback.markOpen}
                    </button>
                    <button 
                      onClick={() => handleBulkStatusUpdate('closed')} 
                      className={`text-[14px] bg-transparent border-none cursor-pointer flex items-center gap-1 ${isLightTheme ? 'text-slate-600 hover:text-[#0969da]' : 'text-[#7d8590] hover:text-[#58a6ff]'}`}
                    >
                      {copy.feedback.markClosed}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="feedback-mobile-toolbar-main flex-1 min-w-0">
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
                          className={`flex items-center gap-1.5 px-2 py-1 text-sm transition-colors border-none bg-transparent cursor-pointer ${
                            parsedQuery.status === 'open'
                              ? `font-semibold ${isLightTheme ? 'text-slate-900' : 'text-[#e6edf3]'}`
                              : `${isLightTheme ? 'text-slate-500 hover:text-slate-900' : 'text-[#8b949e] hover:text-[#e6edf3]'}`
                          }`}
                        >
                          <IssueOpenedIcon size={16} sx={{ color: parsedQuery.status === 'open' ? '#3fb950' : '#8b949e' }} />
                          <span>{comments.filter((c) => c.status === 'open').length} {copy.feedback.openCount}</span>
                        </button>
                        <button
                          onClick={() => {
                            if (parsedQuery.status === 'closed') {
                              updateQuery(buildQueryString({ ...parsedQuery, status: undefined }));
                            } else {
                              updateQuery(buildQueryString({ ...parsedQuery, status: 'closed' }));
                            }
                          }}
                          className={`flex items-center gap-1.5 px-2 py-1 text-sm transition-colors border-none bg-transparent cursor-pointer ${
                            parsedQuery.status === 'closed'
                              ? `font-semibold ${isLightTheme ? 'text-slate-900' : 'text-[#e6edf3]'}`
                              : `${isLightTheme ? 'text-slate-500 hover:text-slate-900' : 'text-[#8b949e] hover:text-[#e6edf3]'}`
                          }`}
                        >
                          <IssueClosedIcon size={16} sx={{ color: parsedQuery.status === 'closed' ? '#a371f7' : '#8b949e' }} />
                          <span>{comments.filter((c) => c.status === 'closed').length} {copy.feedback.closedCount}</span>
                        </button>
                      </div>
                    </div>

                    {/* Filter Dropdowns */}
                    <div className={`feedback-mobile-filters flex items-center gap-4 text-sm ${isLightTheme ? 'text-slate-600' : 'text-[#7d8590]'}`}>
                      {/* Author */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Anchor>
                              <button
                                type="button"
                                className="feedback-filter-trigger"
                                style={getFilterTriggerStyle(isLightTheme, (parsedQuery.authors?.length ?? 0) > 0)}
                              >
                                {copy.feedback.author}
                                <TriangleDownIcon size={12} />
                              </button>
                            </ActionMenu.Anchor>
                            <ActionMenu.Overlay data-feedback-theme={isLightTheme ? 'light' : 'dark'} className="feedback-filter-overlay" width={isMobileViewport ? 'small' : 'medium'} sx={{ ...chrome.menuOverlaySx, maxWidth: 'calc(100vw - 24px)', p: 0 }}>
                              <div className="feedback-menu-surface flex flex-col" data-feedback-theme={isLightTheme ? 'light' : 'dark'} style={{ backgroundColor: chrome.frameBg, color: chrome.text }}>
                                <div className="px-3 py-2 border-b" style={{ borderColor: chrome.border, backgroundColor: chrome.toolbarBg }}>
                                  <div className="mb-2 text-xs font-bold" style={{ color: chrome.text }}>{copy.feedback.filterByAuthor}</div>
                                  <TextInput
                                    placeholder={copy.feedback.filterAuthors}
                                    aria-label={copy.feedback.filterAuthors}
                                    block
                                    className="feedback-overlay-input"
                                    sx={chrome.overlayInputSx}
                                    onChange={(e) => setAuthorFilter(e.target.value)}
                                    value={authorFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueAuthors()
                                    .filter(a => a.toLowerCase().includes(authorFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>{copy.feedback.noAuthorsFound}</ActionList.Item>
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
                            <ActionMenu.Anchor>
                              <button
                                type="button"
                                className="feedback-filter-trigger"
                                style={getFilterTriggerStyle(isLightTheme, (parsedQuery.labels?.length ?? 0) > 0)}
                              >
                                {copy.feedback.label}
                                <TriangleDownIcon size={12} />
                              </button>
                            </ActionMenu.Anchor>
                            <ActionMenu.Overlay data-feedback-theme={isLightTheme ? 'light' : 'dark'} className="feedback-filter-overlay" width={isMobileViewport ? 'small' : 'medium'} sx={{ ...chrome.menuOverlaySx, maxWidth: 'calc(100vw - 24px)', p: 0 }}>
                              <div className="feedback-menu-surface flex flex-col" data-feedback-theme={isLightTheme ? 'light' : 'dark'} style={{ backgroundColor: chrome.frameBg, color: chrome.text }}>
                                <div className="px-3 py-2 border-b" style={{ borderColor: chrome.border, backgroundColor: chrome.toolbarBg }}>
                                  <div className="mb-2 text-xs font-bold" style={{ color: chrome.text }}>{copy.feedback.filterByLabel}</div>
                                  <TextInput
                                    placeholder="Filter labels"
                                    aria-label="Filter labels"
                                    block
                                    className="feedback-overlay-input"
                                    sx={chrome.overlayInputSx}
                                    onChange={(e) => setLabelFilter(e.target.value)}
                                    value={labelFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueLabels()
                                    .filter(l => l.toLowerCase().includes(labelFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>{copy.feedback.noLabelsFound}</ActionList.Item>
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
                            <ActionMenu.Anchor>
                              <button
                                type="button"
                                className="feedback-filter-trigger"
                                style={getFilterTriggerStyle(isLightTheme, (parsedQuery.projects?.length ?? 0) > 0)}
                              >
                                {copy.feedback.projects}
                                <TriangleDownIcon size={12} />
                              </button>
                            </ActionMenu.Anchor>
                            <ActionMenu.Overlay data-feedback-theme={isLightTheme ? 'light' : 'dark'} className="feedback-filter-overlay" width={isMobileViewport ? 'small' : 'medium'} sx={{ ...chrome.menuOverlaySx, maxWidth: 'calc(100vw - 24px)', p: 0 }}>
                              <div className="feedback-menu-surface flex flex-col" data-feedback-theme={isLightTheme ? 'light' : 'dark'} style={{ backgroundColor: chrome.frameBg, color: chrome.text }}>
                                <div className="px-3 py-2 border-b" style={{ borderColor: chrome.border, backgroundColor: chrome.toolbarBg }}>
                                  <div className="mb-2 text-xs font-bold" style={{ color: chrome.text }}>{copy.feedback.filterByProject}</div>
                                  <TextInput
                                    placeholder="Filter projects"
                                    aria-label="Filter projects"
                                    block
                                    className="feedback-overlay-input"
                                    sx={chrome.overlayInputSx}
                                    onChange={(e) => setProjectFilter(e.target.value)}
                                    value={projectFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {getUniqueProjects()
                                    .filter(p => p.toLowerCase().includes(projectFilter.toLowerCase()))
                                    .length === 0 ? (
                                    <ActionList.Item disabled>{copy.feedback.noProjectsFound}</ActionList.Item>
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

                      {/* Assignee */}
                      <div className="relative">
                          <ActionMenu>
                            <ActionMenu.Anchor>
                              <button
                                type="button"
                                className="feedback-filter-trigger"
                                style={getFilterTriggerStyle(isLightTheme, (parsedQuery.assignees?.length ?? 0) > 0)}
                              >
                                {copy.feedback.assignee}
                                <TriangleDownIcon size={12} />
                              </button>
                            </ActionMenu.Anchor>
                            <ActionMenu.Overlay data-feedback-theme={isLightTheme ? 'light' : 'dark'} className="feedback-filter-overlay" width={isMobileViewport ? 'small' : 'medium'} sx={{ ...chrome.menuOverlaySx, maxWidth: 'calc(100vw - 24px)', p: 0 }}>
                              <div className="feedback-menu-surface flex flex-col" data-feedback-theme={isLightTheme ? 'light' : 'dark'} style={{ backgroundColor: chrome.frameBg, color: chrome.text }}>
                                <div className="px-3 py-2 border-b" style={{ borderColor: chrome.border, backgroundColor: chrome.toolbarBg }}>
                                  <div className="mb-2 text-xs font-bold" style={{ color: chrome.text }}>{copy.feedback.filterByAssignee}</div>
                                  <TextInput
                                    placeholder="Filter users"
                                    aria-label="Filter users"
                                    block
                                    className="feedback-overlay-input"
                                    sx={chrome.overlayInputSx}
                                    onChange={(e) => setAssigneeFilter(e.target.value)}
                                    value={assigneeFilter}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <ActionList selectionVariant="multiple">
                                  {[OWNER_ASSIGNEE.name, ...comments
                                    .map((c) => c.assignee?.name)
                                    .filter(Boolean)
                                    .filter((v, i, a) => a.indexOf(v) === i)]
                                    .filter((name) => (name as string).toLowerCase().includes(assigneeFilter.toLowerCase()))
                                    .sort()
                                    .length === 0 ? (
                                    <ActionList.Item disabled>{copy.feedback.noAssigneesFound}</ActionList.Item>
                                  ) : (
                                    [OWNER_ASSIGNEE, ...comments
                                      .map((c) => c.assignee)
                                      .filter((assignee): assignee is NonNullable<typeof assignee> => Boolean(assignee?.name))
                                      .filter((v, i, a) => a.findIndex(item => item.name === v.name) === i)]
                                      .filter((assignee, index, list) => list.findIndex(item => item.name === assignee.name) === index)
                                      .filter((assignee) => assignee.name.toLowerCase().includes(assigneeFilter.toLowerCase()))
                                      .sort((a, b) => a.name.localeCompare(b.name))
                                      .map((assignee) => (
                                        <ActionList.Item
                                          key={assignee.name}
                                          selected={parsedQuery.assignees?.includes(assignee.name)}
                                          onSelect={() => {
                                            const assigneeName = assignee.name;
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
                                            <Avatar src={assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee.name)}&background=random`} alt={assignee.name} />
                                          </ActionList.LeadingVisual>
                                          {assignee.name}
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
                            <ActionMenu.Anchor>
                              <button type="button" className="feedback-filter-trigger" style={getSortTriggerStyle(isLightTheme)}>
                                {copy.feedback.sort}
                                <TriangleDownIcon size={12} />
                              </button>
                            </ActionMenu.Anchor>
                            <ActionMenu.Overlay data-feedback-theme={isLightTheme ? 'light' : 'dark'} className="feedback-filter-overlay" width={isMobileViewport ? 'small' : 'medium'} sx={{ ...chrome.menuOverlaySx, maxWidth: 'calc(100vw - 24px)', p: 0 }}>
                              <div className="feedback-menu-surface" data-feedback-theme={isLightTheme ? 'light' : 'dark'} style={{ backgroundColor: chrome.frameBg, color: chrome.text }}>
                              <ActionList>
                                <ActionList.Item selected={sortBy === 'created' && sortOrder === 'desc'} onSelect={() => { setSortBy('created'); setSortOrder('desc'); }}>
                                  {copy.feedback.sortNewest}
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'created' && sortOrder === 'asc'} onSelect={() => { setSortBy('created'); setSortOrder('asc'); }}>
                                  {copy.feedback.sortOldest}
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'comments' && sortOrder === 'desc'} onSelect={() => { setSortBy('comments'); setSortOrder('desc'); }}>
                                  {copy.feedback.sortMostCommented}
                                </ActionList.Item>
                                <ActionList.Item selected={sortBy === 'updated' && sortOrder === 'desc'} onSelect={() => { setSortBy('updated'); setSortOrder('desc'); }}>
                                  {copy.feedback.sortRecentlyUpdated}
                                </ActionList.Item>
                              </ActionList>
                              </div>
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
            <div className="feedback-issues-scroll flex-1 overflow-y-auto">
              {filteredComments.length === 0 ? (
                /* No Results View - GitHub Style */
                <div className="flex flex-col items-center py-16 px-8 text-center" style={{ backgroundColor: 'var(--bgColor-canvas-default)' }}>
                <SearchIcon size={48} className="text-[#484f58] mb-4" />
                <Heading as="h3" className="text-2xl mb-2 text-[var(--fgColor-default)]">{copy.feedback.noResults}</Heading>
                <Text sx={{ color: chrome.muted, display: 'block', mb: 6 }}>
                  {copy.feedback.noResultsHint}
                </Text>
                <Button
                  onClick={() => {
                    handleSearchInput('');
                    setQueryString('');
                  }}
                  variant="default"
                  sx={isLightTheme ? { color: '#1f2328', bg: '#f6f8fa', border: '1px solid #d0d7de' } : undefined}
                >
                  {copy.feedback.clearSearch}
                </Button>
              </div>
            ) : (
              <div style={{ backgroundColor: 'var(--bgColor-canvas-default)' }}>
                  {displayedComments.map((comment) => (
                    <CommentCard
                      key={comment.id}
                      comment={comment}
                      formatDate={formatDate}
                      onClick={(nextIssue) => {
                        if (Date.now() < modalCloseGuardUntilRef.current) {
                          return;
                        }
                        setSelectedIssue(nextIssue);
                      }}
                      isSelected={selectedIssues.has(comment.id)}
                      onSelectChange={(checked) => {
                         const newSelected = new Set(selectedIssues);
                         if (checked) newSelected.add(comment.id);
                         else newSelected.delete(comment.id);
                         setSelectedIssues(newSelected);
                      }}
                      chrome={chrome}
                    />
                  ))}
                
                {/* Intersection Observer Target for Infinite Scroll */}
                {hasMoreComments && (
                  <div ref={loadMoreRef} className="py-4 text-center">
                    {isLoadingMore && (
                      <Text className="text-sm text-[var(--fgColor-muted)]">
                        {copy.feedback.loadingMore}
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
                onClose={closeSelectedIssueModal}
                onAddComment={handleModalComment}
                onUpdateStatus={(status) => handleUpdateStatus(selectedIssue.id, status as CommentStatus)}
                onUpdateIssue={(title, content, label, project, assigneeId) => handleUpdateIssue(selectedIssue.id, title, content, label, project, assigneeId)}
                onUpdateComment={handleUpdateComment}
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
    </>
  );
}

interface CreateIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
  title: string;
  setTitle: (value: string) => void;
  content: string;
  setContent: (value: string) => void;
  formTab: 'write' | 'preview';
  setFormTab: (tab: 'write' | 'preview') => void;
  selectedLabels: CommentLabel[];
  setSelectedLabels: (labels: CommentLabel[]) => void;
  selectedProjects: string[];
  setSelectedProjects: (projects: string[]) => void;
  selectedAssigneeId?: string;
  setSelectedAssigneeId: (assigneeId: string | undefined) => void;
  comments: Comment[];
}

function CreateIssueModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  title,
  setTitle,
  content,
  setContent,
  formTab,
  setFormTab,
  selectedLabels,
  setSelectedLabels,
  selectedProjects,
  setSelectedProjects,
  selectedAssigneeId,
  setSelectedAssigneeId,
  comments,
}: CreateIssueModalProps) {
  const { locale, copy } = useSiteLocale();
  const { isLightTheme } = useThemeMode();
  const chrome = getFeedbackChrome(isLightTheme);
  const f = copy.feedback;
  const projectsData = getProjectsData(locale);
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');

  if (!isOpen || typeof document === 'undefined') return null;

  const selectedAssignee = selectedAssigneeId === OWNER_ASSIGNEE.id ? OWNER_ASSIGNEE : undefined;
  const availableAssignees = [OWNER_ASSIGNEE].filter((assignee) =>
    assignee.name.toLowerCase().includes(assigneeFilter.toLowerCase())
  );
  const availableProjects = projectsData.filter((project) =>
    project.title.toLowerCase().includes(projectFilter.toLowerCase())
  );

  return createPortal(
    <IssueThemeShell>
    <AnimatePresence>
      <div className="fixed inset-0 z-[100]">
        <div
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          onMouseDown={(e) => {
            e.preventDefault();
            onClose();
          }}
        />
        <div className="relative flex h-full items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="feedback-modal-card flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-[32px]"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="feedback-modal-header z-10 flex-shrink-0 px-8 pb-0 pt-6">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <Heading
                    as="h2"
                    sx={{
                      fontSize: '32px',
                      fontWeight: 400,
                      color: chrome.text,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span className="font-semibold">{f.createIssue}</span>
                    <span className="font-light" style={{ color: chrome.muted }}>{f.draft}</span>
                  </Heading>
                  <Text sx={{ mt: 2, color: chrome.muted, fontSize: '14px', display: 'block' }}>
                    {f.createIssueHint}
                  </Text>
                </div>
                <IconButton
                  icon={XIcon}
                  aria-label="Close"
                  variant="invisible"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onClose();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  sx={{
                    color: chrome.muted,
                    width: 40,
                    height: 40,
                    borderRadius: '9999px',
                    backgroundColor: isLightTheme ? 'rgba(15,23,42,0.04)' : 'rgba(255,255,255,0.02)',
                    '&:hover': {
                      color: chrome.text,
                      backgroundColor: isLightTheme ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)',
                    },
                  }}
                />
              </div>
            </div>

            <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 overflow-y-auto">
                <div className="flex min-h-full flex-col lg:flex-row">
                  <div className="max-w-full flex-1 border-r border-[#30363d] px-4 py-4 lg:max-w-[75%] lg:pl-10 lg:pr-6 lg:py-6">
                    <div className="space-y-5">
                      <TextInput
                        block
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={f.titleLabel}
                        aria-label={f.titleLabel}
                        required
                        sx={{
                          fontSize: '24px',
                          fontWeight: 600,
                          backgroundColor: isLightTheme ? '#ffffff' : '#010409',
                          borderColor: chrome.border,
                          color: chrome.text,
                          padding: '8px 12px',
                          '&:focus-within': {
                            borderColor: '#1f6feb',
                            boxShadow: '0 0 0 3px rgba(31, 111, 235, 0.3)',
                          },
                        }}
                      />

                      <MarkdownEditor
                        value={content}
                        onChange={setContent}
                        placeholder={f.bodyPlaceholder}
                        minHeight="360px"
                      />

                      <div className="flex items-center gap-1.5 px-1 text-[12px] text-[#7d8590]">
                        <SmileyIcon size={14} />
                        <span>{f.markdownSupported}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full space-y-6 px-8 py-6 lg:w-80">
                    <div className="border-b border-[#30363d] pb-4">
                      <div className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#7d8590]">{f.publishing}</div>
                      <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-sm text-[#9da7b3]">
                        {f.openDefault}
                      </div>
                    </div>

                    <div className="border-b border-[#30363d] pb-4 [&>div]:w-full">
                      <ActionMenu>
                        <div className="group mb-2 flex items-center gap-2">
                          <ActionMenu.Anchor>
                            <button type="button" className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">{f.assignees}</button>
                          </ActionMenu.Anchor>
                          <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                            <ActionMenu.Anchor>
                              <button type="button" className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                {selectedAssignee ? selectedAssignee.name : f.edit}
                              </button>
                            </ActionMenu.Anchor>
                          </div>
                        </div>
                        <ActionMenu.Anchor>
                          <button type="button" className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                            {selectedAssignee ? (
                              <>
                                <Avatar src={selectedAssignee.avatarUrl} size={20} />
                                <span className="text-sm font-semibold text-[#e6edf3]">{selectedAssignee.name}</span>
                              </>
                            ) : (
                              <span className="text-sm text-[#7d8590]">{f.noAssignee}</span>
                            )}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <div className="border-b border-[#30363d] bg-[#161b22] p-2">
                            <TextInput aria-label={f.filterPeople} placeholder={f.filterPeople} block onChange={(e) => setAssigneeFilter(e.target.value)} autoFocus size="small" />
                          </div>
                          <ActionList selectionVariant="single">
                            <ActionList.Item selected={!selectedAssigneeId} onSelect={() => setSelectedAssigneeId(undefined)}>
                              {f.clearAssignees}
                            </ActionList.Item>
                            {availableAssignees.map((assignee) => (
                              <ActionList.Item key={assignee.id} selected={selectedAssigneeId === assignee.id} onSelect={() => setSelectedAssigneeId(assignee.id)}>
                                <ActionList.LeadingVisual><Avatar src={assignee.avatarUrl} size={20} /></ActionList.LeadingVisual>
                                {assignee.name}
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    </div>

                    <div className="border-b border-[#30363d] pb-4 [&>div]:w-full">
                      <ActionMenu>
                        <div className="group mb-2 flex items-center gap-2">
                          <ActionMenu.Anchor>
                            <button type="button" className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">{f.labels}</button>
                          </ActionMenu.Anchor>
                          <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                            <ActionMenu.Anchor>
                              <button type="button" className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                {selectedLabels.length ? `${selectedLabels.length} ${f.selected}` : f.edit}
                              </button>
                            </ActionMenu.Anchor>
                            
                          </div>
                        </div>
                        <ActionMenu.Anchor>
                          <button type="button" className="mt-2 flex min-h-11 w-full flex-wrap gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                            {selectedLabels.length ? selectedLabels.map((label) => (
                              <LabelBadge key={label} label={label} size="small" />
                            )) : (
                              <span className="text-sm text-[#7d8590]">{f.noneYet}</span>
                            )}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <div className="border-b border-[#30363d] bg-[#161b22] p-2">
                            <TextInput aria-label={f.filterLabels} placeholder={f.filterLabels} block onChange={(e) => setLabelFilter(e.target.value)} autoFocus size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {(Object.keys(LABEL_CONFIG) as CommentLabel[])
                              .filter((label) => label.includes(labelFilter.toLowerCase()))
                              .map((label) => (
                                <ActionList.Item
                                  key={label}
                                  selected={selectedLabels.includes(label)}
                                  onSelect={() => {
                                    setSelectedLabels(
                                      selectedLabels.includes(label)
                                        ? selectedLabels.filter((current) => current !== label)
                                        : [...selectedLabels, label]
                                    );
                                  }}
                                >
                                  <ActionList.LeadingVisual>
                                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: getLabelHexColor(label) }} />
                                  </ActionList.LeadingVisual>
                                  {label}
                                </ActionList.Item>
                              ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    </div>

                    <div className="border-b border-[#30363d] pb-4 [&>div]:w-full">
                      <ActionMenu>
                        <div className="group mb-2 flex items-center gap-2">
                          <ActionMenu.Anchor>
                            <button type="button" className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">{f.projects}</button>
                          </ActionMenu.Anchor>
                          <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                            <ActionMenu.Anchor>
                              <button type="button" className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                {selectedProjects.length ? f.linkedCount.replace('{count}', String(selectedProjects.length)) : f.edit}
                              </button>
                            </ActionMenu.Anchor>
                            
                          </div>
                        </div>
                        <ActionMenu.Anchor>
                          <button type="button" className="mt-2 flex min-h-11 w-full flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                            {selectedProjects.length ? selectedProjects.map((project) => (
                              <div key={project} className="flex items-center gap-2 text-sm text-[#e6edf3]">
                                <div className="h-3 w-3 rounded-sm bg-[#6e7681]" />
                                {project}
                              </div>
                            )) : (
                              <span className="text-sm text-[#7d8590]">{f.noneYet}</span>
                            )}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <div className="border-b border-[#30363d] bg-[#161b22] p-2">
                            <TextInput aria-label={f.filterProjects} placeholder={f.filterProjects} block onChange={(e) => setProjectFilter(e.target.value)} autoFocus size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {availableProjects.map((project) => (
                              <ActionList.Item
                                key={project.id}
                                selected={selectedProjects.includes(project.id)}
                                onSelect={() => {
                                  setSelectedProjects(
                                    selectedProjects.includes(project.id)
                                      ? selectedProjects.filter((current) => current !== project.id)
                                      : [...selectedProjects, project.id]
                                  );
                                }}
                              >
                                <ActionList.LeadingVisual><div className="h-3 w-3 rounded-sm bg-[#6e7681]" /></ActionList.LeadingVisual>
                                {project.title}
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 px-8 py-4">
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="default" onMouseDown={(e) => e.stopPropagation()} onClick={onClose}>
                    {f.cancel}
                  </Button>
                  <Button
                    variant="primary"
                    type="submit"
                    disabled={isSubmitting || !content.trim() || !title.trim()}
                    sx={{
                      backgroundColor: '#238636',
                      color: 'white',
                      '&:hover:not(:disabled)': { backgroundColor: '#2ea043' }
                    }}
                  >
                    {isSubmitting ? f.submitting : f.submitIssue}
                  </Button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
    </IssueThemeShell>,
    document.body
  );
}

interface CommentCardProps {
  comment: Comment;
  formatDate: (date: string) => string;
  onClick: (comment: Comment) => void;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  chrome: FeedbackChrome;
}

function CommentCard({
  comment,
  formatDate,
  onClick,
  isSelected = false,
  onSelectChange,
  chrome,
}) {
  const isOpen = comment.status === 'open';
  const authoredByAdmin = isAdminAuthor(comment);

  const stripMarkdown = (text) => {
    if (!text) return '';
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/#{1,6}\s/g, '')
      .trim();
  };

  const getDisplayTitle = () => {
    if (comment.title) {
      return stripMarkdown(comment.title);
    }
    const lines = comment.content.split('\n');
    const titleLine = lines[0] || 'Untitled Issue';
    return stripMarkdown(titleLine.replace(/^Title:\s*/i, '')).slice(0, 100);
  };

  const getLabelStyle = (label) => {
    const baseColors = {
      bug: '#da3633',
      enhancement: '#1a7f37',
      feedback: '#0969da',
      question: '#bf8700',
      suggestion: '#8250df',
      feature: '#1a7f37',
    };
    
    const color = baseColors[label.toLowerCase()] || '#6e7681';
    
    return {
      bg: `${color}15`,
      text: color,
      border: `${color}40`,
    };
  };

  return (
    <div
      className="transition-colors duration-150 relative"
      style={{
        backgroundColor: isSelected ? chrome.rowSelected : chrome.rowBg,
        borderBottom: `1px solid ${chrome.border}`,
      }}
      onMouseEnter={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = chrome.rowHover;
      }}
      onMouseLeave={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = chrome.rowBg;
      }}
    >
      <div className="feedback-mobile-card-row flex gap-4 px-4 py-[12px] items-start">
        {/* Checkbox */}
        <div className="flex-shrink-0 h-[22px] flex items-center">
          <input
            type="checkbox"
            className="cursor-pointer appearance-none w-[14px] h-[14px] m-0 border border-[#7d8590] rounded-[3px] checked:bg-[#58a6ff] checked:border-[#58a6ff]"
            checked={isSelected}
            onChange={(e) => onSelectChange?.(e.target.checked)}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Status Icon */}
        <div className="flex-shrink-0 h-[22px] flex items-center">
          {isOpen ? (
            <CircleDot size={16} color="#3fb950" />
          ) : (
            <CheckCircle2 size={16} color="#a371f7" />
          )}
        </div>

        {/* Issue Content */}
        <div className="flex-1 min-w-0">
          
          {/* ALIGNMENT FIX: Flattened flex container and normalized heights */}
          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            
            {comment.isPinned && (
              <span className="flex items-center shrink-0 text-[#7d8590]">
                <Pin size={14} className="fill-current" />
              </span>
            )}
            
            <button
              onClick={() => onClick(comment)}
              className="feedback-mobile-card-title bg-transparent border-none cursor-pointer p-0 text-left text-[16px] font-semibold transition-colors hover:text-[#58a6ff] leading-snug break-words"
              style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif', color: chrome.text }}
            >
              {getDisplayTitle()}
            </button>

            {authoredByAdmin && (
              <span className="flex items-center px-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.1em] border border-cyan-400/20 bg-cyan-400/10 text-cyan-300 h-[22px] leading-none">
                Admin
              </span>
            )}

            {/* Removed the nested div and put tags directly in parent to wrap cleanly alongside text */}
            {comment.labels && comment.labels.map((label) => {
              const style = getLabelStyle(label);
              return (
                <span
                  key={label}
                  className="flex items-center px-2.5 rounded-full text-[12px] font-medium border h-[22px] leading-none"
                  style={{
                    backgroundColor: style.bg,
                    color: style.text,
                    borderColor: style.border,
                  }}
                >
                  {label}
                </span>
              );
            })}
          </div>

          {/* Metadata */}
          <div className="feedback-mobile-meta flex items-center justify-between flex-wrap mt-1">
            <div className="feedback-mobile-meta-main flex items-center gap-1.5 text-[12px] text-[#7d8590]">
              <span>#{comment.id}</span>
              <span>opened {formatDate(comment.createdAt)} by</span>
              <span className="flex items-center gap-1 hover:text-[#58a6ff] cursor-pointer">
                <span className="font-medium">{comment.authorName}</span>
              </span>

              {comment.projects && comment.projects.length > 0 && (
                 <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-[#30363d]">
                    <div className="w-3 h-3 bg-[#6e7681] rounded-sm flex-shrink-0" />
                    <span className="truncate max-w-[150px]">{comment.projects.length === 1 ? comment.projects[0] : comment.projects.join(', ').substring(2)}</span>
                 </div>
              )}
            </div>

            {/* Comment Count & Reactions */}
            <div className="feedback-mobile-meta-side flex items-center gap-3 flex-shrink-0 text-[12px] text-[#7d8590]">
              {comment.reactions && comment.reactions.length > 0 && (
                <div className="flex items-center gap-1.5">
                   <div className="flex -space-x-1">
                      {Array.from(new Set(comment.reactions.map(r => r.emoji))).slice(0, 3).map((emoji, i) => (
                         <span key={i} className="inline-block">{emoji}</span>
                      ))}
                   </div>
                   <span>{comment.reactions.length}</span>
                </div>
              )}

              {comment.replies && comment.replies.length > 0 && (
                <div className="flex items-center gap-1 hover:text-[#58a6ff] cursor-pointer">
                  <MessageSquare size={14} />
                  <span>{comment.replies.length}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FeedbackSection;
