import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import type { Comment, CommentLabel } from '../../../types/guestbook';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'sonner';
import { LabelSelector } from './selectors/LabelSelector';
import { ProjectSelector } from './selectors/ProjectSelector';
import { AssigneeSelector } from './selectors/AssigneeSelector';
import { MarkdownEditor } from './MarkdownEditor';
import { IssueMarkdown } from './IssueMarkdown';
import { LABEL_CONFIG } from '../../../types/guestbook';
import { projectsData } from '../projects/ProjectSlider';
import './github-dark-theme.css';
import { isAdminAuthor } from './admin-utils';
import { OwnerBadge } from './components/OwnerBadge';
import { LabelBadge, getLabelHexColor } from './components/LabelBadge';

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
  const issueAuthoredByAdmin = isAdminAuthor(issue);
  const canManageMetadata = Boolean(user && ((issue.user?.id && String(user.id).toLowerCase() === String(issue.user.id).toLowerCase()) || user.isAdmin));

  return (
    <ThemeProvider preventSSRMismatch nightScheme="dark_dimmed" colorMode="night">
      <BaseStyles>
        <div className="primer-wrapper github-issues-app feedback-ui">
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={handleBackdropClick}>
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="feedback-modal-card flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-[32px]"
          >
            {/* Header - Exact GitHub Issue Header */}
            <div className="feedback-modal-header z-10 flex-shrink-0 px-8 pb-0 pt-6">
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
                        <span className="font-semibold">{issue.title || 'Untitled Issue'}</span>
                        <span className="font-light text-[#7d8590]">#{issue.id}</span>
                      </Heading>
                    )}
                    {(user?.id === issue.user?.id || user?.isAdmin) && !isEditingTitle && (
                       <Button variant="default" size="small" onClick={() => setIsEditingTitle(true)} sx={{ ml: 2, bg: '#21262d', border: '1px solid #30363d' }}>Edit</Button>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-4 text-sm text-white/45">
                     <StateLabel 
                        status={issue.status === 'open' ? 'issueOpened' : 'issueClosed'}
                        sx={{ 
                            backgroundColor: issue.status === 'open' ? '#238636' : '#a371f7',
                            color: 'white',
                            borderRadius: '2em',
                            px: 3,
                            py: 1.5,
                            fontSize: '14px',
                            fontWeight: 600
                        }}
                     >
                        {issue.status === 'open' ? <IssueOpenedIcon size={16} className="mr-1.5" /> : <IssueClosedIcon size={16} className="mr-1.5" />}
                        {issue.status === 'open' ? 'Open' : 'Closed'}
                     </StateLabel>
                     <Text sx={{ ml: 1, color: '#7d8590', fontSize: '14px' }}>
                        <span className="font-semibold text-[#e6edf3]">{issue.authorName}</span>
                        {issueAuthoredByAdmin && <span className="ml-2"><OwnerBadge /></span>}
                        {' '}opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })} · {issue.replies?.length || 0} comment{(issue.replies?.length || 0) !== 1 ? 's' : ''}
                     </Text>
                  </div>
                </div>
                <IconButton 
                    icon={XIcon} 
                    aria-label="Close" 
                    variant="invisible" 
                    onClick={onClose} 
                    className="flex-shrink-0" 
                    sx={{ color: '#7d8590', '&:hover': { color: '#c9d1d9' } }}
                />
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto">
               <div className="flex flex-col lg:flex-row min-h-full">
                  
                  {/* Left Column: Timeline */}
                  <div className="flex-1 px-4 py-4 lg:pl-10 lg:pr-6 lg:py-6 max-w-full lg:max-w-[75%] border-r border-[#30363d]">
                     <Timeline sx={{ ml: 6 }}>
                        {/* Original Issue Body */}
                        <Timeline.Item>
                           <Timeline.Badge sx={{ backgroundColor: 'transparent', border: 'none', ml: -10 }}>
                              <Avatar src={issue.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(issue.authorName)}&background=random`} size={40} className="border border-[#30363d]" />
                           </Timeline.Badge>
                           <Timeline.Body sx={{ ml: -2 }}>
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
                              <div className="w-full h-[1px] bg-[#30363d] my-8" />
                           </Timeline.Body>
                        </Timeline.Item>

                        {/* Comments */}
                        {issue.replies?.map((reply) => (
                           <Timeline.Item key={reply.id}>
                              <Timeline.Badge sx={{ backgroundColor: 'transparent', border: 'none', ml: -10 }}>
                                 <Avatar src={reply.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(reply.authorName)}&background=random`} size={40} className="border border-[#30363d]" />
                              </Timeline.Badge>
                              <Timeline.Body sx={{ ml: -2 }}>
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

                        {/* New Comment Box - GitHub Style */}
                        <Timeline.Item>
                           <Timeline.Badge sx={{ backgroundColor: 'transparent', border: 'none', ml: -10 }}>
                              <Avatar src={user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Guest')}&background=random`} size={40} className="border border-[#30363d]" />
                           </Timeline.Badge>
                           <Timeline.Body sx={{ ml: -2 }}>
                              <div className="border border-[#30363d] rounded-md overflow-hidden bg-[#0d1117] focus-within:border-[#1f6feb] transition-colors shadow-sm">
                                 <div className="border-b border-[#30363d] bg-[#161b22] px-1">
                                     <UnderlineNav aria-label="Comment editor" sx={{ borderBottom: 'none' }}>
                                        <UnderlineNav.Item 
                                            aria-current={sidebarTab === 'write' ? 'page' : undefined} 
                                            onSelect={() => setSidebarTab('write')}
                                            sx={{ fontSize: '14px', py: 2 }}
                                        >
                                            Write
                                        </UnderlineNav.Item>
                                        <UnderlineNav.Item 
                                            aria-current={sidebarTab === 'preview' ? 'page' : undefined} 
                                            onSelect={() => setSidebarTab('preview')}
                                            sx={{ fontSize: '14px', py: 2 }}
                                        >
                                            Preview
                                        </UnderlineNav.Item>
                                     </UnderlineNav>
                                 </div>
                                 <div className="p-2">
                                    {sidebarTab === 'write' ? (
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
                                           className="p-4 max-w-none min-h-[150px]"
                                           emptyState="Nothing to preview"
                                        />
                                    )}
                                    <div className="flex items-center justify-between mt-2 px-2 pb-2">
                                       <div className="flex items-center gap-1.5 text-[12px] text-[#7d8590]">
                                          <SmileyIcon size={14} />
                                          <span>Styling with Markdown is supported</span>
                                       </div>
                                       <div className="flex items-center gap-2">
                                          {isOpenStatus && (
                                             <Button 
                                                variant="default" 
                                                onClick={() => onUpdateStatus?.('closed')}
                                                sx={{ bg: '#21262d', border: '1px solid #30363d', color: '#e6edf3' }}
                                             >
                                                <IssueClosedIcon size={16} className="text-[#a371f7] mr-1.5" />
                                                <span>{newComment.trim() ? 'Close with comment' : 'Close issue'}</span>
                                             </Button>
                                          )}
                                          {!isOpenStatus && issue.status !== 'open' && (
                                             <Button 
                                                variant="default" 
                                                onClick={() => onUpdateStatus?.('open')}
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
                           </Timeline.Body>
                        </Timeline.Item>
                     </Timeline>
                  </div>

                  {/* Right Column: Sidebar - Exact GitHub Copy */}
                  <div className="w-full lg:w-80 px-8 py-6 space-y-6">
                     
                     {/* Assignees */}
                     <div className="border-b border-[#30363d] pb-4">
                        {canManageMetadata ? <ActionMenu>
                              <div className="flex items-center justify-between mb-2 group">
                                 <ActionMenu.Anchor>
                                    <button className="text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff] cursor-pointer">Assignees</button>
                                 </ActionMenu.Anchor>
                                 <div className="flex items-center gap-2">
                                    <ActionMenu.Anchor>
                                       <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                          {issue.assignee ? issue.assignee.name : 'Edit'}
                                       </button>
                                    </ActionMenu.Anchor>
                                    <ActionMenu.Anchor>
                                       <IconButton 
                                          icon={GearIcon} 
                                          variant="invisible" 
                                          size="small" 
                                          aria-label="Manage assignees" 
                                          sx={{ color: '#7d8590', opacity: 0, '.group:hover &': { opacity: 1 }, transition: 'opacity 0.15s' }} 
                                       />
                                    </ActionMenu.Anchor>
                                 </div>
                              </div>
                              <ActionMenu.Anchor>
                                 <button className="mt-2 flex w-full items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                                    {issue.assignee ? (
                                       <>
                                          <Avatar src={issue.assignee.avatarUrl} size={20} />
                                          <span className="text-sm font-semibold text-[#e6edf3]">{issue.assignee.name}</span>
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
                           </ActionMenu> : null}
                        {!canManageMetadata && (issue.assignee ? (
                           <div className="flex items-center gap-2 mt-2">
                              <Avatar src={issue.assignee.avatarUrl} size={20} />
                              <span className="text-sm font-semibold text-[#e6edf3]">{issue.assignee.name}</span>
                           </div>
                        ) : (
                           <span className="text-sm text-[#7d8590]">No one—<Button variant="link" size="small" onClick={() => onUpdateIssue?.(issue.title, issue.content, issue.labels || [], issue.projects || [], user?.id)} sx={{ px: 0, fontSize: '14px', color: '#7d8590', '&:hover': { color: '#58a6ff', textDecoration: 'none' } }}>assign yourself</Button></span>
                        ))}
                     </div>

                     {/* Labels */}
                     <div className="border-b border-[#30363d] pb-4">
                        {canManageMetadata ? (
                           <ActionMenu>
                              <div className="flex items-center justify-between mb-2 group">
                                 <ActionMenu.Anchor>
                                    <button className="text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff] cursor-pointer">Labels</button>
                                 </ActionMenu.Anchor>
                                 <div className="flex items-center gap-2">
                                    <ActionMenu.Anchor>
                                       <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                          {issue.labels?.length ? `${issue.labels.length} selected` : 'Edit'}
                                       </button>
                                    </ActionMenu.Anchor>
                                    <ActionMenu.Anchor>
                                       <IconButton 
                                          icon={GearIcon} 
                                          variant="invisible" 
                                          size="small" 
                                          aria-label="Manage labels" 
                                          sx={{ color: '#7d8590', opacity: 0, '.group:hover &': { opacity: 1 }, transition: 'opacity 0.15s' }} 
                                       />
                                    </ActionMenu.Anchor>
                                 </div>
                              </div>
                              <ActionMenu.Anchor>
                                 <button className="mt-2 flex min-h-11 w-full flex-wrap gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                                    {issue.labels?.length ? issue.labels.map(label => (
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
                                          selected={issue.labels?.includes(label)} 
                                          onSelect={() => {
                                             const newLabels = issue.labels?.includes(label) 
                                                ? issue.labels.filter(l => l !== label)
                                                : [...(issue.labels || []), label];
                                            onUpdateIssue?.(issue.title, issue.content, newLabels, issue.projects || [], issue.assignee?.id);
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
                              {issue.labels?.length ? issue.labels.map(label => (
                                 <LabelBadge key={label} label={label} size="small" />
                              )) : (
                                 <span className="text-sm text-[#7d8590]">None yet</span>
                              )}
                           </div>
                        )}
                     </div>
                     
                     {/* Projects */}
                     <div className="border-b border-[#30363d] pb-4">
                        {canManageMetadata ? (
                           <ActionMenu>
                              <div className="flex items-center justify-between mb-2 group">
                                 <ActionMenu.Anchor>
                                    <button className="text-xs font-semibold text-[#7d8590] hover:text-[#58a6ff] cursor-pointer">Projects</button>
                                 </ActionMenu.Anchor>
                                 <div className="flex items-center gap-2">
                                    <ActionMenu.Anchor>
                                       <button className="text-xs font-medium text-[#7d8590] hover:text-[#e6edf3]">
                                          {issue.projects?.length ? `${issue.projects.length} linked` : 'Edit'}
                                       </button>
                                    </ActionMenu.Anchor>
                                    <ActionMenu.Anchor>
                                       <IconButton 
                                          icon={GearIcon} 
                                          variant="invisible" 
                                          size="small" 
                                          aria-label="Manage projects" 
                                          sx={{ color: '#7d8590', opacity: 0, '.group:hover &': { opacity: 1 }, transition: 'opacity 0.15s' }} 
                                       />
                                    </ActionMenu.Anchor>
                                 </div>
                              </div>
                              <ActionMenu.Anchor>
                                 <button className="mt-2 flex min-h-11 w-full flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06]">
                                    {issue.projects?.length ? issue.projects.map(pid => {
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
                                          selected={issue.projects?.includes(project.id)} 
                                          onSelect={() => {
                                             const newProjects = issue.projects?.includes(project.id)
                                                ? issue.projects.filter(p => p !== project.id)
                                                : [...(issue.projects || []), project.id];
                                             onUpdateIssue?.(issue.title, issue.content, issue.labels || [], newProjects, issue.assignee?.id);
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
                              {issue.projects?.length ? issue.projects.map(pid => {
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
  const authoredByAdmin = isAdminAuthor(comment);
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
                {authoredByAdmin && <OwnerBadge />}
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
                    showTabs={false}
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
                    if (!isOriginalPost) return comment.content;

                    const lines = comment.content.split('\n');
                    if (lines.length === 0) return comment.content;

                    const firstLine = lines[0].trim();

                    if (firstLine.startsWith('Title:')) {
                      return lines.slice(1).join('\n').trim();
                    }

                    if (comment.title && firstLine.toLowerCase() === comment.title.toLowerCase()) {
                      return lines.slice(1).join('\n').trim();
                    }

                    return comment.content;
                  })()}
                />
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
                showTabs={false}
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
