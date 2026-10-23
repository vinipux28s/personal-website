import { recordExploration } from '../../../../lib/exploration';
/**
 * IssueListPage - Full-page GitHub Issues list view
 * Pixel-perfect recreation of GitHub's /issues page with dark theme (dark_tritanopia)
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  Avatar,
  TextInput,
  ActionMenu,
  ActionList,
  Checkbox,
} from '@primer/react';
import {
  SearchIcon,
  XIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  TriangleDownIcon,
  CommentIcon,
  PinIcon,
  TagIcon,
  MilestoneIcon,
} from '@primer/octicons-react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../../../../context/AuthContext';
import { useGuestbookHub } from '../../../../api/guestbookHub';
import { apiConfig } from '../../../../api/config';
import { RepoHeader } from '../components/RepoHeader';
import { OWNER_ASSIGNEE, normalizeComments } from '../../../../types/guestbook';
import type { CommentStatus, UpdateStatusRequest } from '../../../../types/guestbook';
import '../github-dark-theme.css';
import { IssueThemeShell } from '../IssueThemeShell';

// ─── Query Parsing ───────────────────────────────────────────────────────────
interface ParsedQuery {
  status?: 'open' | 'closed';
  authors: string[];
  labels: string[];
  projects: string[];
  assignees: string[];
  searchText: string;
}

const parseQuery = (query: string): ParsedQuery => {
  const result: ParsedQuery = { authors: [], labels: [], projects: [], assignees: [], searchText: '' };
  const parts = query.split(/\s+/);
  const searchParts: string[] = [];
  parts.forEach(part => {
    if (part.startsWith('is:')) {
      const status = part.substring(3);
      if (status === 'open' || status === 'closed') result.status = status;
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

// ─── Label Colors ────────────────────────────────────────────────────────────
const getLabelColor = (label: string): string => {
  const colors: Record<string, string> = {
    bug: '#d73a4a', suggestion: '#a371f7', feedback: '#0969da',
    question: '#d4a72c', feature: '#238636',
  };
  return colors[label.toLowerCase()] || '#6e7681';
};

const getLabelStyle = (label: string) => {
  const color = getLabelColor(label);
  return { bg: `${color}15`, text: color, border: `${color}40` };
};

// ─── Main Component ──────────────────────────────────────────────────────────
export function IssueListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token } = useAuth();

  // Query state
  const initialQuery = searchParams.get('q') || 'is:open';
  useEffect(() => { recordExploration('issues.visit', true); }, []);
  const [queryString, setQueryString] = useState(initialQuery);
  const [parsedQuery, setParsedQuery] = useState<ParsedQuery>(parseQuery(initialQuery));
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Selection state
  const [selectedIssues, setSelectedIssues] = useState<Set<number>>(new Set());

  // Sort state
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'comments' | 'reactions'>('created');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter dropdown search
  const [authorFilter, setAuthorFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  // Suggestions
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  // Infinite scroll
  const [visibleCount, setVisibleCount] = useState(25);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Data
  const { comments, setComments } = useGuestbookHub({ autoConnect: true });

  // ─── Effect: Load comments ────────────────────────────────────────────────
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments`);
        if (response.ok) setComments(normalizeComments(await response.json()));
      } catch (error) {
        console.error('Failed to load comments:', error);
      }
    };
    loadComments();
  }, [setComments]);

  // ─── Query Management ────────────────────────────────────────────────────
  const updateQuery = useCallback((newQuery: string) => {
    setQueryString(newQuery);
    setParsedQuery(parseQuery(newQuery));
    setSearchParams({ q: newQuery });
    if (newQuery.trim()) recordExploration(newQuery.includes(':') ? 'issues.filter' : 'issues.search');
  }, [setSearchParams]);

  const handleSearchInput = (value: string) => {
    setQueryString(value);
    if (value.trim()) {
      const suggestions = generateSearchSuggestions(value);
      setSearchSuggestions(suggestions);
      setShowSearchSuggestions(suggestions.length > 0);
    } else {
      setShowSearchSuggestions(false);
    }
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => updateQuery(value), 300);
  };

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const getUniqueAuthors = () => Array.from(new Set(comments.map(c => c.authorName).filter(Boolean))).sort();
  const getUniqueLabels = () => {
    const labels = new Set<string>();
    comments.forEach(c => (c.labels || []).forEach(l => labels.add(l)));
    return Array.from(labels).sort();
  };
  const getUniqueProjects = () => Array.from(new Set(comments.flatMap(c => c.projects || []))).sort();
  const getUniqueAssignees = () =>
    [OWNER_ASSIGNEE, ...comments.map(c => c.assignee).filter((assignee): assignee is NonNullable<typeof assignee> => Boolean(assignee?.name))]
      .filter((assignee, index, arr) => arr.findIndex(item => item.name === assignee.name) === index)
      .sort((a, b) => a.name.localeCompare(b.name));

  const generateSearchSuggestions = (query: string) => {
    const suggestions: string[] = [];
    const lastWord = query.split(/\s+/).pop()?.toLowerCase() || '';
    if (lastWord.includes(':')) {
      const [key, value] = lastWord.split(':');
      if (key === 'author') getUniqueAuthors().filter(a => a.toLowerCase().includes(value)).slice(0, 5).forEach(a => suggestions.push(`author:${a}`));
      else if (key === 'label') getUniqueLabels().filter(l => l.toLowerCase().includes(value)).slice(0, 5).forEach(l => suggestions.push(`label:${l}`));
      else if (key === 'project') getUniqueProjects().filter(p => p.toLowerCase().includes(value)).slice(0, 5).forEach(p => suggestions.push(`project:${p}`));
      else if (key === 'assignee') getUniqueAssignees().filter(a => a.name.toLowerCase().includes(value)).slice(0, 5).forEach(a => suggestions.push(`assignee:${a.name}`));
      else if (key === 'is') ['open', 'closed'].filter(s => s.startsWith(value)).forEach(s => suggestions.push(`is:${s}`));
    } else if (lastWord.length > 0) {
      if ('author'.startsWith(lastWord)) suggestions.push('author:');
      if ('label'.startsWith(lastWord)) suggestions.push('label:');
      if ('project'.startsWith(lastWord)) suggestions.push('project:');
      if ('assignee'.startsWith(lastWord)) suggestions.push('assignee:');
      if ('is'.startsWith(lastWord)) suggestions.push('is:');
    }
    return suggestions.slice(0, 5);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const stripMarkdown = (text: string): string => {
    return text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/`(.*?)`/g, '$1').replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/#{1,6}\s/g, '').trim();
  };

  // ─── Bulk Operations ──────────────────────────────────────────────────────
  const toggleSelectAll = () => {
    if (selectedIssues.size === filteredComments.length) {
      setSelectedIssues(new Set());
    } else {
      setSelectedIssues(new Set(filteredComments.map(c => c.id)));
    }
  };

  const handleBulkStatusUpdate = async (status: CommentStatus) => {
    const issueIds = Array.from(selectedIssues);
    try {
      for (const issueId of issueIds) {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issueId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ status } as UpdateStatusRequest),
        });
        if (!response.ok) throw new Error(`Failed to update issue ${issueId}`);
      }
      const commentsResponse = await fetch(`${apiConfig.baseUrl}/api/comments`);
      if (commentsResponse.ok) setComments(await commentsResponse.json());
      setSelectedIssues(new Set());
      toast.success(`Updated ${issueIds.length} issue${issueIds.length > 1 ? 's' : ''}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update issues');
    }
  };

  // ─── Filtering & Sorting ──────────────────────────────────────────────────
  const filteredComments = comments
    .filter(c => {
      if (parsedQuery.status === 'open' && c.status !== 'open') return false;
      if (parsedQuery.status === 'closed' && c.status !== 'closed') return false;
      if (parsedQuery.labels.length > 0) {
        const commentLabels = (c.labels || []).map(l => l.toLowerCase());
        if (!parsedQuery.labels.some(label => commentLabels.includes(label))) return false;
      }
      if (parsedQuery.authors.length > 0) {
        if (!parsedQuery.authors.some(a => c.authorName.toLowerCase().includes(a))) return false;
      }
      if (parsedQuery.assignees.length > 0) {
        const assigneeName = c.assignee?.name?.toLowerCase() || '';
        if (!parsedQuery.assignees.some(a => assigneeName.includes(a))) return false;
      }
      if (parsedQuery.projects.length > 0) {
        const commentProjects = (c.projects || []).map(p => p.toLowerCase());
        if (!parsedQuery.projects.some(p => commentProjects.includes(p))) return false;
      }
      if (parsedQuery.searchText) {
        const searchTerms = parsedQuery.searchText.toLowerCase().split(/\s+/);
        const haystack = `${c.title || ''} ${c.content} ${c.authorName}`.toLowerCase();
        if (!searchTerms.every(term => haystack.includes(term))) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      let cmp = 0;
      switch (sortBy) {
        case 'created': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
        case 'updated': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
        case 'comments': cmp = (a.replies?.length || 0) - (b.replies?.length || 0); break;
        case 'reactions': cmp = (a.reactions?.length || 0) - (b.reactions?.length || 0); break;
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });

  const displayedComments = filteredComments.slice(0, visibleCount);
  const hasMoreComments = filteredComments.length > visibleCount;

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoadingMore && visibleCount < filteredComments.length) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + 25, filteredComments.length));
            setIsLoadingMore(false);
          }, 300);
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => { if (loadMoreRef.current) observer.unobserve(loadMoreRef.current); };
  }, [visibleCount, filteredComments.length, isLoadingMore]);

  useEffect(() => { setVisibleCount(25); }, [queryString, sortBy, sortOrder]);

  const openCount = comments.filter(c => c.status === 'open').length;
  const closedCount = comments.filter(c => c.status === 'closed').length;

  return (
    <IssueThemeShell>
        <div style={{ minHeight: '100vh' }}>
          {/* Repository Header */}
          <RepoHeader activeTab="issues" issueCount={openCount} />

          {/* Main Content */}
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px 32px' }}>

            {/* Top Bar: Search + New Issue */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>

              {/* Labels & Milestones Quick Links */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0', marginRight: '8px' }}>
                <button
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 16px',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--fgColor-muted)',
                    backgroundColor: 'var(--bgColor-canvas-subtle)',
                    border: '1px solid var(--borderColor-default)',
                    borderRadius: '6px 0 0 6px',
                    cursor: 'pointer',
                  }}
                >
                  <TagIcon size={16} />
                  Labels
                </button>
                <button
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 16px',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--fgColor-muted)',
                    backgroundColor: 'var(--bgColor-canvas-subtle)',
                    border: '1px solid var(--borderColor-default)',
                    borderLeft: 'none',
                    borderRadius: '0 6px 6px 0',
                    cursor: 'pointer',
                  }}
                >
                  <MilestoneIcon size={16} />
                  Milestones
                </button>
              </div>

              {/* Search Input */}
              <div style={{ flex: 1, position: 'relative' }}>
                <TextInput
                  ref={searchInputRef}
                  leadingVisual={SearchIcon}
                  value={queryString}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onFocus={() => showSearchSuggestions && setShowSearchSuggestions(true)}
                  onKeyDown={(e) => {
                    if (!showSearchSuggestions || searchSuggestions.length === 0) return;
                    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedSuggestionIndex(prev => prev < searchSuggestions.length - 1 ? prev + 1 : 0); }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : searchSuggestions.length - 1); }
                    else if (e.key === 'Enter' && selectedSuggestionIndex >= 0) {
                      e.preventDefault();
                      const words = queryString.split(/\s+/); words.pop(); words.push(searchSuggestions[selectedSuggestionIndex]);
                      handleSearchInput(words.join(' ') + ' '); setShowSearchSuggestions(false);
                    }
                    else if (e.key === 'Escape') setShowSearchSuggestions(false);
                  }}
                  trailingAction={
                    queryString && queryString !== 'is:open' ? (
                      <TextInput.Action onClick={() => { handleSearchInput('is:open'); }} icon={XIcon} aria-label="Clear" />
                    ) : undefined
                  }
                  placeholder="is:issue is:open"
                  style={{ width: '100%', backgroundColor: 'var(--bgColor-canvas-inset)', borderColor: 'var(--borderColor-default)' }}
                />

                {/* Suggestions Dropdown */}
                <AnimatePresence>
                  {showSearchSuggestions && searchSuggestions.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      style={{
                        position: 'absolute', top: '100%', marginTop: '4px',
                        left: 0, right: 0, zIndex: 50,
                        backgroundColor: 'var(--bgColor-canvas-default)',
                        border: '1px solid var(--borderColor-muted)',
                        borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                        overflow: 'hidden',
                      }}
                    >
                      <ActionList>
                        {searchSuggestions.map((suggestion, idx) => (
                          <ActionList.Item
                            key={suggestion}
                            active={idx === selectedSuggestionIndex}
                            onSelect={() => {
                              const words = queryString.split(/\s+/); words.pop(); words.push(suggestion);
                              handleSearchInput(words.join(' ') + ' '); setShowSearchSuggestions(false);
                            }}
                          >{suggestion}</ActionList.Item>
                        ))}
                      </ActionList>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* New Issue Button */}
              <button
                onClick={() => navigate('/issues/new')}
                style={{
                  backgroundColor: '#238636', color: 'white',
                  border: '1px solid rgba(240, 246, 252, 0.1)',
                  fontWeight: 600, whiteSpace: 'nowrap',
                  padding: '5px 16px', borderRadius: '6px',
                  fontSize: '14px', cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2ea043'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#238636'; }}
              >
                New issue
              </button>
            </div>

            {/* Issue Table */}
            <div style={{
              borderRadius: '6px', overflow: 'hidden',
              border: '1px solid var(--borderColor-default)',
              backgroundColor: 'var(--bgColor-canvas-default)',
            }}>

              {/* ── Header Row ─────────────────────────────────────────── */}
              <div style={{
                padding: '12px 16px',
                display: 'flex', alignItems: 'center',
                backgroundColor: 'var(--bgColor-canvas-subtle)',
                borderBottom: '1px solid var(--borderColor-default)',
              }}>
                {/* Checkbox */}
                <div style={{ marginRight: '16px', display: 'flex', alignItems: 'center' }}>
                  {filteredComments.length > 0 && (
                    <Checkbox
                      checked={selectedIssues.size > 0 && selectedIssues.size === filteredComments.length}
                      indeterminate={selectedIssues.size > 0 && selectedIssues.size < filteredComments.length}
                      onChange={toggleSelectAll}
                      aria-label="Select all issues"
                    />
                  )}
                </div>

                {/* Bulk Actions or Tab Buttons */}
                {selectedIssues.size > 0 ? (
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--fgColor-default)' }}>
                      {selectedIssues.size} selected
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginLeft: '24px' }}>
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px' }}>
                          Mark as
                        </ActionMenu.Button>
                        <ActionMenu.Overlay>
                          <ActionList>
                            <ActionList.Item onSelect={() => handleBulkStatusUpdate('open')}>
                              <ActionList.LeadingVisual><IssueOpenedIcon size={16} /></ActionList.LeadingVisual>
                              Open
                            </ActionList.Item>
                            <ActionList.Item onSelect={() => handleBulkStatusUpdate('closed')}>
                              <ActionList.LeadingVisual><IssueClosedIcon size={16} /></ActionList.LeadingVisual>
                              Closed
                            </ActionList.Item>
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    </div>
                  </div>
                ) : (
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {/* Open/Closed Tabs */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <button
                        onClick={() => updateQuery(buildQueryString({ ...parsedQuery, status: 'open' }))}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '0', border: 'none', background: 'none', cursor: 'pointer',
                          fontSize: '14px',
                          color: parsedQuery.status === 'open' ? 'var(--fgColor-default)' : 'var(--fgColor-muted)',
                          fontWeight: parsedQuery.status === 'open' ? 600 : 400,
                        }}
                      >
                        <IssueOpenedIcon size={16} fill={parsedQuery.status === 'open' ? '#3fb950' : undefined} />
                        {openCount} Open
                      </button>
                      <button
                        onClick={() => updateQuery(buildQueryString({ ...parsedQuery, status: 'closed' }))}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '0', border: 'none', background: 'none', cursor: 'pointer',
                          fontSize: '14px',
                          color: parsedQuery.status === 'closed' ? 'var(--fgColor-default)' : 'var(--fgColor-muted)',
                          fontWeight: parsedQuery.status === 'closed' ? 600 : 400,
                        }}
                      >
                        <IssueClosedIcon size={16} fill={parsedQuery.status === 'closed' ? '#a371f7' : undefined} />
                        {closedCount} Closed
                      </button>
                    </div>

                    {/* Filter Dropdowns */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      {/* Author */}
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px', fontWeight: 400 }}>
                          Author <TriangleDownIcon size={12} />
                        </ActionMenu.Button>
                        <ActionMenu.Overlay width="medium">
                          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--fgColor-default)', display: 'block', marginBottom: '8px' }}>Filter by author</span>
                            <TextInput placeholder="Filter users" block onChange={(e) => setAuthorFilter(e.target.value)} value={authorFilter} size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {getUniqueAuthors().filter(a => a.toLowerCase().includes(authorFilter.toLowerCase())).map(author => (
                              <ActionList.Item
                                key={author}
                                selected={parsedQuery.authors.includes(author)}
                                onSelect={() => {
                                  const has = parsedQuery.authors.includes(author);
                                  const newAuthors = has ? parsedQuery.authors.filter(a => a !== author) : [...parsedQuery.authors, author];
                                  updateQuery(buildQueryString({ ...parsedQuery, authors: newAuthors }));
                                }}
                              >
                                <ActionList.LeadingVisual>
                                  <Avatar src={`https://ui-avatars.com/api/?name=${encodeURIComponent(author)}&background=random`} size={20} />
                                </ActionList.LeadingVisual>
                                {author}
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>

                      {/* Label */}
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px', fontWeight: 400 }}>
                          Label <TriangleDownIcon size={12} />
                        </ActionMenu.Button>
                        <ActionMenu.Overlay width="medium">
                          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--fgColor-default)', display: 'block', marginBottom: '8px' }}>Filter by label</span>
                            <TextInput placeholder="Filter labels" block onChange={(e) => setLabelFilter(e.target.value)} value={labelFilter} size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {getUniqueLabels().filter(l => l.toLowerCase().includes(labelFilter.toLowerCase())).map(label => (
                              <ActionList.Item
                                key={label}
                                selected={parsedQuery.labels.includes(label)}
                                onSelect={() => {
                                  const has = parsedQuery.labels.includes(label);
                                  const newLabels = has ? parsedQuery.labels.filter(l => l !== label) : [...parsedQuery.labels, label];
                                  updateQuery(buildQueryString({ ...parsedQuery, labels: newLabels }));
                                }}
                              >
                                <ActionList.LeadingVisual>
                                  <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: getLabelColor(label) }} />
                                </ActionList.LeadingVisual>
                                {label}
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>

                      {/* Projects */}
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px', fontWeight: 400 }}>
                          Projects <TriangleDownIcon size={12} />
                        </ActionMenu.Button>
                        <ActionMenu.Overlay width="medium">
                          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--fgColor-default)', display: 'block', marginBottom: '8px' }}>Filter by project</span>
                            <TextInput placeholder="Filter projects" block onChange={(e) => setProjectFilter(e.target.value)} value={projectFilter} size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {getUniqueProjects().filter(p => p.toLowerCase().includes(projectFilter.toLowerCase())).map(project => (
                              <ActionList.Item
                                key={project}
                                selected={parsedQuery.projects.includes(project)}
                                onSelect={() => {
                                  const has = parsedQuery.projects.includes(project);
                                  const newProjects = has ? parsedQuery.projects.filter(p => p !== project) : [...parsedQuery.projects, project];
                                  updateQuery(buildQueryString({ ...parsedQuery, projects: newProjects }));
                                }}
                              >{project}</ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>

                      {/* Assignee */}
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px', fontWeight: 400 }}>
                          Assignee <TriangleDownIcon size={12} />
                        </ActionMenu.Button>
                        <ActionMenu.Overlay width="medium">
                          <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--fgColor-default)', display: 'block', marginBottom: '8px' }}>Filter by who's assigned</span>
                            <TextInput placeholder="Filter users" block onChange={(e) => setAssigneeFilter(e.target.value)} value={assigneeFilter} size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            {getUniqueAssignees()
                              .filter(a => a.name.toLowerCase().includes(assigneeFilter.toLowerCase()))
                              .sort((a, b) => a.name.localeCompare(b.name))
                              .map(assignee => (
                                <ActionList.Item
                                  key={assignee.name}
                                  selected={parsedQuery.assignees.includes(assignee.name)}
                                  onSelect={() => {
                                    const has = parsedQuery.assignees.includes(assignee.name);
                                    const newAssignees = has ? parsedQuery.assignees.filter(a => a !== assignee.name) : [...parsedQuery.assignees, assignee.name];
                                    updateQuery(buildQueryString({ ...parsedQuery, assignees: newAssignees }));
                                  }}
                                >
                                  <ActionList.LeadingVisual>
                                    <Avatar src={assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee.name)}&background=random`} size={20} />
                                  </ActionList.LeadingVisual>
                                  {assignee.name}
                                </ActionList.Item>
                              ))
                            }
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>

                      {/* Sort */}
                      <ActionMenu>
                        <ActionMenu.Button variant="invisible" style={{ color: 'var(--fgColor-muted)', fontSize: '14px', fontWeight: 400 }}>
                          Sort <TriangleDownIcon size={12} />
                        </ActionMenu.Button>
                        <ActionMenu.Overlay width="medium">
                          <ActionList>
                            <ActionList.Item selected={sortBy === 'created' && sortOrder === 'desc'} onSelect={() => { recordExploration('issues.sort'); setSortBy('created'); setSortOrder('desc'); }}>Newest</ActionList.Item>
                            <ActionList.Item selected={sortBy === 'created' && sortOrder === 'asc'} onSelect={() => { recordExploration('issues.sort'); setSortBy('created'); setSortOrder('asc'); }}>Oldest</ActionList.Item>
                            <ActionList.Item selected={sortBy === 'comments' && sortOrder === 'desc'} onSelect={() => { recordExploration('issues.sort'); setSortBy('comments'); setSortOrder('desc'); }}>Most commented</ActionList.Item>
                            <ActionList.Item selected={sortBy === 'updated' && sortOrder === 'desc'} onSelect={() => { recordExploration('issues.sort'); setSortBy('updated'); setSortOrder('desc'); }}>Recently updated</ActionList.Item>
                            <ActionList.Item selected={sortBy === 'reactions' && sortOrder === 'desc'} onSelect={() => { recordExploration('issues.sort'); setSortBy('reactions'); setSortOrder('desc'); }}>Most reactions</ActionList.Item>
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Issue Rows ──────────────────────────────────────────── */}
              {filteredComments.length === 0 ? (
                <div style={{ padding: '64px 32px', textAlign: 'center' }}>
                  <SearchIcon size={48} fill="#484f58" />
                  <h3 style={{ fontSize: '24px', marginTop: '16px', marginBottom: '8px', color: 'var(--fgColor-default)' }}>
                    No results matched your search.
                  </h3>
                  <span style={{ color: 'var(--fgColor-muted)', display: 'block', marginBottom: '24px' }}>
                    You could search all of GitHub or try an advanced search.
                  </span>
                  <Button variant="default" onClick={() => handleSearchInput('is:open')}>
                    Clear current search query, filters, and sorts
                  </Button>
                </div>
              ) : (
                <>
                  {displayedComments.map(comment => {
                    const isOpen = comment.status === 'open';
                    const isSelected = selectedIssues.has(comment.id);
                    const title = comment.title ? stripMarkdown(comment.title) : stripMarkdown(comment.content.split('\n')[0] || 'Untitled Issue').slice(0, 100);

                    return (
                      <div
                        key={comment.id}
                        style={{
                          borderBottom: '1px solid var(--borderColor-default)',
                          backgroundColor: isSelected ? 'var(--bgColor-canvas-subtle)' : 'var(--bgColor-canvas-default)',
                          transition: 'background-color 0.1s',
                        }}
                        onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-subtle)'; }}
                        onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bgColor-canvas-default)'; }}
                      >
                        <div style={{ display: 'flex', gap: '12px', padding: '8px 16px', alignItems: 'flex-start' }}>
                          {/* Checkbox */}
                          <div style={{ flexShrink: 0, paddingTop: '4px' }}>
                            <Checkbox
                              checked={isSelected}
                              onChange={(e) => {
                                const next = new Set(selectedIssues);
                                e.target.checked ? next.add(comment.id) : next.delete(comment.id);
                                setSelectedIssues(next);
                              }}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>

                          {/* Status Icon */}
                          <div style={{ flexShrink: 0, paddingTop: '4px' }}>
                            {isOpen ? (
                              <IssueOpenedIcon size={16} fill="#3fb950" />
                            ) : (
                              <IssueClosedIcon size={16} fill="#a371f7" />
                            )}
                          </div>

                          {/* Content */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            {/* Title Row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                              <button
                                onClick={() => navigate(`/issues/${comment.id}`)}
                                style={{
                                  fontSize: '16px', fontWeight: 600, color: 'var(--fgColor-default)',
                                  background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left',
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-default)'; }}
                              >
                                {comment.isPinned && <span style={{ marginRight: '6px', verticalAlign: 'text-bottom', display: 'inline-block' }}><PinIcon size={14} fill="#7d8590" /></span>}
                                {title}
                              </button>

                              {/* Labels */}
                              {comment.labels?.map(label => {
                                const style = getLabelStyle(label);
                                return (
                                  <span
                                    key={label}
                                    style={{
                                      display: 'inline-flex', alignItems: 'center',
                                      padding: '0 7px', borderRadius: '2em',
                                      fontSize: '12px', fontWeight: 500, lineHeight: '18px',
                                      backgroundColor: style.bg, color: style.text,
                                      border: `1px solid ${style.border}`,
                                      cursor: 'pointer',
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!parsedQuery.labels.includes(label)) {
                                        updateQuery(buildQueryString({ ...parsedQuery, labels: [...parsedQuery.labels, label] }));
                                      }
                                    }}
                                  >
                                    {label}
                                  </span>
                                );
                              })}
                            </div>

                            {/* Metadata Row */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
                                <span>#{comment.id}</span>
                                <span>opened {formatDate(comment.createdAt)} by</span>
                                <span style={{ cursor: 'pointer' }}
                                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                                >
                                  {comment.authorName}
                                </span>
                              </div>

                              {/* Right-side: Reactions & Comments */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
                                {comment.assignee && (
                                  <Avatar src={comment.assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.assignee.name)}&background=random`} size={20} />
                                )}
                                {comment.reactions && comment.reactions.length > 0 && (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {Array.from(new Set(comment.reactions.map(r => r.emoji))).slice(0, 3).map((emoji, i) => (
                                      <span key={i}>{emoji}</span>
                                    ))}
                                    {comment.reactions.length}
                                  </span>
                                )}
                                {comment.replies && comment.replies.length > 0 && (
                                  <span
                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                                  >
                                    <CommentIcon size={16} />
                                    {comment.replies.length}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Load More (Infinite Scroll) */}
                  {hasMoreComments && (
                    <div ref={loadMoreRef} style={{ padding: '16px', textAlign: 'center' }}>
                      {isLoadingMore && (
                        <span style={{ fontSize: '14px', color: 'var(--fgColor-muted)' }}>Loading more issues...</span>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* ProTip */}
            <div style={{ marginTop: '16px', padding: '0', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
              <strong>ProTip!</strong> Type <code style={{ backgroundColor: 'var(--bgColor-canvas-subtle)', padding: '2px 6px', borderRadius: '4px', fontSize: '11px' }}>g i</code> on any issue or pull request to go back to the issue listing page.
            </div>
          </div>
        </div>
    </IssueThemeShell>
  );
}
