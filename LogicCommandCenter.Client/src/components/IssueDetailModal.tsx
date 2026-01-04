import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  X, MessageSquare, Bug, Lightbulb, HelpCircle, Sparkles, 
  CheckCircle, Circle, User as UserIcon, Tag, Folder,
  Smile, ChevronDown, MoreHorizontal, Bold, Italic, Code, Link as LinkIcon, List, ListOrdered, Heading1, Heading2, Heading3, Edit2, Trash2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatDistanceToNow } from 'date-fns';
import type { Comment, CommentLabel } from '../types/guestbook';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const LABEL_ICONS: Record<CommentLabel, React.ReactNode> = {
  feedback: <MessageSquare className="h-3 w-3" />,
  bug: <Bug className="h-3 w-3" />,
  suggestion: <Lightbulb className="h-3 w-3" />,
  question: <HelpCircle className="h-3 w-3" />,
  feature: <Sparkles className="h-3 w-3" />,
};

const LABEL_COLORS: Record<CommentLabel, { bg: string, text: string, border: string }> = {
  feedback: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  bug: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
  suggestion: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20' },
  question: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20' },
  feature: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
};

interface IssueDetailModalProps {
  issue: Comment;
  isOpen: boolean;
  onClose: () => void;
  onAddComment: (content: string, parentId?: number) => Promise<void>;
  onReact: (commentId: number, emoji: string) => Promise<void>;
  onUpdateStatus?: (status: string) => Promise<void>;
  onUpdateIssue?: (title: string, content: string, label: CommentLabel, project?: string, assigneeId?: string) => Promise<void>;
  onDeleteIssue?: () => Promise<void>;
  onDeleteComment?: (commentId: number) => Promise<void>;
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
  onDeleteComment
}: IssueDetailModalProps) {
  const { user } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  
  // Inline editing states
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editingSidebar, setEditingSidebar] = useState<'assignee' | 'label' | 'project' | 'status' | null>(null);
  
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editLabel, setEditLabel] = useState<CommentLabel>(issue.label);
  const [editProject, setEditProject] = useState(issue.project || '');
  const [editAssigneeId, setEditAssigneeId] = useState(issue.assignee?.id || '');
  const [isSaving, setIsSaving] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditTitle(issue.title || '');
    setEditContent(issue.content);
    setEditLabel(issue.label);
    setEditProject(issue.project || '');
    setEditAssigneeId(issue.assignee?.id || '');
  }, [issue]);

  const handleUpdateField = async (field: 'title' | 'content' | 'label' | 'project' | 'assignee') => {
    if (!onUpdateIssue) return;
    setIsSaving(true);
    try {
      await onUpdateIssue(
        field === 'title' ? editTitle : issue.title,
        field === 'content' ? editContent : issue.content,
        field === 'label' ? editLabel : issue.label,
        field === 'project' ? editProject : (issue.project || ''),
        field === 'assignee' ? (editAssigneeId || undefined) : (issue.assignee?.id || undefined)
      );
      
      if (field === 'title') setIsEditingTitle(false);
      if (field === 'content') setIsEditingDescription(false);
      
      toast.success('Updated successfully');
    } catch (error) {
      toast.error('Failed to update');
    } finally {
      setIsSaving(false);
    }
  };

  // Markdown formatting helpers
  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = newComment.substring(start, end);
    const beforeText = newComment.substring(0, start);
    const afterText = newComment.substring(end);

    const newText = beforeText + prefix + selectedText + suffix + afterText;
    setNewComment(newText);

    // Set cursor position after the inserted markdown
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + prefix.length + selectedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleBold = () => insertMarkdown('**', '**');
  const handleItalic = () => insertMarkdown('*', '*');
  const handleCode = () => insertMarkdown('`', '`');
  const handleLink = () => insertMarkdown('[', '](url)');
  const handleOrderedList = () => insertMarkdown('1. ');
  const handleUnorderedList = () => insertMarkdown('- ');
  const handleHeading = (level: number) => insertMarkdown('#'.repeat(level) + ' ');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const value = textarea.value;
      const currentLineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.substring(currentLineStart, start);

      // Check for list pattern
      const unorderedMatch = currentLine.match(/^(\s*)[-*+]\s/);
      const orderedMatch = currentLine.match(/^(\s*)(\d+)\.\s/);

      if (unorderedMatch) {
        e.preventDefault();
        const indent = unorderedMatch[1];
        insertMarkdown(`\n${indent}- `);
      } else if (orderedMatch) {
        e.preventDefault();
        const indent = orderedMatch[1];
        const num = parseInt(orderedMatch[2]);
        insertMarkdown(`\n${indent}${num + 1}. `);
      }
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
      toast.success('Comment added');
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
                      className="flex-1 bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-1 text-xl font-semibold text-white focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff]"
                    />
                    <button
                      onClick={() => handleUpdateField('title')}
                      className="px-3 py-1 text-sm font-medium bg-[#238636] text-white rounded-md hover:bg-[#2ea043]"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setIsEditingTitle(false);
                        setEditTitle(issue.title || '');
                      }}
                      className="px-3 py-1 text-sm font-medium text-gray-400 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <h2 className="text-2xl font-semibold text-white">
                      {issue.title || 'Untitled Issue'}
                    </h2>
                    {(user?.id === issue.user?.id || user?.isAdmin) && (
                      <button
                        onClick={() => setIsEditingTitle(true)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-[#58a6ff] transition-opacity"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
                <span className="text-2xl font-light text-gray-500">#{issue.id}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${isOpenStatus ? 'bg-[#238636] text-white border-transparent' : 'bg-[#8957e5] text-white border-transparent'}`}>
                  {isOpenStatus ? <Circle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                  <span className="capitalize">{issue.status}</span>
                </span>
                <span className="font-medium text-white">{issue.authorName}</span>
                <span>opened this issue {formatDistanceToNow(createdDate, { addSuffix: true })}</span>
                <span>·</span>
                <span>{issue.replies?.length || 0} comments</span>
                
                {(user?.isAdmin || user?.id === issue.user?.id) && (
                   <button 
                     onClick={onDeleteIssue}
                     className="ml-auto text-red-400 hover:text-red-300 text-xs flex items-center gap-1"
                   >
                     <X className="h-3 w-3" /> Delete Issue
                   </button>
                )}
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
              {isEditingDescription ? (
                <div className="bg-[#0d1117] border border-[#30363d] rounded-md p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Description</label>
                    <textarea
                      ref={editTextareaRef}
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                      className="w-full h-40 bg-[#0d1117] border border-[#30363d] rounded-md px-3 py-2 text-white focus:border-[#58a6ff] focus:ring-1 focus:ring-[#58a6ff] font-mono text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => {
                        setIsEditingDescription(false);
                        setEditContent(issue.content);
                      }}
                      className="px-3 py-1.5 text-sm font-medium text-gray-400 hover:text-white transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => handleUpdateField('content')}
                      disabled={isSaving}
                      className="px-3 py-1.5 text-sm font-medium bg-[#238636] text-white rounded-md hover:bg-[#2ea043] transition-colors disabled:opacity-50"
                    >
                      {isSaving ? 'Saving...' : 'Update Comment'}
                    </button>
                  </div>
                </div>
              ) : (
                <CommentItem 
                  comment={issue} 
                  isOriginalPost={true} 
                  onReact={onReact}
                  currentUserId={user?.id}
                  showReplies={false}
                  onEdit={
                    (user && ((issue.user?.id && String(user.id).toLowerCase() === String(issue.user.id).toLowerCase()) || user.isAdmin)) 
                      ? () => setIsEditingDescription(true) 
                      : undefined
                  }
                  onDelete={
                    (user && ((issue.user?.id && String(user.id).toLowerCase() === String(issue.user.id).toLowerCase()) || user.isAdmin)) 
                      ? onDeleteIssue 
                      : undefined
                  }
                />
              )}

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
                  onDelete={
                    (user && ((reply.user?.id && String(user.id).toLowerCase() === String(reply.user.id).toLowerCase()) || user.isAdmin)) 
                      ? () => onDeleteComment?.(reply.id)
                      : undefined
                  }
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
                  <div className="bg-[#0d1117] border border-[#30363d] rounded-md overflow-hidden focus-within:border-[#58a6ff] focus-within:ring-1 focus-within:ring-[#58a6ff]">
                    <div className="bg-[#161b22] px-2 py-2 border-b border-[#30363d] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPreview(false)}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${!showPreview ? 'bg-[#30363d] text-white' : 'text-gray-400 hover:text-white'}`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPreview(true)}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${showPreview ? 'bg-[#30363d] text-white' : 'text-gray-400 hover:text-white'}`}
                        >
                          Preview
                        </button>
                      </div>
                      {!showPreview && (
                        <div className="flex items-center gap-1">
                          <button onClick={handleBold} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Bold">
                            <Bold className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={handleItalic} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Italic">
                            <Italic className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={handleCode} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Code">
                            <Code className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={handleLink} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Link">
                            <LinkIcon className="h-3.5 w-3.5" />
                          </button>
                          <div className="w-px h-4 bg-[#30363d] mx-1" />
                          <button onClick={handleUnorderedList} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Bullet List">
                            <List className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={handleOrderedList} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Numbered List">
                            <ListOrdered className="h-3.5 w-3.5" />
                          </button>
                          <div className="w-px h-4 bg-[#30363d] mx-1" />
                          <button onClick={() => handleHeading(1)} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Heading 1">
                            <Heading1 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleHeading(2)} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Heading 2">
                            <Heading2 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleHeading(3)} className="p-1 text-gray-400 hover:text-white rounded hover:bg-[#30363d]" title="Heading 3">
                            <Heading3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    {showPreview ? (
                      <div className="p-4 min-h-[120px] prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-[#161b22] prose-pre:border prose-pre:border-[#30363d] prose-ul:list-disc prose-ol:list-decimal prose-ul:pl-4 prose-ol:pl-4">
                        {newComment ? (
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{newComment}</ReactMarkdown>
                        ) : (
                          <span className="text-gray-500 italic">Nothing to preview</span>
                        )}
                      </div>
                    ) : (
                      <textarea
                        ref={textareaRef}
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Leave a comment"
                        className="w-full bg-[#0d1117] text-white p-4 min-h-[120px] focus:outline-none text-sm font-mono"
                      />
                    )}
                    
                    <div className="bg-[#161b22] px-4 py-2 border-t border-[#30363d] flex justify-end items-center gap-2">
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
            </div>

            {/* Sidebar */}
            <div className="w-full lg:w-72 space-y-6">
              {/* Assignees */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <div 
                  className="flex justify-between items-center mb-2 text-sm font-semibold text-gray-400 hover:text-[#58a6ff] cursor-pointer group"
                  onClick={() => setEditingSidebar(editingSidebar === 'assignee' ? null : 'assignee')}
                >
                  <span>Assignees</span>
                  <Tag className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                
                {editingSidebar === 'assignee' && (
                  <div className="absolute top-8 left-0 z-20 w-64 bg-[#161b22] border border-[#30363d] rounded-md shadow-xl p-2">
                    <div className="text-xs font-semibold text-gray-400 mb-2 px-2">Set Assignee ID</div>
                    <input 
                      type="text" 
                      value={editAssigneeId} 
                      onChange={e => setEditAssigneeId(e.target.value)}
                      placeholder="User ID (GUID)"
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-2 py-1 text-white text-xs mb-2"
                    />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingSidebar(null)} className="text-xs text-gray-400">Cancel</button>
                      <button onClick={() => handleUpdateField('assignee')} className="text-xs text-[#58a6ff]">Save</button>
                    </div>
                  </div>
                )}

                {issue.assignee ? (
                  <div className="flex items-center gap-2 text-sm text-white">
                    {issue.assignee.avatarUrl ? (
                      <img src={issue.assignee.avatarUrl} alt={issue.assignee.name} className="h-5 w-5 rounded-full" />
                    ) : (
                      <div className="h-5 w-5 rounded-full bg-[#21262d] flex items-center justify-center">
                        <UserIcon className="h-3 w-3 text-gray-400" />
                      </div>
                    )}
                    <span>{issue.assignee.name}</span>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic">No one assigned</div>
                )}
              </div>

              {/* Labels */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <div 
                  className="flex justify-between items-center mb-2 text-sm font-semibold text-gray-400 hover:text-[#58a6ff] cursor-pointer group"
                  onClick={() => setEditingSidebar(editingSidebar === 'label' ? null : 'label')}
                >
                  <span>Labels</span>
                  <Tag className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                {editingSidebar === 'label' && (
                  <div className="absolute top-8 left-0 z-20 w-64 bg-[#161b22] border border-[#30363d] rounded-md shadow-xl p-2">
                    <div className="text-xs font-semibold text-gray-400 mb-2 px-2">Select Label</div>
                    <div className="space-y-1">
                      {(Object.keys(LABEL_ICONS) as CommentLabel[]).map(label => (
                        <button
                          key={label}
                          onClick={() => { setEditLabel(label); handleUpdateField('label'); }}
                          className={`w-full text-left px-2 py-1 rounded hover:bg-[#30363d] text-sm flex items-center gap-2 ${editLabel === label ? 'text-[#58a6ff]' : 'text-gray-300'}`}
                        >
                          {LABEL_ICONS[label]}
                          <span className="capitalize">{label}</span>
                          {editLabel === label && <CheckCircle className="h-3 w-3 ml-auto" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${LABEL_COLORS[issue.label]?.bg} ${LABEL_COLORS[issue.label]?.text} border ${LABEL_COLORS[issue.label]?.border}`}>
                    {LABEL_ICONS[issue.label]}
                    <span className="capitalize">{issue.label}</span>
                  </span>
                </div>
              </div>

              {/* Projects */}
              <div className="border-b border-[#30363d] pb-4 relative">
                <div 
                  className="flex justify-between items-center mb-2 text-sm font-semibold text-gray-400 hover:text-[#58a6ff] cursor-pointer group"
                  onClick={() => setEditingSidebar(editingSidebar === 'project' ? null : 'project')}
                >
                  <span>Projects</span>
                  <Folder className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                {editingSidebar === 'project' && (
                  <div className="absolute top-8 left-0 z-20 w-64 bg-[#161b22] border border-[#30363d] rounded-md shadow-xl p-2">
                    <div className="text-xs font-semibold text-gray-400 mb-2 px-2">Set Project</div>
                    <input 
                      type="text" 
                      value={editProject} 
                      onChange={e => setEditProject(e.target.value)}
                      placeholder="Project name"
                      className="w-full bg-[#0d1117] border border-[#30363d] rounded-md px-2 py-1 text-white text-xs mb-2"
                    />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingSidebar(null)} className="text-xs text-gray-400">Cancel</button>
                      <button onClick={() => handleUpdateField('project')} className="text-xs text-[#58a6ff]">Save</button>
                    </div>
                  </div>
                )}

                <div className="text-sm text-white">
                  {issue.project || <span className="text-gray-500 italic">None yet</span>}
                </div>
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
                        {['open', 'in-progress', 'resolved', 'closed'].map(status => (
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
  onEdit?: () => void;
  onDelete?: () => void;
  currentUserId?: string;
  showReplies?: boolean;
}

function CommentItem({ comment, isOriginalPost, onReact, onReply, onEdit, onDelete, currentUserId, showReplies = true }: CommentItemProps) {
  const [visibleReplies, setVisibleReplies] = useState(5);

  // Let's handle replies-to-replies (depth > 1)
  const hasReplies = showReplies && comment.replies && comment.replies.length > 0;
  
  const REACTION_EMOJIS = ['👍', '👎', '😄', '🎉', '😕', '❤️', '🚀', '👀'];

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
            {comment.user?.avatarUrl ? (
              <img src={comment.user.avatarUrl} alt={comment.authorName} className="h-10 w-10 rounded-full border border-[#30363d]" />
            ) : (
              <div className="h-10 w-10 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center">
                <UserIcon className="h-5 w-5 text-gray-400" />
              </div>
            )}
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
                  <div className="absolute right-0 top-full mt-0.5 w-64 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl p-2 hidden group-hover/reactions:grid grid-cols-4 gap-1 z-50 before:content-[''] before:absolute before:top-[-10px] before:left-0 before:right-0 before:h-[10px] before:bg-transparent">
                    {REACTION_EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        onClick={() => onReact(comment.id, emoji)}
                        className={`p-2 hover:bg-[#30363d] rounded text-lg flex justify-center items-center ${
                          comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId) 
                            ? 'bg-[#1f6feb]/20 border border-[#1f6feb]/50' 
                            : ''
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
                {onReply && (
                  <button className="p-1 text-gray-400 hover:text-white rounded-md hover:bg-[#30363d]">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                )}
                {onEdit && (
                  <button onClick={onEdit} className="p-1 text-gray-400 hover:text-white rounded-md hover:bg-[#30363d]" title="Edit">
                    <Edit2 className="h-4 w-4" />
                  </button>
                )}
                {onDelete && (
                  <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-400 rounded-md hover:bg-[#30363d]" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 text-sm text-white overflow-hidden">
              <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-[#161b22] prose-pre:border prose-pre:border-[#30363d] prose-ul:list-disc prose-ol:list-decimal prose-ul:pl-4 prose-ol:pl-4">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                >
                  {isOriginalPost 
                    ? comment.content.split('\n').slice(1).join('\n') // Skip title line for original post
                    : comment.content
                  }
                </ReactMarkdown>
              </div>
            </div>

            {/* Reactions & Footer */}
            <div className="px-4 py-2 flex items-center gap-2 flex-wrap">
              {/* Reaction Pills */}
              {(() => {
                const reactionCounts = comment.reactions?.reduce((acc, r) => {
                  acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>);

                return Object.entries(reactionCounts || {}).map(([emoji, count]) => {
                  const hasReacted = comment.reactions?.some(r => r.emoji === emoji && r.userId === currentUserId);
                  return (
                    <button
                      key={emoji}
                      onClick={() => onReact(comment.id, emoji)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                        hasReacted 
                          ? 'bg-[#1f6feb]/20 border-[#1f6feb]/50 text-[#58a6ff]' 
                          : 'bg-[#21262d] border-transparent text-gray-400 hover:bg-[#30363d]'
                      }`}
                    >
                      <span>{emoji}</span>
                      <span>{count}</span>
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        </div>

        {/* Nested Replies (Recursive) */}
        {hasReplies && (
          <div className="mt-4 ml-10 space-y-4">
             {/* "Nested issues need to be displayed EXACTLY like parent ones - by default closed, but on click expanded" */}
             {/* I'll interpret this as: The container for replies is collapsible? Or each reply is collapsible? */}
             {/* Given the "Load more" requirement, I'll show a list. */}
             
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
