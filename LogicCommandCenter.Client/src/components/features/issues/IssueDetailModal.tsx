import { IssueShareButton } from './IssueShareButton';
import { recordExploration } from '../../../lib/exploration';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { OWNER_ASSIGNEE } from '../../../types/guestbook';
import type { Comment, CommentLabel, IssueTimelineEvent } from '../../../types/guestbook';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'sonner';
import { MarkdownEditor } from './MarkdownEditor';
import { IssueMarkdown } from './IssueMarkdown';
import { LABEL_CONFIG } from '../../../types/guestbook';
import { projectsData } from '../projects/ProjectSlider';
import './github-dark-theme.css';
import { IssueThemeShell } from './IssueThemeShell';
import { canManageComment, isAdminAuthor } from './admin-utils';
import { OwnerBadge } from './components/OwnerBadge';
import { LabelBadge, getLabelHexColor } from './components/LabelBadge';
import { useLiquidGlassRef } from '../../../hooks/useLiquidGlass';

// Primer React imports
import {
  Button,
  IconButton,
  Avatar,
  ActionMenu,
  ActionList,
  TextInput,
  Heading,
  Text,
  StateLabel,
} from '@primer/react';
import {
  XIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  PinIcon,
  SmileyIcon,
  KebabHorizontalIcon,
  PencilIcon,
  GearIcon,
  TrashIcon,
} from '@primer/octicons-react';

interface IssueDetailModalProps {
  issue: Comment;
  isOpen: boolean;
  onClose: () => void;
  onAddComment: (content: string, parentId?: number) => Promise<void>;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onUpdateStatus?: (status: string) => Promise<void>;
  onUpdateIssue?: (title: string, content: string, labels: CommentLabel[], projects: string[], assigneeId?: string) => Promise<void>;
  onUpdateComment?: (commentId: number, content: string) => Promise<void>;
  onDeleteIssue?: () => Promise<void>;
  onDeleteComment?: (commentId: number) => Promise<void>;
  onTogglePin?: () => Promise<void>;
}

interface TimelineCommentEntry {
  type: 'comment';
  comment: Comment;
  depth: number;
}

type TimelineEventEntry = TimelineCommentEntry | IssueTimelineEvent;

const hasItems = <T,>(items: T[] | undefined | null): items is T[] => Boolean(items && items.length > 0);

const flattenReplies = (comments: Comment[], depth = 0): TimelineCommentEntry[] =>
  comments.flatMap((comment) => [
    {
      type: 'comment' as const,
      comment,
      depth,
    },
    ...flattenReplies(comment.replies || [], depth + 1),
  ]);

