import { IssueShareButton } from '../IssueShareButton';
import { recordExploration } from '../../../../lib/exploration';
/**
 * IssueDetailPage - Full-page GitHub issue detail view
 * Pixel-perfect recreation of GitHub's /issues/:id page
 * Features: timeline, comments, sidebar, markdown, reactions, status actions
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  Button,
  IconButton,
  Avatar,
  ActionMenu,
  ActionList,
  TextInput,
  StateLabel,
  Timeline,
  UnderlineNav,
} from '@primer/react';
import {
  IssueOpenedIcon,
  IssueClosedIcon,
  SmileyIcon,
  KebabHorizontalIcon,
  PencilIcon,
  TrashIcon,
  PinIcon,
  GearIcon,
} from '@primer/octicons-react';
import { toast } from 'sonner';
import { useAuth } from '../../../../context/AuthContext';
import { useGuestbookHub } from '../../../../api/guestbookHub';
import { apiConfig } from '../../../../api/config';
import { RepoHeader } from '../components/RepoHeader';
import { MarkdownEditor } from '../MarkdownEditor';
import { IssueMarkdown } from '../IssueMarkdown';
import { LABEL_CONFIG, OWNER_ASSIGNEE, normalizeComments } from '../../../../types/guestbook';
import type { Comment, CommentLabel, CommentStatus } from '../../../../types/guestbook';
import '../github-dark-theme.css';
import { IssueThemeShell } from '../IssueThemeShell';
import { canManageComment, isAdminAuthor } from '../admin-utils';
import { OwnerBadge } from '../components/OwnerBadge';
import { projectsData } from '../../projects/ProjectSlider';
import { mergeCommentCollection, mergeCommentState } from '../comment-state';

// ─── Emoji Picker ────────────────────────────────────────────────────────────
const REACTION_EMOJIS = ['👍', '👎', '😄', '🎉', '😕', '❤️', '🚀', '👀'];

// ─── Main Component ──────────────────────────────────────────────────────────
export function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { comments, setComments } = useGuestbookHub({ autoConnect: true });

  const [issue, setIssue] = useState<Comment | null>(null);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentTab, setCommentTab] = useState<'write' | 'preview'>('write');

  // Editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editingBodyCommentId, setEditingBodyCommentId] = useState<number | null>(null);
  const [editBodyContent, setEditBodyContent] = useState('');

  // Sidebar
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');

  const applyMergedIssue = (incoming: Partial<Comment> & Pick<Comment, 'id'>) => {
    setIssue((current) => mergeCommentState(current ?? issue ?? undefined, incoming));
    setComments((currentComments) => mergeCommentCollection(currentComments, incoming));
  };

  // ─── Load Issue ───────────────────────────────────────────────────────────
  useEffect(() => {
    const loadComments = async () => {
      try {
        const response = await fetch(`${apiConfig.baseUrl}/api/comments`);
        if (response.ok) setComments(normalizeComments(await response.json()));
      } catch (error) {
        console.error('Failed to load:', error);
      }
    };
    loadComments();
  }, [setComments]);

  useEffect(() => {
    if (id && comments.length > 0) {
      const found = comments.find(c => c.id === parseInt(id));
      if (found) {
        setIssue(found);
        recordExploration('issues.detail', true);
        setEditTitle(found.title || found.content.split('\n')[0] || 'Untitled Issue');
      }
    }
  }, [id, comments]);

  if (!issue) {
    return (
      <IssueThemeShell>
          <div style={{ minHeight: '100vh' }}>
            <RepoHeader activeTab="issues" />
            <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '64px 32px', textAlign: 'center' }}>
              <span style={{ color: 'var(--fgColor-muted)', fontSize: '16px' }}>Loading issue...</span>
            </div>
          </div>
      </IssueThemeShell>
    );
  }

  const isOpen = issue.status === 'open';
  const issueAuthoredByAdmin = isAdminAuthor(issue);
  const canManageMetadata = canManageComment(user, issue);

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleUpdateTitle = async () => {
    if (editTitle === issue.title) { setIsEditingTitle(false); return; }
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: editTitle, content: issue.content, labels: issue.labels, projects: issue.projects, assigneeId: issue.assignee?.id }),
      });
      if (!response.ok) throw new Error('Failed to update title');
      applyMergedIssue(await response.json());
      setIsEditingTitle(false);
    recordExploration('community.manage');
    } catch { toast.error('Failed to update title'); }
  };

  const handleUpdateDescription = async (content: string) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: issue.title, content, labels: issue.labels, projects: issue.projects, assigneeId: issue.assignee?.id }),
      });
      if (!response.ok) throw new Error('Failed');
      applyMergedIssue(await response.json());
      setEditingBodyCommentId(null);
    recordExploration('community.manage');
    } catch { toast.error('Failed to update description'); }
  };

  const handleStatusUpdate = async (status: CommentStatus) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('Failed');
      const updatedIssue = await response.json();
      applyMergedIssue(updatedIssue);
    } catch { toast.error('Failed to update status'); }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || !user) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: '', content: newComment, labels: ['feedback'], parentId: issue.id }),
      });
      if (!response.ok) throw new Error('Failed');
      recordExploration('community.comment');
      setNewComment('');
      setCommentTab('write');
    } catch { toast.error('Failed to add comment'); }
    finally { setIsSubmitting(false); }
  };

  const handleReact = async (commentId: number, emoji: string) => {
    if (!user) { toast.error('Please sign in to react'); return; }
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ emoji }),
      });
      if (!response.ok) throw new Error('Failed');
    recordExploration('community.react');
    } catch { toast.error('Failed to add reaction'); }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('Delete this comment?')) return;
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed');
    recordExploration('community.manage');
    } catch { toast.error('Failed to delete'); }
  };

  const handleDeleteIssue = async () => {
    if (!confirm('Delete this issue?')) return;
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed');
      navigate('/issues');
    recordExploration('community.manage');
    } catch { toast.error('Failed to delete issue'); }
  };

  const handleTogglePin = async () => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}/pin`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed');
      applyMergedIssue(await response.json());
    } catch { toast.error('Failed to toggle pin'); }
  };

  const handleUpdateLabels = async (newLabels: CommentLabel[]) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: issue.title, content: issue.content, labels: newLabels, projects: issue.projects, assigneeId: issue.assignee?.id }),
      });
      if (!response.ok) throw new Error('Failed');
      applyMergedIssue(await response.json());
    } catch { toast.error('Failed to update labels'); }
  };

  const handleUpdateAssignee = async (assigneeId?: string) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: issue.title, content: issue.content, labels: issue.labels, projects: issue.projects, assigneeId: assigneeId ?? null, clearAssignee: assigneeId === undefined }),
      });
      if (!response.ok) throw new Error('Failed');
      applyMergedIssue(await response.json());
    } catch { toast.error('Failed to update assignee'); }
  };

  const handleUpdateProjects = async (projects: string[]) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/comments/${issue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: issue.title, content: issue.content, labels: issue.labels, projects, assigneeId: issue.assignee?.id }),
      });
      if (!response.ok) throw new Error('Failed');
      applyMergedIssue(await response.json());
    } catch { toast.error('Failed to update projects'); }
  };

  const openCount = comments.filter(c => c.status === 'open').length;

  return (
    <IssueThemeShell>
        <div style={{ minHeight: '100vh' }}>
          <RepoHeader activeTab="issues" issueCount={openCount} />

          {/* Content */}
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px clamp(16px, 3vw, 32px)' }}>

            <IssueShareButton id={issue.id} />
            {/* ─── Issue Title ────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
              <div style={{ flex: 1 }}>
                {isEditingTitle ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <TextInput
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleUpdateTitle(); if (e.key === 'Escape') setIsEditingTitle(false); }}
                      style={{ flex: 1, fontSize: '26px', fontWeight: 400, backgroundColor: 'var(--bgColor-canvas-inset)', borderColor: 'var(--borderColor-default)', color: 'var(--fgColor-default)', paddingLeft: '12px', paddingRight: '12px', paddingTop: '8px', paddingBottom: '8px' }}
                      autoFocus
                    />
                    <button onClick={handleUpdateTitle} style={{ backgroundColor: '#238636', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 16px', fontWeight: 500, fontSize: '14px', cursor: 'pointer' }}>Save</button>
                    <Button variant="default" onClick={() => setIsEditingTitle(false)}>Cancel</Button>
                  </div>
                ) : (
                  <h1 style={{ fontSize: '32px', fontWeight: 400, color: 'var(--fgColor-default)', margin: 0, lineHeight: 1.25, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif' }}>
                    <span style={{ fontWeight: 600 }}>{issue.title || 'Untitled Issue'}</span>
                    <span style={{ fontWeight: 300, color: 'var(--fgColor-muted)', marginLeft: '8px' }}>#{issue.id}</span>
                  </h1>
                )}
              </div>
              {!isEditingTitle && (user?.id === issue.user?.id || user?.isAdmin) && (
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button onClick={() => setIsEditingTitle(true)} style={{ backgroundColor: 'var(--bgColor-canvas-subtle)', border: '1px solid var(--borderColor-default)', borderRadius: '6px', padding: '3px 12px', fontSize: '12px', color: 'var(--fgColor-default)', cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button onClick={() => navigate('/issues/new')} style={{ backgroundColor: '#238636', color: 'white', border: 'none', borderRadius: '6px', padding: '3px 12px', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}>
                    New issue
                  </button>
                </div>
              )}
            </div>

            {/* ─── Status Line ────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingBottom: '16px', borderBottom: '1px solid var(--borderColor-default)', marginBottom: '16px' }}>
              <StateLabel
                status={isOpen ? 'issueOpened' : 'issueClosed'}
              >
                {isOpen ? <IssueOpenedIcon size={16} /> : <IssueClosedIcon size={16} />}
                <span style={{ marginLeft: '4px' }}>{isOpen ? 'Open' : 'Closed'}</span>
              </StateLabel>
              <span style={{ color: 'var(--fgColor-muted)', fontSize: '14px' }}>
                <span style={{ fontWeight: 600, color: 'var(--fgColor-default)' }}>{issue.authorName}</span>
                {issueAuthoredByAdmin && <span className="ml-2"><OwnerBadge /></span>}
                {' '}opened this issue {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })} · {issue.replies?.length || 0} comment{(issue.replies?.length || 0) !== 1 ? 's' : ''}
              </span>
            </div>

            {/* ─── Two Column Layout ─────────────────────────────────── */}
            <div className="feedback-mobile-modal-body" style={{ display: 'flex', gap: '24px' }}>
              {/* Left Column: Timeline */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <Timeline>
                  {/* Original Issue Body */}
                  <Timeline.Item>
                    <Timeline.Badge style={{ background: 'transparent', border: 'none' }}>
                      <span style={{ border: '2px solid var(--borderColor-muted)', borderRadius: '50%', display: 'inline-block' }}>
                        <Avatar
                          src={issue.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(issue.authorName)}&background=random`}
                          size={40}
                        />
                      </span>
                    </Timeline.Badge>
                    <Timeline.Body style={{ flex: 1 }}>
                      <CommentCard
                        comment={issue}
                        isOriginalPost
                        onReact={handleReact}
                        onEdit={editingBodyCommentId === issue.id ? {
                          content: editBodyContent,
                          setContent: setEditBodyContent,
                          onSave: () => handleUpdateDescription(editBodyContent),
                          onCancel: () => setEditingBodyCommentId(null),
                        } : undefined}
                        onStartEdit={
                          canManageComment(user, issue)
                            ? () => { setEditingBodyCommentId(issue.id); setEditBodyContent(issue.content); }
                            : undefined
                        }
                        onDelete={
                          canManageComment(user, issue)
                            ? handleDeleteIssue
                            : undefined
                        }
                        onTogglePin={
                          (user && user.isAdmin) ? handleTogglePin : undefined
                        }
                        isPinned={issue.isPinned}
                      />
                    </Timeline.Body>
                  </Timeline.Item>

                  {/* Replies */}
                  {issue.replies?.map(reply => (
                    <Timeline.Item key={reply.id}>
                      <Timeline.Badge style={{ background: 'transparent', border: 'none' }}>
                        <span style={{ border: '2px solid var(--borderColor-muted)', borderRadius: '50%', display: 'inline-block' }}>
                          <Avatar
                            src={reply.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(reply.authorName)}&background=random`}
                            size={40}
                          />
                        </span>
                      </Timeline.Badge>
                      <Timeline.Body style={{ flex: 1 }}>
                        <CommentCard
                          comment={reply}
                          onReact={handleReact}
                          onDelete={
                            canManageComment(user, reply)
                              ? () => handleDeleteComment(reply.id)
                              : undefined
                          }
                        />
                      </Timeline.Body>
                    </Timeline.Item>
                  ))}

                  {/* ── New Comment Box ──────────────────────────── */}
                  <Timeline.Item>
                    <Timeline.Badge style={{ background: 'transparent', border: 'none' }}>
                      <span style={{ border: '2px solid var(--borderColor-muted)', borderRadius: '50%', display: 'inline-block' }}>
                        <Avatar
                          src={user?.avatarUrl || `https://ui-avatars.com/api/?name=Guest&background=random`}
                          size={40}
                        />
                      </span>
                    </Timeline.Badge>
                    <Timeline.Body style={{ flex: 1 }}>
                      <div style={{
                        border: '1px solid var(--borderColor-default)', borderRadius: '6px',
                        overflow: 'hidden', backgroundColor: 'var(--bgColor-canvas-default)',
                      }}>
                        {/* Write/Preview Tabs */}
                        <div style={{ borderBottom: '1px solid var(--borderColor-default)', backgroundColor: 'var(--bgColor-canvas-subtle)', padding: '0 4px' }}>
                          <div style={{ borderBottom: 'none' }}>
                          <UnderlineNav aria-label="Comment">
                            <UnderlineNav.Item
                              aria-current={commentTab === 'write' ? 'page' : undefined}
                              onSelect={() => setCommentTab('write')}
                            >Write</UnderlineNav.Item>
                            <UnderlineNav.Item
                              aria-current={commentTab === 'preview' ? 'page' : undefined}
                              onSelect={() => setCommentTab('preview')}
                            >Preview</UnderlineNav.Item>
                          </UnderlineNav>
                          </div>
                        </div>

                        <div style={{ padding: '8px' }}>
                          {commentTab === 'write' ? (
                            <MarkdownEditor
                              value={newComment}
                              onChange={setNewComment}
                              placeholder="Leave a comment"
                              minHeight="150px"
                              showTabs={false}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmitComment();
                              }}
                            />
                          ) : (
                            <IssueMarkdown
                              content={newComment}
                              className="p-4 min-h-[150px]"
                              emptyState={<span style={{ color: 'var(--fgColor-muted)', fontStyle: 'italic' }}>Nothing to preview</span>}
                            />
                          )}
                        </div>

                        {/* Action Footer */}
                        <div style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '8px 12px', borderTop: '1px solid var(--borderColor-default)',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--fgColor-muted)' }}>
                            <SmileyIcon size={14} />
                            <span>Styling with Markdown is supported</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {isOpen ? (
                              <button
                                onClick={() => {
                                  if (newComment.trim()) handleSubmitComment().then(() => handleStatusUpdate('closed'));
                                  else handleStatusUpdate('closed');
                                }}
                                style={{ backgroundColor: 'var(--bgColor-canvas-subtle)', border: '1px solid var(--borderColor-default)', color: 'var(--fgColor-default)', borderRadius: '6px', padding: '5px 16px', fontSize: '14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                              >
                                <IssueClosedIcon size={16} fill="#a371f7" />
                                <span style={{ marginLeft: '6px' }}>{newComment.trim() ? 'Close with comment' : 'Close issue'}</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  if (newComment.trim()) handleSubmitComment().then(() => handleStatusUpdate('open'));
                                  else handleStatusUpdate('open');
                                }}
                                style={{ backgroundColor: 'var(--bgColor-canvas-subtle)', border: '1px solid var(--borderColor-default)', color: 'var(--fgColor-default)', borderRadius: '6px', padding: '5px 16px', fontSize: '14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                              >
                                <IssueOpenedIcon size={16} fill="#3fb950" />
                                <span style={{ marginLeft: '6px' }}>{newComment.trim() ? 'Reopen with comment' : 'Reopen issue'}</span>
                              </button>
                            )}
                            <button
                              onClick={handleSubmitComment}
                              disabled={!newComment.trim() || isSubmitting || !user}
                              style={{ backgroundColor: '#238636', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 16px', fontWeight: 500, fontSize: '14px', cursor: 'pointer' }}
                            >
                              Comment
                            </button>
                          </div>
                        </div>
                      </div>
                    </Timeline.Body>
                  </Timeline.Item>
                </Timeline>
              </div>

              {/* Right Column: Sidebar */}
              <div style={{ width: '296px', flexShrink: 0 }}>
                {/* Assignees */}
                <SidebarSection title="Assignees">
                  {canManageMetadata ? <ActionMenu>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ActionMenu.Anchor>
                        <button className="text-xs font-semibold text-white/50 hover:text-white">Assignees</button>
                      </ActionMenu.Anchor>
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', whiteSpace: 'nowrap' }}>
                        <ActionMenu.Anchor>
                          <button className="text-xs font-medium text-white/50 hover:text-white">
                            {issue.assignee ? issue.assignee.name : 'Edit'}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Anchor>
                          <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage assignees" style={{ color: 'var(--fgColor-muted)' }} className="group-hover-visible" />
                        </ActionMenu.Anchor>
                      </div>
                    </div>
                    <ActionMenu.Anchor>
                      <button style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', width: '100%', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', background: 'rgba(255,255,255,0.03)', padding: '10px 12px', textAlign: 'left', cursor: 'pointer' }}>
                        {issue.assignee ? (
                          <>
                            <Avatar src={issue.assignee.avatarUrl} size={20} />
                            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--fgColor-default)' }}>{issue.assignee.name}</span>
                          </>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>No one assigned</span>
                        )}
                      </button>
                    </ActionMenu.Anchor>
                    <ActionMenu.Overlay width="small">
                      <div style={{ padding: '8px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                        <TextInput placeholder="Filter people" block size="small" onChange={(e) => setAssigneeFilter(e.target.value)} autoFocus />
                      </div>
                      <ActionList selectionVariant="multiple">
                        <ActionList.Item onSelect={() => handleUpdateAssignee(undefined)}>Clear assignees</ActionList.Item>
                        {OWNER_ASSIGNEE.name.toLowerCase().includes(assigneeFilter.toLowerCase()) && (
                          <ActionList.Item selected={issue.assignee?.id === OWNER_ASSIGNEE.id} onSelect={() => handleUpdateAssignee(OWNER_ASSIGNEE.id)}>
                            <ActionList.LeadingVisual><Avatar src={OWNER_ASSIGNEE.avatarUrl} size={20} /></ActionList.LeadingVisual>
                            {OWNER_ASSIGNEE.name}
                          </ActionList.Item>
                        )}
                      </ActionList>
                    </ActionMenu.Overlay>
                  </ActionMenu> : null}
                  {!canManageMetadata && (issue.assignee ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                      <Avatar src={issue.assignee.avatarUrl} size={20} />
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--fgColor-default)' }}>{issue.assignee.name}</span>
                    </div>
                  ) : (
                    <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>
                      No one—
                      <button
                        onClick={() => handleUpdateAssignee(OWNER_ASSIGNEE.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--fgColor-muted)', cursor: 'pointer', fontSize: '12px', padding: 0 }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                      >
                        assign yourself
                      </button>
                    </span>
                  ))}
                </SidebarSection>

                {/* Labels */}
                <SidebarSection title="Labels">
                  {canManageMetadata ? <ActionMenu>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ActionMenu.Anchor>
                        <button className="text-xs font-semibold text-white/50 hover:text-white">Labels</button>
                      </ActionMenu.Anchor>
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', whiteSpace: 'nowrap' }}>
                        <ActionMenu.Anchor>
                          <button className="text-xs font-medium text-white/50 hover:text-white">
                            {issue.labels?.length ? `${issue.labels.length} selected` : 'Edit'}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Anchor>
                          <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage labels" style={{ color: 'var(--fgColor-muted)' }} className="group-hover-visible" />
                        </ActionMenu.Anchor>
                      </div>
                    </div>
                    <ActionMenu.Overlay width="small">
                      <div style={{ padding: '8px', borderBottom: '1px solid var(--borderColor-muted)' }}>
                        <TextInput placeholder="Filter labels" block size="small" onChange={(e) => setLabelFilter(e.target.value)} autoFocus />
                      </div>
                      <ActionList selectionVariant="multiple">
                        {(Object.keys(LABEL_CONFIG) as CommentLabel[]).filter(l => l.includes(labelFilter.toLowerCase())).map(label => (
                          <ActionList.Item
                            key={label}
                            selected={issue.labels?.includes(label)}
                            onSelect={() => {
                              const newLabels = issue.labels?.includes(label)
                                ? issue.labels.filter(l => l !== label)
                                : [...(issue.labels || []), label];
                              handleUpdateLabels(newLabels);
                            }}
                          >
                            <ActionList.LeadingVisual>
                              <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: LABEL_CONFIG[label]?.color?.includes('#') ? LABEL_CONFIG[label].color : '#6e7681' }} />
                            </ActionList.LeadingVisual>
                            {label}
                          </ActionList.Item>
                        ))}
                      </ActionList>
                    </ActionMenu.Overlay>
                  </ActionMenu> : null}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                    {issue.labels?.length ? issue.labels.map(label => {
                      const color = getLabelHexColor(label);
                      return (
                        <span key={label} style={{
                          padding: '0 7px', borderRadius: '2em', fontSize: '12px', fontWeight: 500,
                          lineHeight: '18px', border: `1px solid ${color}40`,
                          backgroundColor: `${color}15`, color: color,
                        }}>
                          {label}
                        </span>
                      );
                    }) : (
                      <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>None yet</span>
                    )}
                  </div>
                </SidebarSection>

                {/* Projects */}
                <SidebarSection title="Projects">
                  {canManageMetadata ? (
                    <ActionMenu>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <ActionMenu.Anchor>
                          <button className="text-xs font-semibold text-white/50 hover:text-white">Projects</button>
                        </ActionMenu.Anchor>
                        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', whiteSpace: 'nowrap' }}>
                          <ActionMenu.Anchor>
                            <button className="text-xs font-medium text-white/50 hover:text-white">
                              {issue.projects?.length ? `${issue.projects.length} linked` : 'Edit'}
                            </button>
                          </ActionMenu.Anchor>
                          <ActionMenu.Anchor>
                            <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage projects" style={{ color: 'var(--fgColor-muted)' }} className="group-hover-visible" />
                          </ActionMenu.Anchor>
                        </div>
                      </div>
                      <ActionMenu.Overlay width="small">
                        <ActionList selectionVariant="multiple">
                          {projectsData.map(project => (
                            <ActionList.Item
                              key={project.id}
                              selected={issue.projects?.includes(project.id)}
                              onSelect={() => {
                                const nextProjects = issue.projects?.includes(project.id)
                                  ? issue.projects.filter(p => p !== project.id)
                                  : [...(issue.projects || []), project.id];
                                handleUpdateProjects(nextProjects);
                              }}
                            >
                              <ActionList.LeadingVisual>
                                <div className="h-3 w-3 rounded-sm bg-white/40" />
                              </ActionList.LeadingVisual>
                              {project.title}
                            </ActionList.Item>
                          ))}
                        </ActionList>
                      </ActionMenu.Overlay>
                    </ActionMenu>
                  ) : null}
                  <div style={{ marginTop: '8px' }}>
                    {issue.projects?.length ? issue.projects.map(p => (
                      <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: 'var(--fgColor-default)', marginBottom: '4px' }}>
                        <div style={{ width: '12px', height: '12px', backgroundColor: 'var(--fgColor-muted)', borderRadius: '3px' }} />
                        {p}
                      </div>
                    )) : (
                      <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>None yet</span>
                    )}
                  </div>
                </SidebarSection>

                {/* Actions */}
                {canManageComment(user, issue) && (
                  <div style={{ borderTop: '1px solid var(--borderColor-default)', paddingTop: '16px', marginTop: '16px' }}>
                    <button
                      onClick={handleTogglePin}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px', width: '100%',
                        padding: '4px 0', fontSize: '12px', color: 'var(--fgColor-muted)',
                        background: 'none', border: 'none', cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                    >
                      <PinIcon size={16} />
                      {issue.isPinned ? 'Unpin issue' : 'Pin issue'}
                    </button>
                    <button
                      onClick={handleDeleteIssue}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px', width: '100%',
                        padding: '4px 0', fontSize: '12px', color: 'var(--fgColor-danger)',
                        background: 'none', border: 'none', cursor: 'pointer', marginTop: '4px',
                      }}
                    >
                      <TrashIcon size={16} />
                      Delete issue
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
    </IssueThemeShell>
  );
}

