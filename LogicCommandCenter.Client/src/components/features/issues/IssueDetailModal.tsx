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
  CheckIcon,
  PersonIcon,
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
    <ThemeProvider colorMode="dark">
      <BaseStyles>
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={handleBackdropClick}>
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#0d1117] w-full max-w-5xl rounded-xl border border-[#30363d] shadow-2xl flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-[#30363d]">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    {isEditingTitle ? (
                      <div className="flex items-center gap-2 w-full">
                        <TextInput
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={handleUpdateTitle}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleUpdateTitle();
                            }
                          }}
                          className="flex-1 text-xl font-semibold"
                          autoFocus
                        />
                      </div>
                    ) : (
                      <Heading
                        as="h2"
                        className={`text-2xl font-normal text-white ${user?.id === issue.user?.id || user?.isAdmin ? 'cursor-pointer hover:text-[#58a6ff] transition-colors' : ''}`}
                        onClick={() => (user?.id === issue.user?.id || user?.isAdmin) && setIsEditingTitle(true)}
                      >
                        {issue.title || issue.content.split('\n')[0].replace(/^Title:\s*/i, '') || 'Untitled Issue'}
                        <span className="font-light text-[#7d8590] ml-2">#{issue.id}</span>
                      </Heading>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${isOpenStatus ? 'bg-[#238636] text-white' : 'bg-[#8957e5] text-white'}`}>
                      {isOpenStatus ? (
                        <IssueOpenedIcon size={16} />
                      ) : (
                        <IssueClosedIcon size={16} />
                      )}
                      <span className="capitalize">{issue.status}</span>
                    </span>
                    <Text className="text-[#7d8590]">
                      <span className="font-semibold text-[#adbac7]">{issue.authorName}</span>
                      {' '}opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })}
                      {' · '}{issue.replies?.length || 0} comment{(issue.replies?.length || 0) !== 1 ? 's' : ''}
                    </Text>
                  </div>
                </div>
                <IconButton
                  icon={XIcon}
                  aria-label="Close"
                  variant="invisible"
                  onClick={onClose}
                />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex flex-col lg:flex-row gap-8">
                {/* Main Timeline */}
                <div className="flex-1 space-y-6">
                  {/* Original Issue Body */}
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

                  {/* Timeline Divider */}
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                      <div className="w-full border-t border-[#30363d]"></div>
                    </div>
              </div>

              {/* Comments */}
              {issue.replies?.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onReact={onReact}
                  onReply={onAddComment}
                  currentUserId={user?.id}
                  onDeleteComment={onDeleteComment}
                />
              ))}

              {/* New Comment Box */}
              <div className="flex gap-4 pt-4">
                <div className="flex-shrink-0">
                  {user?.avatarUrl ? (
                    <Avatar src={user.avatarUrl} alt={user.name} size={40} />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center">
                      <PersonIcon size={20} className="text-[#7d8590]" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <MarkdownEditor
                    value={newComment}
                    onChange={setNewComment}
                    placeholder="Leave a comment"
                    minHeight="120px"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        handleSubmitComment();
                      }
                    }}
                  />

                  <div className="mt-3 flex justify-end items-center gap-2">
                    {isOpenStatus && (
                      <Button
                        variant="danger"
                        onClick={() => onUpdateStatus?.('closed')}
                      >
                        <IssueClosedIcon size={16} />
                        Close issue
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      onClick={handleSubmitComment}
                      disabled={!newComment.trim() || isSubmitting}
                    >
                      {isSubmitting ? 'Commenting...' : 'Comment'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-72 space-y-4">
              {/* Assignees */}
              <div className="border-b border-[#30363d] pb-4">
                <AssigneeSelector
                  selectedAssignee={issue.assignee?.name || ''}
                  onChange={(name) => {
                    onUpdateIssue?.(issue.title, issue.content, issue.labels || [], issue.projects || [], name);
                  }}
                />
              </div>

              {/* Labels */}
              <div className="border-b border-[#30363d] pb-4">
                <LabelSelector
                  selectedLabels={issue.labels || []}
                  onChange={(labels) => {
                    onUpdateIssue?.(issue.title, issue.content, labels, issue.projects || [], issue.assignee?.id);
                  }}
                />
              </div>

              {/* Projects */}
              <div className="border-b border-[#30363d] pb-4">
                <ProjectSelector
                  selectedProjects={issue.projects || []}
                  onChange={(projects) => {
                    onUpdateIssue?.(issue.title, issue.content, issue.labels || [], projects, issue.assignee?.id);
                  }}
                />
              </div>

              {/* Status (Admin Only) */}
              {user?.isAdmin && (
                <div className="border-b border-[#30363d] pb-4">
                  <div className="flex justify-between items-center mb-2">
                    <Text className="text-xs font-semibold text-[#7d8590]">Status</Text>
                  </div>
                  <ActionMenu>
                    <ActionMenu.Button variant="invisible" className="w-full justify-between text-sm text-white">
                      <span className="capitalize">{issue.status}</span>
                    </ActionMenu.Button>
                    <ActionMenu.Overlay>
                      <ActionList>
                        <ActionList.Item
                          selected={issue.status === 'open'}
                          onSelect={() => onUpdateStatus?.('open')}
                        >
                          <IssueOpenedIcon size={16} className="text-[#3fb950]" />
                          <span className="ml-2">Open</span>
                        </ActionList.Item>
                        <ActionList.Item
                          selected={issue.status === 'closed'}
                          onSelect={() => onUpdateStatus?.('closed')}
                        >
                          <IssueClosedIcon size={16} className="text-[#8957e5]" />
                          <span className="ml-2">Closed</span>
                        </ActionList.Item>
                      </ActionList>
                    </ActionMenu.Overlay>
                  </ActionMenu>
                </div>
              )}

              {/* Admin Actions */}
              {(user?.isAdmin || user?.id === issue.user?.id) && (
                <div className="pt-4 space-y-2">
                  {user?.isAdmin && onTogglePin && (
                    <Button
                      variant={issue.isPinned ? 'default' : 'invisible'}
                      onClick={onTogglePin}
                      className="w-full justify-start"
                    >
                      <PinIcon size={16} className={issue.isPinned ? 'text-white' : 'text-[#7d8590]'} />
                      {issue.isPinned ? 'Unpin Issue' : 'Pin Issue'}
                    </Button>
                  )}

                  {onDeleteIssue && (
                    <Button
                      variant="danger"
                      onClick={onDeleteIssue}
                      className="w-full justify-start"
                    >
                      <TrashIcon size={16} />
                      Delete Issue
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
          </motion.div>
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
}

function CommentItem({ comment, isOriginalPost, onReact, onReply, onEdit, onUpdateComment, onDelete, onDeleteComment, currentUserId, showReplies = true }: CommentItemProps) {
  const { user } = useAuth();
  const [visibleReplies, setVisibleReplies] = useState(5);
  const [showMenu, setShowMenu] = useState(false);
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
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
    setShowMenu(false);
  };

  return (
    <div className="group relative">
      <div className={`relative ${!isOriginalPost ? 'ml-0' : ''}`}>
        {/* Timeline connector line */}
        {!isOriginalPost && (
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-[#30363d] -z-10"></div>
        )}

        <div className="flex gap-4">
          {/* Avatar */}
          <div className="flex-shrink-0 relative z-10">
            <Avatar
              src={comment.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName)}&background=random`}
              alt={comment.authorName}
              size={40}
            />
          </div>

          {/* Comment Box */}
          <div className={`flex-1 min-w-0 border rounded-md ${isOriginalPost ? 'border-[#30363d] bg-[#0d1117]' : 'border-[#30363d] bg-[#0d1117]'}`}>
            {/* Header */}
            <div className="px-4 py-2 border-b border-[#30363d] bg-[#161b22] rounded-t-md flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-[#7d8590]">
                <span className="font-semibold text-[#adbac7]">{comment.authorName}</span>
                <span>commented {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                {comment.user?.isAdmin && (
                  <span className="px-1.5 py-0.5 rounded-full border border-[#30363d] text-xs font-medium text-[#7d8590]">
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
                  <div className="absolute right-0 top-full mt-0.5 w-64 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl p-2 hidden group-hover/reactions:grid grid-cols-4 gap-1 z-50 before:content-[''] before:absolute before:top-[-10px] before:left-0 before:right-0 before:h-[10px] before:bg-transparent">
                    {REACTION_EMOJIS.map(emoji => (
                      <motion.button
                        key={emoji}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onReact(comment.id, emoji)}
                        className={`p-2 hover:bg-[#30363d] rounded text-lg flex justify-center items-center ${comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId)
                            ? 'bg-[#1f6feb]/20 border border-[#1f6feb]/50'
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
            <div className="p-4 text-sm text-white overflow-hidden">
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
                <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-[#161b22] prose-pre:border prose-pre:border-[#30363d] prose-ul:list-disc prose-ol:list-decimal prose-ul:pl-4 prose-ol:pl-4">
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
                            ? 'bg-[#1f6feb]/20 border-[#1f6feb]/50 text-[#58a6ff]'
                            : 'bg-[#21262d] border-transparent text-gray-400 hover:bg-[#30363d]'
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
            <div className="bg-[#0d1117] border border-[#30363d] rounded-md p-3">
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
              {/* Vertical line for thread */}
              <div className="absolute left-[-20px] top-0 bottom-0 w-0.5 bg-[#30363d]"></div>

              {comment.replies.slice(0, visibleReplies).map(reply => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onReact={onReact}
                  onReply={onReply}
                  currentUserId={currentUserId}
                  onDeleteComment={onDeleteComment}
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