export function IssueDetailModal({
  issue,
  isOpen,
  onClose,
  onAddComment,
  onReact,
  onUpdateStatus,
  onUpdateIssue,
  onUpdateComment,
  onDeleteIssue,
  onDeleteComment,
  onTogglePin
}: IssueDetailModalProps) {
  const { user, openAuthModal } = useAuth();
  useEffect(() => { if (isOpen) recordExploration('issues.detail'); }, [isOpen, issue.id]);
  const canManageIssueMetadata = canManageComment(user, issue);
  const canChangeIssueStatus = Boolean(user?.isAdmin);
  const canPinIssue = Boolean(user?.isAdmin);
  const canDeleteIssue = Boolean(onDeleteIssue && canManageComment(user, issue));
    // Inline editing states
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      requestAnimationFrame(() => { if (!dialog?.open && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }); });
    };
  }, [isOpen]);

  const filteredAssignees = [OWNER_ASSIGNEE]
    .filter((assignee) => assignee.name.toLowerCase().includes(assigneeFilter.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  
  // OPTIMISTIC UI: Local state to represent the issue instantly
  const [localIssue, setLocalIssue] = useState<Comment>(issue);

  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteIssueDialog, setShowDeleteIssueDialog] = useState(false);
  const [isDeletingIssue, setIsDeletingIssue] = useState(false);

  // OPTIMISTIC UI: Smart Sync with Parent Prop
  useEffect(() => {
    setLocalIssue(prev => {
      if (prev.id !== issue.id) {
        return {
          ...issue,
          replies: issue.replies || [],
          reactions: issue.reactions || [],
          timelineEvents: issue.timelineEvents || [],
        };
      }

      return {
        ...issue,
        // Shield against the backend partial-return bug where it sends empty arrays
        replies: hasItems(issue.replies) ? issue.replies : prev.replies,
        reactions: hasItems(issue.reactions) ? issue.reactions : prev.reactions,
        timelineEvents: hasItems(issue.timelineEvents) ? issue.timelineEvents : prev.timelineEvents,
      };
    });
    
    if (!isEditingTitle) {
      const inferredTitle = issue.title || issue.content.split('\n')[0].replace(/^Title:\s*/i, '') || 'Untitled Issue';
      setEditTitle(issue.title || inferredTitle);
    }
  }, [issue, isEditingTitle]);

  // OPTIMISTIC UI: Metadata Handler
  const handleOptimisticUpdateIssue = async (title: string, content: string, labels: CommentLabel[], projects: string[], assigneeId?: string) => {
    if (!onUpdateIssue || !canManageIssueMetadata) {
      toast.error('You do not have permission to update this issue');
      return;
    }

    // 1. Save state for rollback
    const previousIssue = { ...localIssue };

    // 2. Predict Assignee Object
    let optimisticAssignee = previousIssue.assignee;
    if (assigneeId === undefined) optimisticAssignee = undefined;
    else if (assigneeId === OWNER_ASSIGNEE.id) optimisticAssignee = OWNER_ASSIGNEE;

    // 3. Apply Update Locally Immediately
    setLocalIssue(prev => ({
      ...prev,
      title,
      content,
      labels,
      projects,
      assignee: optimisticAssignee
    }));

    // 4. Send Network Request
    try {
      await onUpdateIssue(title, content, labels, projects, assigneeId);
    } catch (error: any) {
      setLocalIssue(previousIssue); // Rollback on failure
      const errorMsg = error?.message || '';
      
      // Developer intercept for the specific unhandled parent bug
      if (errorMsg.includes('currentComment')) {
        toast.error('Developer Error: "currentComment" is not defined in the parent component. Please check your parent file\'s onUpdateIssue handler.');
      } else {
        toast.error(errorMsg || 'Failed to update issue');
      }
    }
  };

  const handleUpdateTitle = async () => {
    if (!onUpdateIssue || !canManageIssueMetadata) return;
    if (editTitle === localIssue.title) {
      setIsEditingTitle(false);
      return;
    }
    
    setIsEditingTitle(false);
    await handleOptimisticUpdateIssue(
      editTitle,
      localIssue.content,
      localIssue.labels || [],
      localIssue.projects || [],
      localIssue.assignee?.id
    );
  };

  const handleUpdateDescription = async (_commentId: number, content: string) => {
    if (!canManageIssueMetadata) {
      toast.error('You do not have permission to update this issue');
      return;
    }

    await handleOptimisticUpdateIssue(
      localIssue.title || 'Untitled Issue',
      content,
      localIssue.labels || [],
      localIssue.projects || [],
      localIssue.assignee?.id
    );
  };

  const handleUpdateStatusOptimistic = async (status: string) => {
    if (!onUpdateStatus || !canChangeIssueStatus) {
      toast.error('You do not have permission to change issue status');
      return;
    }
    const prev = { ...localIssue };
    setLocalIssue(p => ({ ...p, status }));
    try {
      await onUpdateStatus(status);
    } catch (error) {
      setLocalIssue(prev);
      toast.error('Failed to update status');
    }
  };

  const handleTogglePinOptimistic = async () => {
    if (!onTogglePin || !canPinIssue) {
      toast.error('You do not have permission to pin this issue');
      return;
    }
    const previousPinned = localIssue.isPinned;
    setLocalIssue((prev) => ({ ...prev, isPinned: !prev.isPinned }));

    try {
      await onTogglePin();
    } catch (error) {
      setLocalIssue((prev) => ({ ...prev, isPinned: previousPinned }));
      toast.error('Failed to update pin status');
    }
  };

  const openDeleteIssueDialog = () => {
    if (!canDeleteIssue) {
      toast.error('You do not have permission to delete this issue');
      return;
    }

    setShowDeleteIssueDialog(true);
  };

  const handleConfirmDeleteIssue = async () => {
    if (!onDeleteIssue || !canDeleteIssue || isDeletingIssue) {
      return;
    }

    setIsDeletingIssue(true);

    try {
      await onDeleteIssue();
      setShowDeleteIssueDialog(false);
    } catch {
      // Parent handler is responsible for the toast; keep the dialog open for retry.
    } finally {
      setIsDeletingIssue(false);
    }
  };


  const handleSubmitComment = async () => {
    if (!user) {
      toast('Please log in to comment', {
        action: {
          label: 'Log in',
          onClick: () => openAuthModal('login'),
        },
      });
      return;
    }

    if (!newComment.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddComment(newComment, localIssue.id);
      setNewComment('');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const isOpenStatus = localIssue.status === 'open';
  const createdDate = new Date(localIssue.createdAt);
  const issueAuthoredByAdmin = isAdminAuthor(localIssue);
  const modalGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 16,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  });
  const deleteDialogGlassRef = useLiquidGlassRef<HTMLDivElement>({
    material: 'regular',
    refraction: 16,
    dispersion: 0.08,
    blur: 1,
    interactive: false,
  }, showDeleteIssueDialog);
  const timelineEntries = [
    ...flattenReplies(localIssue.replies || []),
    ...(localIssue.timelineEvents || []),
  ].sort((a, b) => new Date('createdAt' in a ? a.createdAt : a.comment.createdAt).getTime() - new Date('createdAt' in b ? b.createdAt : b.comment.createdAt).getTime());

  return createPortal(
    <IssueThemeShell>
          <dialog ref={dialogRef} data-exploration-blocking className="feedback-native-dialog"
            aria-label={issue.title || 'Feedback'} onCancel={event => {
              event.preventDefault();
              if (showDeleteIssueDialog) setShowDeleteIssueDialog(false);
              else onClose();
            }}>
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onMouseDown={(e) => {
                e.preventDefault();
                onClose();
              }}
            />
            <div className="feedback-mobile-modal-scroll relative flex h-full items-center justify-center overflow-y-auto p-4">
              <motion.div
                ref={node => { modalRef.current = node; modalGlassRef(node); }}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={{ duration: reducedMotion ? 0 : .18 }}
                className="feedback-modal-card liquid-glass-modal flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-[32px]"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
              {/* Header */}
              <div className="feedback-modal-header z-10 flex-shrink-0 px-8 pb-0 pt-6">
                <IssueShareButton id={issue.id} />
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {isEditingTitle ? (
                        <div className="flex items-center gap-2 w-full">
                          <TextInput
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={handleUpdateTitle}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleUpdateTitle();
                            }}
                            sx={{
                              flex: 1,
                              fontSize: '24px',
                              fontWeight: 600,
                              backgroundColor: '#010409',
                              borderColor: '#30363d',
                              color: '#e6edf3',
                              padding: '8px 12px',
                            }}
                            autoFocus
                          />
                        </div>
                      ) : (
                        <Heading
                          as="h1"
                          sx={{
                            fontSize: '32px',
                            fontWeight: 400,
                            color: '#e6edf3',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
                          }}
                        >
                          <span className="font-semibold">{localIssue.title || 'Untitled Issue'}</span>
                          <span className="font-light text-[#7d8590]">#{localIssue.id}</span>
                        </Heading>
                      )}
                      {canManageIssueMetadata && !isEditingTitle && (
                        <Button variant="default" size="small" onClick={() => setIsEditingTitle(true)} sx={{ ml: 2, bg: '#21262d', border: '1px solid #30363d' }}>Edit</Button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-4 text-sm text-white/45">
                      <StateLabel
                        status={localIssue.status === 'open' ? 'issueOpened' : 'issueClosed'}
                        sx={{
                          backgroundColor: localIssue.status === 'open' ? '#238636' : '#a371f7',
                          color: 'white',
                          borderRadius: '2em',
                          px: 3,
                          py: 1.5,
                          fontSize: '14px',
                          fontWeight: 600
                        }}
                      >
                        {localIssue.status === 'open' ? <IssueOpenedIcon size={16} className="mr-1.5" /> : <IssueClosedIcon size={16} className="mr-1.5" />}
                        {localIssue.status === 'open' ? 'Open' : 'Closed'}
                      </StateLabel>
                      <Text sx={{ ml: 1, color: '#7d8590', fontSize: '14px' }}>
                        <span className="font-semibold text-[#e6edf3]">{localIssue.authorName}</span>
                        {issueAuthoredByAdmin && <span className="ml-2"><OwnerBadge /></span>}
                        {' '}opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })} · {localIssue.replies?.length || 0} comment{(localIssue.replies?.length || 0) !== 1 ? 's' : ''}
                      </Text>
                    </div>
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
                  className="flex-shrink-0"
                  sx={{
                    color: '#7d8590',
                      width: 40,
                      height: 40,
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(255,255,255,0.02)',
                      '&:hover': { color: '#c9d1d9', backgroundColor: 'rgba(255,255,255,0.08)' }
                  }}
                />
              </div>
            </div>

              {/* Content Body */}
              <div className="flex-1 overflow-y-auto">
                <div className="feedback-mobile-modal-body flex flex-col lg:flex-row min-h-full">

                  {/* Left Column: Timeline */}
                  <div className="feedback-mobile-timeline-column flex-1 px-4 py-4 lg:pl-10 lg:pr-6 lg:py-6 max-w-full lg:max-w-[75%] border-r border-[#30363d]">
                    <div className="feedback-mobile-timeline-gutter relative pb-8 pt-2 pl-4">
                      {/* Vertical Timeline Line */}
                      <div className="feedback-mobile-timeline-line absolute left-[35px] top-6 bottom-16 w-[2px] bg-[#30363d] z-0" />

                      <div className="space-y-8 relative z-10">
                        
                        {/* Original Issue Body */}
                        <div className="relative flex items-start gap-4">
                          <div className="relative z-10 flex-shrink-0 bg-[#0d1117] ring-[8px] ring-[#0d1117] rounded-full">
                            <Avatar src={localIssue.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(localIssue.authorName)}&background=random`} size={40} className="border border-[#30363d] bg-[#0d1117]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <CommentItem
                              comment={localIssue}
                              isOriginalPost={true}
                              onReact={onReact}
                              currentUserId={user?.id}
                              showReplies={false}
                              onUpdateComment={
                                canManageComment(user, localIssue)
                                  ? handleUpdateDescription
                                  : undefined
                              }
                              onDelete={
                                canManageComment(user, localIssue)
                                  ? openDeleteIssueDialog
                                  : undefined
                              }
                            />
                            <div className="w-full h-[1px] bg-[#30363d] my-8" />
                          </div>
                        </div>

                        {/* Timeline Entries */}
                        {timelineEntries.map((entry) => (
                          <div key={entry.type === 'comment' ? `comment-${entry.comment.id}` : `event-${entry.id}`} className="relative flex items-start gap-4">
                            <div className="relative z-10 flex-shrink-0 bg-[#0d1117] ring-[8px] ring-[#0d1117] rounded-full mt-[2px]">
                              {entry.type === 'comment' ? (
                                <Avatar
                                  src={entry.comment.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(entry.comment.authorName)}&background=random`}
                                  size={40}
                                  className="border border-[#30363d] bg-[#0d1117]"
                                />
                              ) : entry.type === 'reaction-added' || entry.type === 'reaction-removed' ? (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-lg">
                                  {entry.emoji}
                                </div>
                              ) : (
                                <ActivityBadge event={entry} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              {entry.type === 'comment' ? (
                                <CommentItem
                                  comment={entry.comment}
                                  onReact={onReact}
                                  currentUserId={user?.id}
                                  onReply={onAddComment}
                                  showReplies={false}
                                  timelineDepth={entry.depth}
                                  onUpdateComment={
                                    canManageComment(user, entry.comment)
                                      ? onUpdateComment
                                      : undefined
                                  }
                                  onDeleteComment={onDeleteComment}
                                />
                              ) : (
                                <ActivityEventItem
                                  event={entry}
                                  issue={localIssue}
                                />
                              )}
                            </div>
                          </div>
                        ))}

                        {/* New Comment Box */}
                        <div className="relative flex items-start gap-4">
                          <div className="relative z-10 flex-shrink-0 bg-[#0d1117] ring-[8px] ring-[#0d1117] rounded-full">
                            <Avatar src={user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Guest')}&background=random`} size={40} className="border border-[#30363d] bg-[#0d1117]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="border border-[#30363d] rounded-md overflow-hidden bg-[#0d1117] focus-within:border-[#1f6feb] transition-colors shadow-sm">
                              <div className="p-2">
                                <MarkdownEditor
                                  value={newComment}
                                  onChange={setNewComment}
                                  placeholder="Leave a comment"
                                  minHeight="150px"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmitComment();
                                  }}
                                />
                                <div className="feedback-mobile-comment-composer flex items-center justify-between mt-2 px-2 pb-2">
                                  <div className="flex items-center gap-1.5 text-[12px] text-[#7d8590]">
                                    <SmileyIcon size={14} />
                                    <span>Styling with Markdown is supported</span>
                                  </div>
                                  <div className="feedback-mobile-comment-composer-actions flex items-center gap-2">
                                  {canChangeIssueStatus && isOpenStatus && (
                                    <Button
                                      variant="default"
                                      onClick={() => {
                                        if (newComment.trim()) handleSubmitComment();
                                        handleUpdateStatusOptimistic('closed');
                                        }}
                                        sx={{ bg: '#21262d', border: '1px solid #30363d', color: '#e6edf3' }}
                                      >
                                        <IssueClosedIcon size={16} className="text-[#a371f7] mr-1.5" />
                                        <span>{newComment.trim() ? 'Close with comment' : 'Close issue'}</span>
                                      </Button>
                                    )}
                                  {canChangeIssueStatus && !isOpenStatus && localIssue.status !== 'open' && (
                                    <Button
                                      variant="default"
                                      onClick={() => {
                                        if (newComment.trim()) handleSubmitComment();
                                        handleUpdateStatusOptimistic('open');
                                        }}
                                        sx={{ bg: '#21262d', border: '1px solid #30363d', color: '#e6edf3' }}
                                      >
                                        <IssueOpenedIcon size={16} className="text-[#3fb950] mr-1.5" />
                                        <span>{newComment.trim() ? 'Reopen with comment' : 'Reopen issue'}</span>
                                      </Button>
                                    )}
                                    <Button
                                      variant="primary"
                                      onClick={handleSubmitComment}
                                      disabled={!newComment.trim() || isSubmitting}
                                      sx={{
                                        backgroundColor: '#238636',
                                        color: 'white',
                                        '&:hover:not(:disabled)': { backgroundColor: '#2ea043' }
                                      }}
                                    >
                                      Comment
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* Right Column: Sidebar */}
                  <div className="feedback-mobile-sidebar-column w-full lg:w-80 px-8 py-6 space-y-6">
                    <div className="border-b border-[#30363d] pb-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7d8590]">Issue controls</span>
                        {localIssue.isPinned && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-200">
                            <PinIcon size={12} />
                            Pinned
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {onUpdateStatus && canChangeIssueStatus && (
                          <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
                            <div className="mb-2 text-xs font-medium text-[#7d8590]">State</div>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateStatusOptimistic('open')}
                                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                  localIssue.status === 'open'
                                    ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-200'
                                    : 'border-white/10 bg-transparent text-[#9da7b3] hover:border-emerald-400/25 hover:text-[#e6edf3]'
                                }`}
                              >
                                <IssueOpenedIcon size={14} />
                                Open
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatusOptimistic('closed')}
                                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                  localIssue.status === 'closed'
                                    ? 'border-fuchsia-400/40 bg-fuchsia-400/15 text-fuchsia-200'
                                    : 'border-white/10 bg-transparent text-[#9da7b3] hover:border-fuchsia-400/25 hover:text-[#e6edf3]'
                                }`}
                              >
                                <IssueClosedIcon size={14} />
                                Closed
                              </button>
                            </div>
                          </div>
                        )}

                        {onTogglePin && canPinIssue && (
                          <button
                            type="button"
                            onClick={handleTogglePinOptimistic}
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                              localIssue.isPinned
                                ? 'border-amber-400/35 bg-amber-400/10 text-amber-100 hover:bg-amber-400/15'
                                : 'border-white/10 bg-white/[0.02] text-[#c9d1d9] hover:border-amber-400/25 hover:bg-amber-400/[0.06]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <PinIcon size={14} />
                              {localIssue.isPinned ? 'Pinned to top' : 'Pin this issue'}
                            </span>
                            <span className="text-xs text-[#7d8590]">{localIssue.isPinned ? 'Unpin' : 'Pin'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Assignees */}
                    <div className="w-full border-b border-[#30363d] pb-4 [&>div]:w-full">
                      {canManageIssueMetadata ? <ActionMenu>
                        <div className="w-full group mb-2 flex items-center gap-2">
                          <ActionMenu.Anchor>
                            <button className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">Assignees</button>
                          </ActionMenu.Anchor>
                          <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                            <ActionMenu.Anchor>
                              <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                {localIssue.assignee ? localIssue.assignee.name : 'Edit'}
                              </button>
                            </ActionMenu.Anchor>
                          </div>
                        </div>
                        <ActionMenu.Anchor>
                          <button className="w-full mt-2 flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                            {localIssue.assignee ? (
                              <>
                                <Avatar src={localIssue.assignee.avatarUrl} size={20} />
                                <span className="text-sm font-semibold text-[#e6edf3]">{localIssue.assignee.name}</span>
                              </>
                            ) : (
                              <span className="text-sm text-[#7d8590]">No one assigned</span>
                            )}
                          </button>
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <div className="p-2 border-b border-[#30363d] bg-[#161b22]">
                            <TextInput aria-label="Filter" placeholder="Filter people" block onChange={(e) => setAssigneeFilter(e.target.value)} autoFocus size="small" />
                          </div>
                          <ActionList selectionVariant="multiple">
                            <ActionList.Item onSelect={() => handleOptimisticUpdateIssue(localIssue.title || 'Untitled Issue', localIssue.content, localIssue.labels || [], localIssue.projects || [], undefined)}>
                              Clear assignees
                            </ActionList.Item>
                            {filteredAssignees.length === 0 && (
                              <ActionList.Item disabled>
                                No assignees found
                              </ActionList.Item>
                            )}
                            {filteredAssignees.map((assignee) => (
                              <ActionList.Item
                                key={assignee.id}
                                selected={localIssue.assignee?.id === assignee.id}
                                onSelect={() => handleOptimisticUpdateIssue(localIssue.title || 'Untitled Issue', localIssue.content, localIssue.labels || [], localIssue.projects || [], String(assignee.id))}
                              >
                                <ActionList.LeadingVisual><Avatar src={assignee.avatarUrl} /></ActionList.LeadingVisual>
                                {assignee.name}
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu> : null}
                      {!canManageIssueMetadata && (localIssue.assignee ? (
                        <div className="flex items-center gap-2 mt-2">
                          <Avatar src={localIssue.assignee.avatarUrl} size={20} />
                          <span className="text-sm font-semibold text-[#e6edf3]">{localIssue.assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-[#7d8590]">No one assigned</span>
                      ))}
                    </div>

                    {/* Labels */}
                    <div className="border-b border-[#30363d] pb-4 [&>div]:w-full">
                      {canManageIssueMetadata ? (
                        <ActionMenu>
                          <div className="group mb-2 flex items-center gap-2">
                            <ActionMenu.Anchor>
                              <button className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">Labels</button>
                            </ActionMenu.Anchor>
                            <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                              <ActionMenu.Anchor>
                                <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                  {localIssue.labels?.length ? `${localIssue.labels.length} selected` : 'Edit'}
                                </button>
                              </ActionMenu.Anchor>
                            </div>
                          </div>
                          <ActionMenu.Anchor>
                            <button className="mt-2 flex min-h-11 w-full flex-wrap gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                              {localIssue.labels?.length ? localIssue.labels.map(label => (
                                <LabelBadge key={label} label={label} size="small" />
                              )) : (
                                <span className="text-sm text-[#7d8590]">None yet</span>
                              )}
                            </button>
                          </ActionMenu.Anchor>
                          <ActionMenu.Overlay width="small">
                            <div className="p-2 border-b border-[#30363d] bg-[#161b22]">
                              <TextInput aria-label="Filter" placeholder="Filter labels" block onChange={(e) => setLabelFilter(e.target.value)} autoFocus size="small" />
                            </div>
                            <ActionList selectionVariant="multiple">
                              {(Object.keys(LABEL_CONFIG) as CommentLabel[]).filter(l => l.includes(labelFilter.toLowerCase())).map(label => (
                                <ActionList.Item
                                  key={label}
                                  selected={localIssue.labels?.includes(label)}
                                  onSelect={() => {
                                    const newLabels = localIssue.labels?.includes(label)
                                      ? localIssue.labels.filter(l => l !== label)
                                      : [...(localIssue.labels || []), label];
                                    handleOptimisticUpdateIssue(localIssue.title || 'Untitled Issue', localIssue.content, newLabels, localIssue.projects || [], localIssue.assignee?.id);
                                  }}
                                >
                                  <ActionList.LeadingVisual>
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getLabelHexColor(label) }} />
                                  </ActionList.LeadingVisual>
                                  {label}
                                </ActionList.Item>
                              ))}
                            </ActionList>
                          </ActionMenu.Overlay>
                        </ActionMenu>
                      ) : (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {localIssue.labels?.length ? localIssue.labels.map(label => (
                            <LabelBadge key={label} label={label} size="small" />
                          )) : (
                            <span className="text-sm text-[#7d8590]">None yet</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Projects */}
                    <div className="border-b border-[#30363d] pb-4 [&>div]:w-full">
                      {canManageIssueMetadata ? (
                        <ActionMenu>
                          <div className="group mb-2 flex items-center gap-2">
                            <ActionMenu.Anchor>
                              <button className="cursor-pointer text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff]">Projects</button>
                            </ActionMenu.Anchor>
                            <div className="ml-auto flex items-center justify-end gap-2 whitespace-nowrap text-right">
                              <ActionMenu.Anchor>
                                <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                  {localIssue.projects?.filter(Boolean).length ? `${localIssue.projects.filter(Boolean).length} linked` : 'Edit'}
                                </button>
                              </ActionMenu.Anchor>
                            </div>
                          </div>
                          <ActionMenu.Anchor>
                            <button className="mt-2 flex min-h-11 w-full flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                              {localIssue.projects?.filter(Boolean).length ? localIssue.projects.filter(Boolean).map(pid => {
                                const proj = projectsData.find(p => p.id === pid);
                                const title = proj ? proj.title : pid;
                                return (
                                  <span key={pid} className="flex items-center gap-2 text-sm text-[#e6edf3]">
                                    <span className="w-3 h-3 bg-[#6e7681] rounded-sm flex-shrink-0" />
                                    <span className="truncate">{title}</span>
                                  </span>
                                );
                              }) : (
                                <span className="text-sm text-[#7d8590]">None yet</span>
                              )}
                            </button>
                          </ActionMenu.Anchor>
                          <ActionMenu.Overlay width="small">
                            <div className="p-2 border-b border-[#30363d] bg-[#161b22]">
                              <TextInput aria-label="Filter" placeholder="Filter projects" block onChange={(e) => setProjectFilter(e.target.value)} autoFocus size="small" />
                            </div>
                            <ActionList selectionVariant="multiple">
                              {projectsData.filter(p => p.title.toLowerCase().includes(projectFilter.toLowerCase())).map(project => (
                                <ActionList.Item
                                  key={project.id}
                                  selected={localIssue.projects?.includes(project.id)}
                                  onSelect={() => {
                                    const newProjects = localIssue.projects?.includes(project.id)
                                      ? localIssue.projects.filter(p => p !== project.id)
                                      : [...(localIssue.projects || []), project.id];
                                    handleOptimisticUpdateIssue(localIssue.title || 'Untitled Issue', localIssue.content, localIssue.labels || [], newProjects, localIssue.assignee?.id);
                                  }}
                                >
                                  <ActionList.LeadingVisual><div className="w-3 h-3 bg-[#6e7681] rounded-sm" /></ActionList.LeadingVisual>
                                  {project.title}
                                </ActionList.Item>
                              ))}
                            </ActionList>
                          </ActionMenu.Overlay>
                        </ActionMenu>
                      ) : (
                        <div className="space-y-1 mt-2">
                          {localIssue.projects?.length ? localIssue.projects.map(pid => {
                            const proj = projectsData.find(p => p.id === pid);
                            const title = proj ? proj.title : pid;
                            return (
                              <div key={pid} className="flex items-center gap-2 text-sm text-[#e6edf3]">
                                <div className="w-3 h-3 bg-[#6e7681] rounded-sm flex-shrink-0" />
                                <span className="truncate">{title}</span>
                              </div>
                            );
                          }) : (
                            <span className="text-sm text-[#7d8590]">None yet</span>
                          )}
                        </div>
                      )}
                    </div>

                    {canDeleteIssue && (
                      <div className="pb-1">
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#7d8590]">Danger zone</div>
                        <button
                          type="button"
                          onClick={openDeleteIssueDialog}
                          className="flex w-full items-center justify-between rounded-xl border border-red-500/25 bg-red-500/[0.08] px-3 py-2.5 text-left text-sm text-red-100 transition hover:border-red-400/40 hover:bg-red-500/[0.12]"
                        >
                          <span className="flex items-center gap-2">
                            <TrashIcon size={14} />
                            Delete this issue
                          </span>
                          <span className="text-xs text-red-200/80">Remove</span>
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              </div>

              </motion.div>
            </div>
        <AnimatePresence>
          {showDeleteIssueDialog && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center px-4">
              <motion.div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => !isDeletingIssue && setShowDeleteIssueDialog(false)}
              />
              <motion.div
                ref={deleteDialogGlassRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-issue-dialog-title"
                aria-describedby="delete-issue-dialog-description"
                className="liquid-glass-modal relative z-[81] w-full max-w-md rounded-3xl border p-6"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <div className="mb-5 flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-200">
                    <TrashIcon size={16} />
                  </div>
                  <div className="min-w-0">
                    <h3 id="delete-issue-dialog-title" className="text-base font-semibold text-[#e6edf3]">
                      Delete this issue?
                    </h3>
                    <p id="delete-issue-dialog-description" className="mt-1 text-sm leading-6 text-[#9da7b3]">
                      This will permanently remove the issue and its discussion timeline. This action cannot be undone.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteIssueDialog(false)}
                    disabled={isDeletingIssue}
                    className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#c9d1d9] transition hover:border-white/20 hover:text-[#e6edf3] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmDeleteIssue()}
                    disabled={isDeletingIssue}
                    className="rounded-lg border border-red-500/30 bg-red-500/90 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isDeletingIssue ? 'Deleting...' : 'Delete issue'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
          </dialog>
    </IssueThemeShell>,
    document.body
  );
}

