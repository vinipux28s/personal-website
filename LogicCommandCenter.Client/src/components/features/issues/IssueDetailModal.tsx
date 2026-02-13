import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatDistanceToNow } from 'date-fns';
import type { Comment, CommentLabel } from '../../../types/guestbook';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'sonner';
import { LabelSelector } from './selectors/LabelSelector';
import { ProjectSelector } from './selectors/ProjectSelector';
import { AssigneeSelector } from './selectors/AssigneeSelector';
import { MarkdownEditor } from './MarkdownEditor';
import { LABEL_CONFIG } from '../../../types/guestbook';
import { projectsData } from '../projects/ProjectSlider';

// Primer React imports
import {
  ThemeProvider,
  BaseStyles,
  Button,
  IconButton,
  Avatar,
  ActionMenu,
  ActionList,
  TextInput,
  Heading,
  Text,
  Timeline,
  StateLabel,
  UnderlineNav,
} from '@primer/react';
import {
  XIcon,
  IssueOpenedIcon,
  IssueClosedIcon,
  SmileyIcon,
  KebabHorizontalIcon,
  PencilIcon,
  TrashIcon,
  PinIcon,
  PersonIcon,
  GearIcon,
  CheckIcon,
  SearchIcon,
} from '@primer/octicons-react';
import '../../../styles/primer-scoped.scss';

interface IssueDetailModalProps {
  issue: Comment;
  isOpen: boolean;
  onClose: () => void;
  onAddComment: (content: string, parentId?: number) => Promise<void>;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onUpdateStatus?: (status: string) => Promise<void>;
  onUpdateIssue?: (title: string, content: string, labels: CommentLabel[], projects: string[], assigneeId?: string) => Promise<void>;
  onDeleteIssue?: () => Promise<void>;
  onDeleteComment?: (commentId: number) => Promise<void>;
  onTogglePin?: () => Promise<void>;
}

