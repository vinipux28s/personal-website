import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, CheckCircle, Circle, User as UserIcon, Tag, Folder,
  Smile, ChevronDown, MoreHorizontal, Bold, Italic, Code, Link as LinkIcon, List, ListOrdered, Heading1, Heading2, Heading3, Edit2, Trash2, Pin
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatDistanceToNow } from 'date-fns';
import type { Comment, CommentLabel } from '../types/guestbook';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { LabelSelector } from './selectors/LabelSelector';
import { ProjectSelector } from './selectors/ProjectSelector';
import { AssigneeSelector } from './selectors/AssigneeSelector';
import { MarkdownEditor } from './MarkdownEditor';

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
  const [isSaving, setIsSaving] = useState(false);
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

    setIsSaving(true);
    try {
      await onUpdateIssue(
        editTitle,
        issue.content,
        issue.labels || [issue.label],
        issue.projects || (issue.project ? [issue.project] : []),
        issue.assignee?.id
      );
      setIsEditingTitle(false);
      // toast.success('Title updated');
    } catch (error) {
      toast.error('Failed to update title');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateDescription = async (commentId: number, content: string) => {
    if (!onUpdateIssue) return;
    try {
      await onUpdateIssue(
        issue.title,
        content,
        issue.labels || [issue.label],
        issue.projects || (issue.project ? [issue.project] : []),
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={handleBackdropClick}>
      <motion.div 
        ref={modalRef}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#0d1117] w-full max-w-5xl rounded-xl border border-[#30363d] shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-[#30363d]">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {isEditingTitle ? (
                  <div className="flex items-center gap-2 w-full">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={handleUpdateTitle}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleUpdateTitle();
                        }
                      }}
                      className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1 text-xl font-semibold text-white focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff]"
                      autoFocus
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <h2 
                      className={`text-2xl font-semibold text-white ${user?.id === issue.user?.id || user?.isAdmin ? 'cursor-pointer hover:text-[#58a6ff] transition-colors' : ''}`}
                      onClick={() => (user?.id === issue.user?.id || user?.isAdmin) && setIsEditingTitle(true)}
                    >
                      {issue.title || issue.content.split('\n')[0].replace(/^Title:\s*/i, '') || 'Untitled Issue'}
                    </h2>
                  </div>
                )}
                <span className="text-2xl font-light text-gray-500">#{issue.id}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${isOpenStatus ? 'bg-[#238636] text-white border-transparent' : 'bg-[#8957e5] text-white border-transparent'}`}>
                  {isOpenStatus ? (
                    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor">
                      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1"/>
                      <circle cx="8" cy="8" r="3" fill="currentColor"/>
                    </svg>
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  <span className="capitalize">{issue.status}</span>
                </span>
                <span className="font-medium text-white">{issue.authorName}</span>
                <span>opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })}</span>
                <span>·</span>
                <span>{issue.replies?.length || 0} comments</span>
              </div>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
              <X className="h-6 w-6" />
            </button>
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
                    <img src={user.avatarUrl} alt={user.name} className="h-10 w-10 rounded-full border border-[#30363d]" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center">
                      <UserIcon className="h-5 w-5 text-gray-400" />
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
                  
                  <div className="mt-2 flex justify-end items-center gap-2">
                    {isOpenStatus && (
                      <button 
                        onClick={() => onUpdateStatus?.('closed')}
                        className="px-4 py-1.5 text-sm font-medium text-[#f85149] hover:bg-[#f85149]/10 rounded-md border border-[#30363d] transition-colors flex items-center gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Close issue
                      </button>
                    )}
                    <button
                      onClick={handleSubmitComment}
                      disabled={!newComment.trim() || isSubmitting}
                      className="px-4 py-1.5 text-sm font-medium text-white bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
                    >
                      {isSubmitting ? 'Commenting...' : 'Comment'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-72 space-y-6">
              {/* Assignees */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <AssigneeSelector 
                  selectedAssignee={issue.assignee?.name || ''}
                  onChange={(name) => {
                    onUpdateIssue?.(issue.title, issue.content, issue.label, issue.project, name);
                  }}
                />
              </div>

              {/* Labels */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <LabelSelector 
                  selectedLabels={issue.labels || [issue.label]}
                  onChange={(labels) => {
                    onUpdateIssue?.(issue.title, issue.content, labels, issue.projects || (issue.project ? [issue.project] : []), issue.assignee?.id);
                  }}
                />
              </div>

              {/* Projects */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <ProjectSelector 
                  selectedProjects={issue.projects || (issue.project ? [issue.project] : [])}
                  onChange={(projects) => {
                    onUpdateIssue?.(issue.title, issue.content, issue.labels || [issue.label], projects, issue.assignee?.id);
                  }}
                />
              </div>

              {/* Status (Admin Only) */}
              {user?.isAdmin && (
                <div className="border-b border-[#30363d] pb-4 relative">
                  <div 
                    className="flex justify-between items-center mb-2 text-sm font-semibold text-gray-400 hover:text-[#58a6ff] cursor-pointer group"
                    onClick={() => setEditingSidebar(editingSidebar === 'status' ? null : 'status')}
                  >
                    <span>Status</span>
                    <Tag className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  {editingSidebar === 'status' && (
                    <div className="absolute top-8 left-0 z-20 w-64 bg-[#161b22] border border-[#30363d] rounded-md shadow-xl p-2">
                      <div className="text-xs font-semibold text-gray-400 mb-2 px-2">Set Status</div>
                      <div className="space-y-1">
                        {['open', 'closed'].map(status => (
                          <button
                            key={status}
                            onClick={async () => { 
                                if (onUpdateStatus) {
                                    await onUpdateStatus(status);
                                    setEditingSidebar(null);
                                }
                            }}
                            className={`w-full text-left px-2 py-1 rounded hover:bg-[#30363d] text-sm flex items-center gap-2 ${issue.status === status ? 'text-[#58a6ff]' : 'text-gray-300'}`}
                          >
                            <span className="capitalize">{status}</span>
                            {issue.status === status && <CheckCircle className="h-3 w-3 ml-auto" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-sm text-white capitalize">
                    {issue.status}
                  </div>
                </div>
              )}

              {/* Admin Actions */}
              {(user?.isAdmin || user?.id === issue.user?.id) && (
                <div className="pt-4 space-y-2 border-t border-[#30363d]">
                  {user?.isAdmin && onTogglePin && (
                    <button
                      onClick={onTogglePin}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        issue.isPinned 
                          ? 'bg-[#30363d] text-white hover:bg-[#30363d]/80' 
                          : 'text-gray-400 hover:text-white hover:bg-[#30363d]'
                      }`}
                    >
                      <Pin className={`h-4 w-4 ${issue.isPinned ? 'fill-white' : ''}`} />
                      {issue.isPinned ? 'Unpin Issue' : 'Pin Issue'}
                    </button>
                  )}
                  
                  {onDeleteIssue && (
                    <button
                        onClick={onDeleteIssue}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-colors"
                    >
                        <Trash2 className="h-4 w-4" />
                        Delete Issue
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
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
            <img 
              src={comment.user?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName)}&background=random`}
              alt={comment.authorName} 
              className="h-10 w-10 rounded-full border border-[#30363d]" 
              onError={(e) => {
                e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.authorName)}&background=random`;
              }}
            />
          </div>

          {/* Comment Box */}
          <div className={`flex-1 min-w-0 border rounded-md ${isOriginalPost ? 'border-[#30363d] bg-[#0d1117]' : 'border-[#30363d] bg-[#0d1117]'}`}>
            {/* Header */}
            <div className={`px-4 py-2 border-b border-[#30363d] bg-[#161b22] rounded-t-md flex items-center justify-between`}>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <span className="font-semibold text-white">{comment.authorName}</span>
                <span>commented {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                {comment.user?.isAdmin && (
                  <span className="px-1.5 py-0.5 rounded-full border border-[#30363d] text-xs font-medium text-gray-400">
                    Owner
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="relative group/reactions">
                  <button className="p-1 text-gray-400 hover:text-white rounded-md hover:bg-[#30363d]">
                    <Smile className="h-4 w-4" />
                  </button>
                  {/* Emoji Picker Popup */}
                  <AnimatePresence>
                    <div className="absolute right-0 top-full mt-0.5 w-64 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl p-2 hidden group-hover/reactions:grid grid-cols-4 gap-1 z-50 before:content-[''] before:absolute before:top-[-10px] before:left-0 before:right-0 before:h-[10px] before:bg-transparent">
                      {REACTION_EMOJIS.map(emoji => (
                        <motion.button
                          key={emoji}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => onReact(comment.id, emoji)}
                          className={`p-2 hover:bg-[#30363d] rounded text-lg flex justify-center items-center ${
                            comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId) 
                              ? 'bg-[#1f6feb]/20 border border-[#1f6feb]/50' 
                              : ''
                          }`}
                        >
                          {emoji}
                        </motion.button>
                      ))}
                    </div>
                  </AnimatePresence>
                </div>
                
                {onEdit && (
                  <button onClick={onEdit} className="p-1 text-gray-400 hover:text-white rounded-md hover:bg-[#30363d]" title="Edit">
                    <Edit2 className="h-4 w-4" />
                  </button>
                )}

                {/* More Menu (Reply, Delete) */}
                {user && (
                  <div className="relative" ref={menuRef}>
                    <button 
                      onClick={() => setShowMenu(!showMenu)}
                      className="p-1 text-gray-400 hover:text-white rounded-md hover:bg-[#30363d]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                    
                    <AnimatePresence>
                      {showMenu && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="absolute right-0 top-full mt-1 w-32 bg-[#161b22] border border-[#30363d] rounded-md shadow-xl py-1 z-50"
                        >
                          {onReply && (
                            <button 
                              onClick={() => { setIsReplying(true); setShowMenu(false); }}
                              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#30363d] hover:text-white"
                            >
                              Reply
                            </button>
                          )}
                          {/* Edit Button */}
                          {(onEdit || (onUpdateComment && (comment.user?.id === currentUserId || comment.user?.isAdmin))) && (
                            <button 
                              onClick={() => { 
                                if (onEdit) onEdit(); 
                                else {
                                    setEditContent(comment.content);
                                    setIsEditing(true);
                                }
                                setShowMenu(false); 
                              }}
                              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-[#30363d] hover:text-white"
                            >
                              Edit
                            </button>
                          )}
                          {(canDelete && (onDelete || onDeleteComment)) && (
                            <button 
                              onClick={handleDelete}
                              className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-[#30363d] hover:text-red-300"
                            >
                              Delete
                            </button>
                          )}
                          {!onReply && !onEdit && !(onUpdateComment && (comment.user?.id === currentUserId || comment.user?.isAdmin)) && !(canDelete && (onDelete || onDeleteComment)) && (
                            <div className="px-4 py-2 text-xs text-gray-500 text-center">
                              No available options
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 text-sm text-white overflow-hidden">
              {isEditing ? (
                <div className="space-y-2">
                    <MarkdownEditor
                        value={editContent}
                        onChange={setEditContent}
                        minHeight="100px"
                    />
                    <div className="flex justify-end gap-2">
                        <button 
                            onClick={() => setIsEditing(false)}
                            className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleUpdateSubmit}
                            className="px-3 py-1.5 text-xs font-medium bg-[#238636] text-white rounded-md hover:bg-[#2ea043]"
                        >
                            Update
                        </button>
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
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                          hasReacted 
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
          <div className="ml-14 mt-2 mb-4">
             <div className="bg-[#0d1117] border border-[#30363d] rounded-md p-2">
                <textarea
                  value={replyContent}
                  onChange={e => setReplyContent(e.target.value)}
                  placeholder="Write a reply..."
                  className="w-full bg-transparent text-white text-sm focus:outline-none min-h-[80px]"
                  autoFocus
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button 
                    onClick={() => setIsReplying(false)}
                    className="px-3 py-1 text-xs font-medium text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleReplySubmit}
                    disabled={!replyContent.trim()}
                    className="px-3 py-1 text-xs font-medium bg-[#238636] text-white rounded-md hover:bg-[#2ea043] disabled:opacity-50"
                  >
                    Reply
                  </button>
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
                  <button 
                    onClick={() => setVisibleReplies(prev => prev + 5)}
                    className="ml-4 text-xs text-[#58a6ff] hover:underline flex items-center gap-1 mt-2"
                  >
                    <ChevronDown className="h-3 w-3" />
                    Load more replies ({comment.replies.length - visibleReplies} remaining)
                  </button>
                )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