// ─── Sidebar Section ─────────────────────────────────────────────────────────
function SidebarSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="group" style={{ position: 'relative', borderBottom: '1px solid var(--borderColor-default)', paddingBottom: '16px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--fgColor-muted)' }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

// ─── Comment Card ─────────────────────────────────────────────────────────────
interface CommentCardProps {
  comment: Comment;
  isOriginalPost?: boolean;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onEdit?: { content: string; setContent: (v: string) => void; onSave: () => void; onCancel: () => void; };
  onStartEdit?: () => void;
  onDelete?: () => void;
  onTogglePin?: () => void;
  isPinned?: boolean;
}

function CommentCard({ comment, isOriginalPost, onReact, onEdit, onStartEdit, onDelete, onTogglePin, isPinned }: CommentCardProps) {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const reactionPickerRef = useRef<HTMLDivElement>(null);
  const createdAt = formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true });
  const authoredByAdmin = isAdminAuthor(comment);

  useEffect(() => {
    if (!showReactionPicker) {
      return;
    }

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (reactionPickerRef.current && !reactionPickerRef.current.contains(event.target as Node)) {
        setShowReactionPicker(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [showReactionPicker]);

  return (
    <div style={{
      border: '1px solid var(--borderColor-default)', borderRadius: '6px',
      overflow: 'hidden', backgroundColor: 'var(--bgColor-canvas-default)',
    }}>
      {/* Header */}
      <div className="feedback-mobile-comment-header" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 16px',
        backgroundColor: 'var(--bgColor-canvas-subtle)',
        borderBottom: '1px solid var(--borderColor-default)',
        fontSize: '14px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontWeight: 600, color: 'var(--fgColor-default)' }}>{comment.authorName}</span>
          <span style={{ color: 'var(--fgColor-muted)' }}>commented {createdAt}</span>
          {authoredByAdmin && <OwnerBadge />}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {isOriginalPost && (
            <span style={{
              fontSize: '12px', color: 'var(--fgColor-muted)',
              border: '1px solid var(--borderColor-default)', borderRadius: '2em',
              padding: '0 7px', lineHeight: '18px',
            }}>
              Author
            </span>
          )}
          <ActionMenu>
            <ActionMenu.Anchor>
              <IconButton icon={KebabHorizontalIcon} variant="invisible" size="small" aria-label="More options" style={{ color: 'var(--fgColor-muted)' }} />
            </ActionMenu.Anchor>
            <ActionMenu.Overlay>
              <ActionList>
                {onStartEdit && (
                  <ActionList.Item onSelect={onStartEdit}>
                    <ActionList.LeadingVisual><PencilIcon size={16} /></ActionList.LeadingVisual>
                    Edit
                  </ActionList.Item>
                )}
                {onTogglePin && (
                  <ActionList.Item onSelect={onTogglePin}>
                    <ActionList.LeadingVisual><PinIcon size={16} /></ActionList.LeadingVisual>
                    {isPinned ? 'Unpin' : 'Pin'}
                  </ActionList.Item>
                )}
                {onDelete && (
                  <>
                    <ActionList.Divider />
                    <ActionList.Item variant="danger" onSelect={onDelete}>
                      <ActionList.LeadingVisual><TrashIcon size={16} /></ActionList.LeadingVisual>
                      Delete
                    </ActionList.Item>
                  </>
                )}
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '16px' }}>
        {onEdit ? (
          <div>
            <MarkdownEditor value={onEdit.content} onChange={onEdit.setContent} minHeight="150px" showTabs={false} />
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'flex-end' }}>
              <Button variant="default" onClick={onEdit.onCancel}>Cancel</Button>
              <button onClick={onEdit.onSave} style={{ backgroundColor: '#238636', color: 'white', border: 'none', borderRadius: '6px', padding: '5px 16px', fontWeight: 500, fontSize: '14px', cursor: 'pointer' }}>
                Update comment
              </button>
            </div>
          </div>
        ) : (
          <IssueMarkdown content={comment.content || '_No description provided._'} className="text-sm leading-[1.5]" />
        )}
      </div>

      {/* Reactions */}
      {(comment.reactions?.length > 0 || true) && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap',
          padding: '8px 16px', borderTop: '1px solid var(--borderColor-default)',
        }}>
          {/* Existing reactions grouped */}
          {comment.reactions && (() => {
            const grouped = comment.reactions.reduce<Record<string, number>>((acc, r) => {
              acc[r.emoji] = (acc[r.emoji] || 0) + 1;
              return acc;
            }, {});
            return Object.entries(grouped).map(([emoji, count]) => (
              <button
                key={emoji}
                onClick={() => onReact(comment.id, emoji)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                  padding: '2px 8px', borderRadius: '2em',
                  fontSize: '12px', border: '1px solid var(--borderColor-default)',
                  backgroundColor: 'var(--bgColor-canvas-subtle)', color: 'var(--fgColor-muted)',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--fgColor-accent)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--borderColor-default)'; }}
              >
                {emoji} {count}
              </button>
            ));
          })()}

          {/* Add reaction button */}
          <div ref={reactionPickerRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setShowReactionPicker(!showReactionPicker)}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: '26px', height: '26px', borderRadius: '2em',
                border: '1px dashed var(--borderColor-default)',
                backgroundColor: 'transparent', color: 'var(--fgColor-muted)',
                cursor: 'pointer', fontSize: '14px',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--fgColor-accent)'; e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--borderColor-default)'; e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
            >
              <SmileyIcon size={14} />
            </button>
            {showReactionPicker && (
              <div className="feedback-comment-reaction-picker">
                {REACTION_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => { onReact(comment.id, emoji); setShowReactionPicker(false); }}
                    style={{
                      width: '28px', height: '28px', border: 'none', background: 'none',
                      cursor: 'pointer', borderRadius: '4px', fontSize: '16px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bgColor-neutral-muted)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Helper ──────────────────────────────────────────────────────────────────
function getLabelHexColor(label: string): string {
  const colors: Record<string, string> = {
    bug: '#d73a4a', suggestion: '#a371f7', feedback: '#0969da',
    question: '#d4a72c', feature: '#238636',
  };
  return colors[label.toLowerCase()] || '#6e7681';
}