export function IssueDetailModal({
  issue,
  isOpen,
  onClose,
  onAddComment,
  onReact,
  onUpdateStatus,
  onUpdateIssue,
  onDeleteIssue,
  onDeleteComment,
  onTogglePin
}: IssueDetailModalProps) {
  const { user } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inline editing states
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingSidebar, setEditingSidebar] = useState<'status' | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [sidebarTab, setSidebarTab] = useState<'write' | 'preview'>('write');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize title with issue title or inferred title
    const inferredTitle = issue.title || issue.content.split('\n')[0].replace(/^Title:\s*/i, '') || 'Untitled Issue';
    setEditTitle(issue.title || inferredTitle);
  }, [issue]);

  const handleUpdateTitle = async () => {
    if (!onUpdateIssue) return;
    if (editTitle === issue.title) {
      setIsEditingTitle(false);
      return;
    }

    try {
      await onUpdateIssue(
        editTitle,
        issue.content,
        issue.labels || [],
        issue.projects || [],
        issue.assignee?.id
      );
      setIsEditingTitle(false);
      // toast.success('Title updated');
    } catch (error) {
      toast.error('Failed to update title');
    }
  };

  const handleUpdateDescription = async (_commentId: number, content: string) => {
    if (!onUpdateIssue) return;
    try {
      await onUpdateIssue(
        issue.title,
        content,
        issue.labels || [],
        issue.projects || [],
        issue.assignee?.id
      );
      // toast.success('Description updated');
    } catch (error) {
      toast.error('Failed to update description');
      throw error; // Propagate to CommentItem to keep edit mode if failed
    }
  };

  // Close on escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Close on click outside
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddComment(newComment, issue.id);
      setNewComment('');
      // toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isOpenStatus = issue.status === 'open';
  const createdDate = new Date(issue.createdAt);

  return (
    <ThemeProvider preventSSRMismatch nightScheme="dark_dimmed" colorMode="night">
      <BaseStyles>
        <div className="primer-wrapper">
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={handleBackdropClick}>
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[var(--bgColor-canvas-default)] w-full max-w-7xl rounded-lg border border-[var(--borderColor-default)] shadow-2xl flex flex-col max-h-[95vh]"
          >
            {/* Header */}
            <div className="px-8 pt-6 pb-0 bg-[var(--bgColor-canvas-default)] rounded-t-lg flex-shrink-0">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {isEditingTitle ? (
                      <div className="flex items-center gap-2 w-full">
                        <TextInput
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={handleUpdateTitle}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleUpdateTitle();
                          }}
                          className="flex-1 text-xl font-semibold bg-[var(--bgColor-canvas-default)] text-[var(--fgColor-default)]"
                          autoFocus
                          sx={{ fontSize: '24px', lineHeight: '1.5' }}
                        />
                      </div>
                    ) : (
                      <Heading
                        as="h1"
                        className="text-[32px] font-normal text-[var(--fgColor-default)] flex items-center gap-2"
                      >
                        {issue.title || 'Untitled Issue'}
                        <span className="font-light text-[var(--fgColor-muted)]">#{issue.id}</span>
                      </Heading>
                    )}
                    {(user?.id === issue.user?.id || user?.isAdmin) && !isEditingTitle && (
                       <Button variant="invisible" size="small" onClick={() => setIsEditingTitle(true)}>Edit</Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-[var(--fgColor-muted)] mt-2 pb-4 border-b border-[var(--borderColor-muted)]">
                     <StateLabel status={issue.status === 'open' ? 'issueOpened' : 'issueClosed'}>
                        {issue.status === 'open' ? 'Open' : 'Closed'}
                     </StateLabel>
                     <Text className="ml-1">
                        <span className="font-semibold text-[var(--fgColor-default)]">{issue.authorName}</span> opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })} · {issue.replies?.length || 0} comment{(issue.replies?.length || 0) !== 1 ? 's' : ''}
                     </Text>
                  </div>
                </div>
                <IconButton icon={XIcon} aria-label="Close" variant="invisible" onClick={onClose} className="flex-shrink-0" />
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto bg-[var(--bgColor-canvas-default)]">
               <div className="flex flex-col lg:flex-row h-full">
                  
                  {/* Left Column: Timeline */}
                  <div className="flex-1 px-4 py-4 lg:px-8 lg:py-6 lg:border-r border-[var(--borderColor-muted)] max-w-full lg:max-w-[75%]">
                     <Timeline>
                        {/* Original Issue Body */}
                        <Timeline.Item>
                           <Timeline.Badge>
                              <Avatar src={issue.user?.avatarUrl} size={40} className="border border-[var(--borderColor-default)]" />
                           </Timeline.Badge>
                           <Timeline.Body>
                              <CommentItem 
                                 comment={issue} 
                                 isOriginalPost={true} 
                                 onReact={onReact} 
                                 currentUserId={user?.id}
                                 showReplies={false}
                                 onUpdateComment={
                                    (user && ((issue.user?.id && String(user.id).toLowerCase() === String(issue.user.id).toLowerCase()) || user.isAdmin))
                                      ? handleUpdateDescription
                                      : undefined
                                  }
                                  onDelete={
                                    (user && ((issue.user?.id && String(user.id).toLowerCase() === String(issue.user.id).toLowerCase()) || user.isAdmin))
                                      ? onDeleteIssue
                                      : undefined
                                  }
                               />
                              {/* Replicating the Divider Logic from previous component but cleaner */}
                              <div className="w-full border-t border-[var(--borderColor-muted)] my-6" />
                           </Timeline.Body>
                        </Timeline.Item>

                        {/* Comments */}
                        {issue.replies?.map((reply) => (
                           <Timeline.Item key={reply.id}>
                              <Timeline.Badge>
                                 <Avatar src={reply.user?.avatarUrl} size={40} className="border border-[var(--borderColor-default)]" />
                              </Timeline.Badge>
                              <Timeline.Body>
                                 <CommentItem 
                                    comment={reply}
                                    onReact={onReact}
                                    currentUserId={user?.id}
                                    onReply={onAddComment}
                                    onDeleteComment={onDeleteComment}
                                 />
                              </Timeline.Body>
                           </Timeline.Item>
                        ))}

                        {/* New Comment */}
                        <Timeline.Item>
                           <Timeline.Badge>
                              <Avatar src={user?.avatarUrl} size={40} className="border border-[var(--borderColor-default)]" />
                           </Timeline.Badge>
                           <Timeline.Body>
                              <div className="border border-[var(--borderColor-default)] rounded-md bg-[var(--bgColor-canvas-subtle)]">
                                 <div className="border-b border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-subtle)] rounded-t-md">
                                     <UnderlineNav aria-label="Comment editor" sx={{ borderBottom: 'none', pl: 2, pt: 1 }}>
                                        <UnderlineNav.Item aria-current={sidebarTab === 'write' ? 'page' : undefined} onSelect={() => setSidebarTab('write')}>Write</UnderlineNav.Item>
                                        <UnderlineNav.Item aria-current={sidebarTab === 'preview' ? 'page' : undefined} onSelect={() => setSidebarTab('preview')}>Preview</UnderlineNav.Item>
                                     </UnderlineNav>
                                 </div>
                                 <div className="p-2 bg-[var(--bgColor-canvas-default)] rounded-b-md">
                                    {sidebarTab === 'write' ? (
                                        <MarkdownEditor value={newComment} onChange={setNewComment} placeholder="Leave a comment" minHeight="120px" 
                                           onKeyDown={(e) => {
                                              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmitComment();
                                           }}
                                        />
                                    ) : (
                                        <div className="p-4 prose prose-invert max-w-none min-h-[120px]"><ReactMarkdown remarkPlugins={[remarkGfm]}>{newComment || 'Nothing to preview'}</ReactMarkdown></div>
                                    )}
                                    <div className="flex items-center justify-between mt-2 px-2 pb-2">
                                       <div>
                                          {isOpenStatus && (
                                             <Button variant="default" onClick={() => onUpdateStatus?.('closed')}>
                                                <IssueClosedIcon size={16} className="text-[var(--fgColor-done)]" />
                                                <span className="ml-1">{newComment.trim() ? 'Close with comment' : 'Close issue'}</span>
                                             </Button>
                                          )}
                                          {!isOpenStatus && issue.status !== 'open' && (
                                             <Button variant="default" onClick={() => onUpdateStatus?.('open')}>
                                                <IssueOpenedIcon size={16} className="text-[var(--fgColor-success)]" />
                                                <span className="ml-1">{newComment.trim() ? 'Reopen with comment' : 'Reopen issue'}</span>
                                             </Button>
                                          )}
                                       </div>
                                       <Button variant="primary" onClick={handleSubmitComment} disabled={!newComment.trim() || isSubmitting}>Comment</Button>
                                    </div>
                                 </div>
                              </div>
                           </Timeline.Body>
                        </Timeline.Item>
                     </Timeline>
                  </div>

                  {/* Right Column: Sidebar */}
                  <div className="w-full lg:w-80 px-6 py-6 space-y-1">
                     
                     {/* Assignees */}
                     <div className="border-b border-[var(--borderColor-muted)] pb-4">
                        <div className="flex items-center justify-between mb-2 group">
                           <span className="text-xs font-semibold text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] cursor-pointer">Assignees</span>
                           <ActionMenu>
                              <ActionMenu.Anchor>
                                 <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage assignees" className="text-[var(--fgColor-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </ActionMenu.Anchor>
                              <ActionMenu.Overlay width="small">
                                 <div className="p-2 border-b border-[var(--borderColor-muted)]">
                                    <TextInput aria-label="Filter" placeholder="Filter people" block onChange={(e) => setAssigneeFilter(e.target.value)} autoFocus />
                                 </div>
                                 <ActionList selectionVariant="multiple">
                                   <ActionList.Item onSelect={() => onUpdateIssue?.(issue.title, issue.content, issue.labels || [], issue.projects || [], undefined)}>
                                      Clear assignees
                                   </ActionList.Item>
                                   {user && user.name.toLowerCase().includes(assigneeFilter.toLowerCase()) && (
                                      <ActionList.Item selected={issue.assignee?.id === user.id} onSelect={() => onUpdateIssue?.(issue.title, issue.content, issue.labels || [], issue.projects || [], user.id)}>
                                         <ActionList.LeadingVisual><Avatar src={user.avatarUrl} /></ActionList.LeadingVisual>
                                         {user.name}
                                      </ActionList.Item>
                                   )}
                                 </ActionList>
                              </ActionMenu.Overlay>
                           </ActionMenu>
                        </div>
                        {issue.assignee ? (
                           <div className="flex items-center gap-2 mt-1">
                              <Avatar src={issue.assignee.avatarUrl} size={20} />
                              <span className="text-sm font-semibold text-[var(--fgColor-default)]">{issue.assignee.name}</span>
                           </div>
                        ) : (
                           <span className="text-sm text-[var(--fgColor-muted)]">No one—<Button variant="link" size="small" onClick={() => onUpdateIssue?.(issue.title, issue.content, issue.labels || [], issue.projects || [], user?.id)}>assign yourself</Button></span>
                        )}
                     </div>

                     {/* Labels */}
                     <div className="border-b border-[var(--borderColor-muted)] pb-4">
                        <div className="flex items-center justify-between mb-2 group">
                           <span className="text-xs font-semibold text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] cursor-pointer">Labels</span>
                           <ActionMenu>
                              <ActionMenu.Anchor>
                                 <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage labels" className="text-[var(--fgColor-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </ActionMenu.Anchor>
                              <ActionMenu.Overlay width="small">
                                 <div className="p-2 border-b border-[var(--borderColor-muted)]">
                                    <TextInput aria-label="Filter" placeholder="Filter labels" block onChange={(e) => setLabelFilter(e.target.value)} autoFocus />
                                 </div>
                                 <ActionList selectionVariant="multiple">
                                    {(Object.keys(LABEL_CONFIG) as CommentLabel[]).filter(l => l.includes(labelFilter)).map(label => (
                                       <ActionList.Item 
                                          key={label}
                                          selected={issue.labels?.includes(label)} 
                                          onSelect={() => {
                                             const newLabels = issue.labels?.includes(label) 
                                                ? issue.labels.filter(l => l !== label)
                                                : [...(issue.labels || []), label];
                                             onUpdateIssue?.(issue.title, issue.content, newLabels, issue.projects || [], issue.assignee?.id);
                                          }}
                                       >
                                          <ActionList.LeadingVisual>
                                             <div className="w-3 h-3 rounded-full" style={{ backgroundColor: LABEL_CONFIG[label].color }} />
                                          </ActionList.LeadingVisual>
                                          {LABEL_CONFIG[label].label}
                                       </ActionList.Item>
                                    ))}
                                 </ActionList>
                              </ActionMenu.Overlay>
                           </ActionMenu>
                        </div>
                         <div className="flex flex-wrap gap-1">
                           {issue.labels?.length ? issue.labels.map(label => (
                              <span key={label} className="px-2 py-0.5 rounded-full text-xs font-medium border" style={{ backgroundColor: `${LABEL_CONFIG[label].color}20`, borderColor: `${LABEL_CONFIG[label].color}40`, color: LABEL_CONFIG[label].color }}>
                                 {LABEL_CONFIG[label].label}
                              </span>
                           )) : (
                              <span className="text-sm text-[var(--fgColor-muted)]">None yet</span>
                           )}
                         </div>
                     </div>
                     
                     {/* Projects */}
                     <div className="border-b border-[var(--borderColor-muted)] pb-4">
                        <div className="flex items-center justify-between mb-2 group">
                           <span className="text-xs font-semibold text-[var(--fgColor-muted)] hover:text-[var(--fgColor-default)] cursor-pointer">Projects</span>
                           <ActionMenu>
                              <ActionMenu.Anchor>
                                 <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage projects" className="text-[var(--fgColor-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </ActionMenu.Anchor>
                              <ActionMenu.Overlay width="small">
                                 <div className="p-2 border-b border-[var(--borderColor-muted)]">
                                    <TextInput aria-label="Filter" placeholder="Filter projects" block onChange={(e) => setProjectFilter(e.target.value)} autoFocus />
                                 </div>
                                 <ActionList selectionVariant="multiple">
                                    {projectsData.filter(p => p.title.toLowerCase().includes(projectFilter.toLowerCase())).map(project => (
                                       <ActionList.Item 
                                          key={project.id}
                                          selected={issue.projects?.includes(project.id)} 
                                          onSelect={() => {
                                             const newProjects = issue.projects?.includes(project.id)
                                                ? issue.projects.filter(p => p !== project.id)
                                                : [...(issue.projects || []), project.id];
                                             onUpdateIssue?.(issue.title, issue.content, issue.labels || [], newProjects, issue.assignee?.id);
                                          }}
                                       >
                                          <ActionList.LeadingVisual><div className="w-3 h-3 bg-gray-500 rounded-sm" /></ActionList.LeadingVisual>
                                          {project.title}
                                       </ActionList.Item>
                                    ))}
                                 </ActionList>
                              </ActionMenu.Overlay>
                           </ActionMenu>
                        </div>
                         <div className="space-y-1">
                           {issue.projects?.length ? issue.projects.map(pid => {
                              const proj = projectsData.find(p => p.id === pid);
                              if (!proj) return null;
                              return (
                                 <div key={pid} className="flex items-center gap-2 text-sm text-[var(--fgColor-default)]">
                                     <div className="w-3 h-3 bg-gray-500 rounded-sm" />
                                     {proj.title}
                                 </div>
                              );
                           }) : (
                              <span className="text-sm text-[var(--fgColor-muted)]">None yet</span>
                           )}
                         </div>
                     </div>

                  </div>
               </div>
            </div>

          </motion.div>
          </div>
        </div>
      </BaseStyles>
    </ThemeProvider>
  );
}

interface CommentItemProps {
  comment: Comment;
  isOriginalPost?: boolean;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onReply?: (content: string, parentId: number) => Promise<void>;
  onEdit?: () => void; // For original post (issue description)
  onUpdateComment?: (commentId: number, content: string) => Promise<void>; // For regular comments
  onDeleteComment?: (commentId: number) => void;
  onDelete?: () => void; // Keep for backward compatibility or specific use cases like the main issue
  currentUserId?: string;
  showReplies?: boolean;
  showAvatar?: boolean;
}

function CommentItem({ comment, isOriginalPost, onReact, onReply, onEdit, onUpdateComment, onDelete, onDeleteComment, currentUserId, showReplies = true, showAvatar = false }: CommentItemProps) {
  const { user } = useAuth();
  const [visibleReplies, setVisibleReplies] = useState(5);
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [editContent, setEditContent] = useState(() => {
    if (!isOriginalPost) return comment.content;

    const lines = comment.content.split('\n');
    if (lines.length === 0) return comment.content;

    const firstLine = lines[0].trim();

    // Check for "Title: [Title]" format
    if (firstLine.startsWith('Title:')) {
      return lines.slice(1).join('\n').trim();
    }

    // Check if first line is exactly the title
    if (comment.title && firstLine.toLowerCase() === comment.title.toLowerCase()) {
      return lines.slice(1).join('\n').trim();
    }

    return comment.content;
  });

  const handleReplySubmit = async () => {
    if (!replyContent.trim() || !onReply) return;
    await onReply(replyContent, comment.id);
    setIsReplying(false);
    setReplyContent('');
  };

  const handleUpdateSubmit = async () => {
    if (!editContent.trim() || !onUpdateComment) return;
    await onUpdateComment(comment.id, editContent);
    setIsEditing(false);
  };

  // Let's handle replies-to-replies (depth > 1)
  const hasReplies = showReplies && comment.replies && comment.replies.length > 0;

  const REACTION_EMOJIS = ['👍', '👎', '😄', '🎉', '😕', '❤️', '🚀', '👀'];

  // Determine if user can delete
  const canDelete = (currentUserId && ((comment.user?.id && String(currentUserId).toLowerCase() === String(comment.user.id).toLowerCase()) || comment.user?.isAdmin));

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    } else if (onDeleteComment) {
      onDeleteComment(comment.id);
    }
  };

  return (
    <div className="group relative w-full">
      <div className={`relative ${!isOriginalPost ? 'ml-0' : ''}`}>
        
        <div className="flex gap-4">
          {/* Avatar */}
          {showAvatar && (
            <div className="flex-shrink-0 relative z-10">
              <Avatar
                src={comment.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName)}&background=random`}
                alt={comment.authorName}
                size={40}
              />
            </div>
          )}

          {/* Comment Box */}
          <div className={`flex-1 min-w-0 border rounded-md border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-default)]`}>
            {/* Header */}
            <div className="px-4 py-2 border-b border-[var(--borderColor-default)] bg-[var(--bgColor-canvas-subtle)] rounded-t-md flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-[var(--fgColor-muted)]">
                <span className="font-semibold text-[var(--fgColor-default)]">{comment.authorName}</span>
                <span>commented {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                {comment.user?.isAdmin && (
                  <span className="px-1.5 py-0.5 rounded-full border border-[var(--borderColor-default)] text-xs font-medium text-[var(--fgColor-muted)]">
                    Owner
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {/* Emoji Picker */}
                <div className="relative group/reactions">
                  <IconButton
                    icon={SmileyIcon}
                    aria-label="Add reaction"
                    variant="invisible"
                    size="small"
                  />
                  {/* Emoji Picker Popup */}
                  <div className="absolute right-0 top-full mt-0.5 w-64 bg-[var(--bgColor-canvas-overlay)] border border-[var(--borderColor-default)] rounded-lg shadow-xl p-2 hidden group-hover/reactions:grid grid-cols-4 gap-1 z-50">
                    {REACTION_EMOJIS.map(emoji => (
                      <motion.button
                        key={emoji}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onReact(comment.id, emoji)}
                        className={`p-2 hover:bg-[var(--bgColor-neutral-muted)] rounded text-lg flex justify-center items-center ${comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId)
                            ? 'bg-[var(--bgColor-accent-muted)] border border-[var(--borderColor-accent-muted)]'
                            : ''
                          }`}
                      >
                        {emoji}
                      </motion.button>
                    ))}
                  </div>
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
                        {onReply && (
                          <ActionList.Item onSelect={() => setIsReplying(true)}>
                            Reply
                          </ActionList.Item>
                        )}
                        {(onEdit || (onUpdateComment && (comment.user?.id === currentUserId || comment.user?.isAdmin))) && (
                          <ActionList.Item onSelect={() => {
                            if (onEdit) onEdit();
                            else {
                              setEditContent(comment.content);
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
                <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-[var(--bgColor-canvas-subtle)] prose-pre:border prose-pre:border-[var(--borderColor-default)] prose-ul:list-disc prose-ol:list-decimal prose-ul:pl-4 prose-ol:pl-4">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                  >
                    {(() => {
                      if (!isOriginalPost) return comment.content;

                      const lines = comment.content.split('\n');
                      if (lines.length === 0) return comment.content;

                      const firstLine = lines[0].trim();

                      // Check for "Title: [Title]" format
                      if (firstLine.startsWith('Title:')) {
                        return lines.slice(1).join('\n').trim();
                      }

                      // Check if first line is exactly the title
                      if (comment.title && firstLine.toLowerCase() === comment.title.toLowerCase()) {
                        return lines.slice(1).join('\n').trim();
                      }

                      return comment.content;
                    })()}
                  </ReactMarkdown>
                </div>
              )}
            </div>

            {/* Reactions & Footer */}
            <div className="px-4 py-2 flex items-center gap-2 flex-wrap min-h-[2rem]">
              {/* Reaction Pills */}
              <AnimatePresence mode="popLayout">
                {(() => {
                  const reactionCounts = comment.reactions?.reduce((acc, r) => {
                    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  return Object.entries(reactionCounts || {}).map(([emoji, count]) => {
                    const hasReacted = comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId);
                    return (
                      <motion.button
                        key={emoji}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => onReact(comment.id, emoji)}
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

              {comment.replies.slice(0, visibleReplies).map(reply => (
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

              {comment.replies.length > visibleReplies && (
                <Button
                  variant="invisible"
                  size="small"
                  onClick={() => setVisibleReplies(prev => prev + 5)}
                  className="ml-4 mt-2"
                >
                  Load more replies ({comment.replies.length - visibleReplies} remaining)
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