function ActivityBadge({ event }: { event: IssueTimelineEvent }) {
  if (event.type === 'status-changed') {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-[#7ee787]">
        <IssueOpenedIcon size={16} />
      </div>
    );
  }

  if (event.type === 'pin-toggled') {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-amber-300">
        <PinIcon size={16} />
      </div>
    );
  }

  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-[#7d8590]">
      <GearIcon size={16} />
    </div>
  );
}

function ActivityEventItem({ event, issue }: { event: Exclude<TimelineEventEntry, TimelineCommentEntry>; issue: Comment }) {
  const projectTitle = (projectId: string) => projectsData.find((project) => project.id === projectId)?.title || projectId;
  const actorName = event.actorName || 'Someone';
  const targetLabel = event.type === 'reaction-added' || event.type === 'reaction-removed'
    ? event.commentId === issue.id
      ? 'the issue'
      : `comment #${event.commentId}`
    : null;

  return (
    <div className="rounded-md border border-[#30363d] bg-[#0d1117] px-4 py-3 text-sm text-[#c9d1d9]">
      <div className="flex items-start gap-3">
        {event.type !== 'reaction-added' && event.actorAvatarUrl ? (
          <Avatar src={event.actorAvatarUrl} size={20} />
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#e6edf3]">{actorName}</span>
            <span className="text-[#7d8590]">
              {event.type === 'reaction-added' && `added ${event.emoji} to ${targetLabel}`}
              {event.type === 'reaction-removed' && `removed ${event.emoji} from ${targetLabel}`}
              {event.type === 'status-changed' && `changed the status from ${event.fromStatus || 'unknown'} to ${event.toStatus}`}
              {event.type === 'pin-toggled' && (event.pinned ? 'pinned this issue' : 'unpinned this issue')}
              {event.type === 'assignee-changed' && `changed the assignee from ${event.fromAssigneeName || 'no one'} to ${event.toAssigneeName || 'no one'}`}
              {event.type === 'labels-changed' && 'updated labels'}
              {event.type === 'projects-changed' && 'updated projects'}
            </span>
            <span className="text-xs text-[#7d8590]">{formatDistanceToNow(new Date(event.createdAt), { addSuffix: true })}</span>
          </div>

          {event.type === 'labels-changed' && (
            <div className="mt-2 flex flex-wrap gap-1">
              {(event.addedLabels || []).map((label) => (
                <LabelBadge key={`add-${label}`} label={label as CommentLabel} size="small" />
              ))}
              {(event.removedLabels || []).map((label) => (
                <span key={`remove-${label}`} className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-[#7d8590] line-through">
                  {label}
                </span>
              ))}
            </div>
          )}

          {event.type === 'projects-changed' && (
            <div className="mt-2 flex flex-wrap gap-1">
              {(event.addedProjects || []).map((projectId) => (
                <span key={`add-${projectId}`} className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-xs text-cyan-100">
                  {projectTitle(projectId)}
                </span>
              ))}
              {(event.removedProjects || []).map((projectId) => (
                <span key={`remove-${projectId}`} className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-[#7d8590] line-through">
                  {projectTitle(projectId)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface CommentItemProps {
  comment: Comment;
  isOriginalPost?: boolean;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onReply?: (content: string, parentId: number) => Promise<void>;
  onEdit?: () => void;
  onUpdateComment?: (commentId: number, content: string) => Promise<void>;
  onDeleteComment?: (commentId: number) => void;
  onDelete?: () => void;
  currentUserId?: string;
  showReplies?: boolean;
  showAvatar?: boolean;
  timelineDepth?: number;
}

function CommentItem({ comment, isOriginalPost, onReact, onReply, onEdit, onUpdateComment, onDelete, onDeleteComment, currentUserId, showReplies = true, showAvatar = false, timelineDepth = 0 }: CommentItemProps) {
  const { user, openAuthModal } = useAuth();
  
  // OPTIMISTIC UI: Local state to represent the comment instantly
  const [localComment, setLocalComment] = useState<Comment>(comment);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const reactionPickerRef = useRef<HTMLDivElement>(null);

  const authoredByAdmin = isAdminAuthor(localComment);
  const [visibleReplies, setVisibleReplies] = useState(5);
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  
  // OPTIMISTIC UI: Sync and protect nested fields
  useEffect(() => {
    setLocalComment(prev => ({
      ...comment,
      replies: (comment.replies && comment.replies.length > 0) ? comment.replies : prev.replies,
      reactions: (comment.reactions && comment.reactions.length > 0) ? comment.reactions : prev.reactions,
    }));
  }, [comment]);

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

  useEffect(() => {
    if (isEditing) return;

    if (!isOriginalPost) {
      setEditContent(comment.content);
      return;
    }

    const lines = comment.content.split('\n');
    const firstLine = lines[0]?.trim() || '';

    if (firstLine.startsWith('Title:')) {
      setEditContent(lines.slice(1).join('\n').trim());
    } else if (comment.title && firstLine.toLowerCase() === comment.title.toLowerCase()) {
      setEditContent(lines.slice(1).join('\n').trim());
    } else {
      setEditContent(comment.content);
    }
  }, [comment, isEditing, isOriginalPost]);

  const [editContent, setEditContent] = useState(() => {
    if (!isOriginalPost) return localComment.content;

    const lines = localComment.content.split('\n');
    if (lines.length === 0) return localComment.content;

    const firstLine = lines[0].trim();

    if (firstLine.startsWith('Title:')) {
      return lines.slice(1).join('\n').trim();
    }

    if (localComment.title && firstLine.toLowerCase() === localComment.title.toLowerCase()) {
      return lines.slice(1).join('\n').trim();
    }

    return localComment.content;
  });

  const promptLogin = (message: string) => {
    toast(message, {
      action: {
        label: 'Log in',
        onClick: () => openAuthModal('login'),
      },
    });
  };

  const handleReplySubmit = async () => {
    if (!user) {
      promptLogin('Please log in to reply');
      return;
    }

    if (!replyContent.trim() || !onReply) return;
    await onReply(replyContent, localComment.id);
    setIsReplying(false);
    setReplyContent('');
  };

  const handleUpdateSubmit = async () => {
    if (!editContent.trim() || !onUpdateComment) return;
    
    // Optimistically update comment content
    const prev = { ...localComment };
    setLocalComment(p => ({ ...p, content: editContent }));
    setIsEditing(false);
    
    try {
      await onUpdateComment(localComment.id, editContent);
    } catch (error: any) {
      setLocalComment(prev);
      const errorMsg = error?.message || '';
      if (errorMsg.includes('currentComment')) {
        toast.error('Developer Error: "currentComment" is not defined in the parent component. Please check your parent file\'s onUpdateComment handler.');
      } else {
        toast.error(errorMsg || 'Failed to update comment');
      }
    }
  };

  // OPTIMISTIC UI: Reaction Handler
  const handleOptimisticReact = async (commentId: number, emoji: string) => {
    if (!currentUserId) {
      promptLogin('Please log in to react');
      return;
    }
    
    const previousComment = { ...localComment };

    // Update state immediately
    setLocalComment(prev => {
      const reactions = prev.reactions || [];
      const existingReaction = reactions.find(r => r.userId === currentUserId);
      
      let newReactions;

      if (existingReaction?.emoji === emoji) {
        // Toggle off if clicking the exact same emoji
        newReactions = reactions.filter(r => r.userId !== currentUserId);
      } else {
        // Remove any existing emoji from this user, then add the new one
        newReactions = [
          ...reactions.filter(r => r.userId !== currentUserId),
          { emoji, userId: currentUserId }
        ];
      }

      return { ...prev, reactions: newReactions };
    });

    try {
      await onReact(commentId, emoji);
      setShowReactionPicker(false);
    } catch (e) {
      setLocalComment(previousComment); // Rollback on fail
      toast.error('Failed to add reaction');
    }
  };

  const hasReplies = showReplies && localComment.replies && localComment.replies.length > 0;
  const REACTION_EMOJIS = ['👍', '👎', '😄', '🎉', '😕', '❤️', '🚀', '👀'];
  const currentUser = currentUserId ? { id: currentUserId, isAdmin: user?.isAdmin } : undefined;
  const canDelete = canManageComment(currentUser, localComment);
  const canEditComment = Boolean(onUpdateComment && canManageComment(currentUser, localComment));
  const hasMenuActions = Boolean(onReply || onEdit || canEditComment || (canDelete && (onDelete || onDeleteComment)));

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    } else if (onDeleteComment) {
      onDeleteComment(localComment.id);
    }
  };

  return (
    <div className="feedback-mobile-comment group relative w-full" style={{ marginLeft: timelineDepth * 24 }}>
      <div className={`relative ${!isOriginalPost ? 'ml-0' : ''}`}>

        <div className="flex gap-4">
          {/* Avatar */}
          {showAvatar && (
            <div className="flex-shrink-0 relative z-10">
              <Avatar
                src={localComment.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(localComment.authorName)}&background=random`}
                alt={localComment.authorName}
                size={40}
              />
            </div>
          )}

          {/* Comment Box */}
          <div className={`flex-1 min-w-0 border rounded-md border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-default)]`}>
            {/* Header */}
            <div className="feedback-mobile-comment-header px-4 py-2 border-b border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-subtle)] rounded-t-md flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-[var(--fgColor-muted)]">
                <span className="font-semibold text-[var(--fgColor-default)]">{localComment.authorName}</span>
                <span>commented {formatDistanceToNow(new Date(localComment.createdAt), { addSuffix: true })}</span>
                {authoredByAdmin && <OwnerBadge />}
              </div>
              <div className="flex items-center gap-1">
                {/* Emoji Picker */}
                <div ref={reactionPickerRef} className="relative">
                  <IconButton
                    icon={SmileyIcon}
                    aria-label="Add reaction"
                    variant="invisible"
                    size="small"
                    onClick={() => setShowReactionPicker((current) => !current)}
                  />
                  {showReactionPicker && (
                    <div className="feedback-comment-reaction-picker">
                      {REACTION_EMOJIS.map((emoji) => (
                        <motion.button
                          key={emoji}
                          whileHover={{ scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleOptimisticReact(localComment.id, emoji)}
                          className={`flex items-center justify-center rounded-xl p-2 text-lg transition-colors hover:bg-[var(--bgColor-neutral-muted)] ${localComment.reactions?.some((r) => r.emoji === emoji && r.userId === currentUserId)
                            ? 'bg-[var(--bgColor-neutral-muted)]'
                            : ''
                            }`}
                        >
                          {emoji}
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>

                {onEdit && (
                  <IconButton
                    icon={PencilIcon}
                    aria-label="Edit"
                    variant="invisible"
                    size="small"
                    onClick={onEdit}
                  />
                )}

                {/* More Menu (Reply, Edit, Delete) */}
                {user && (
                  <ActionMenu>
                    <ActionMenu.Anchor>
                      <IconButton
                        icon={KebabHorizontalIcon}
                        aria-label="More options"
                        variant="invisible"
                        size="small"
                      />
                    </ActionMenu.Anchor>
                    <ActionMenu.Overlay>
                      <ActionList>
                        {!hasMenuActions && (
                          <ActionList.Item disabled>
                            No options available
                          </ActionList.Item>
                        )}
                        {onReply && (
                          <ActionList.Item onSelect={() => setIsReplying(true)}>
                            Reply
                          </ActionList.Item>
                        )}
                        {(onEdit || canEditComment) && (
                          <ActionList.Item onSelect={() => {
                            if (onEdit) onEdit();
                            else {
                              setEditContent(localComment.content);
                              setIsEditing(true);
                            }
                          }}>
                            Edit
                          </ActionList.Item>
                        )}
                        {(canDelete && (onDelete || onDeleteComment)) && (
                          <ActionList.Item variant="danger" onSelect={handleDelete}>
                            Delete
                          </ActionList.Item>
                        )}
                      </ActionList>
                    </ActionMenu.Overlay>
                  </ActionMenu>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 text-sm text-[var(--fgColor-default)] overflow-hidden">
              {isEditing ? (
                <div className="space-y-3">
                  <MarkdownEditor
                    value={editContent}
                    onChange={setEditContent}
                    minHeight="100px"
                    showTabs={true}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="invisible"
                      size="small"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="small"
                      onClick={handleUpdateSubmit}
                    >
                      Update
                    </Button>
                  </div>
                </div>
              ) : (
                <IssueMarkdown
                  content={(() => {
                    if (!isOriginalPost) return localComment.content;

                    const lines = localComment.content.split('\n');
                    if (lines.length === 0) return localComment.content;

                    const firstLine = lines[0].trim();

                    if (firstLine.startsWith('Title:')) {
                      return lines.slice(1).join('\n').trim();
                    }

                    if (localComment.title && firstLine.toLowerCase() === localComment.title.toLowerCase()) {
                      return lines.slice(1).join('\n').trim();
                    }

                    return localComment.content;
                  })()}
                />
              )}
            </div>

            {/* Reactions & Footer */}
            <div className="px-4 py-2 flex items-center gap-2 flex-wrap min-h-[2rem]">
              {/* Reaction Pills */}
              <AnimatePresence mode="popLayout">
                {(() => {
                  const reactionCounts = localComment.reactions?.reduce((acc, r) => {
                    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  return Object.entries(reactionCounts || {}).map(([emoji, count]) => {
                    const hasReacted = localComment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId);
                    return (
                      <motion.button
                        key={emoji}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => handleOptimisticReact(localComment.id, emoji)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${hasReacted
                          ? 'bg-[var(--bgColor-accent-muted)] border-[var(--borderColor-accent-muted)] text-[var(--fgColor-accent)]'
                          : 'bg-[var(--bgColor-neutral-muted)] border-transparent text-[var(--fgColor-muted)] hover:bg-[var(--bgColor-neutral-emphasis)]'
                          }`}
                      >
                        <span>{emoji}</span>
                        <span>{count}</span>
                      </motion.button>
                    );
                  });
                })()}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Inline Reply Box */}
        {isReplying && (
          <div className="ml-14 mt-3 mb-4">
            <div className="bg-[var(--bgColor-canvas-subtle)] border border-[var(--borderColor-default)] rounded-md p-3">
              <MarkdownEditor
                value={replyContent}
                onChange={setReplyContent}
                placeholder="Write a reply..."
                minHeight="80px"
              />
              <div className="flex justify-end gap-2 mt-3">
                <Button
                  variant="invisible"
                  size="small"
                  onClick={() => setIsReplying(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  onClick={handleReplySubmit}
                  disabled={!replyContent.trim()}
                >
                  Reply
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Nested Replies (Recursive) */}
        {hasReplies && (
          <div className="mt-4 ml-10 space-y-4">
            <div className="relative">
              <div className="absolute left-[-20px] top-0 bottom-0 w-0.5 bg-[var(--borderColor-muted)]"></div>

              {localComment.replies.slice(0, visibleReplies).map(reply => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onReact={onReact}
                  onReply={onReply}
                  currentUserId={currentUserId}
                  onDeleteComment={onDeleteComment}
                  showAvatar={true}
                />
              ))}

              {localComment.replies.length > visibleReplies && (
                <Button
                  variant="invisible"
                  size="small"
                  onClick={() => setVisibleReplies(prev => prev + 5)}
                  className="ml-4 mt-2"
                >
                  Load more replies ({localComment.replies.length - visibleReplies} remaining)
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
