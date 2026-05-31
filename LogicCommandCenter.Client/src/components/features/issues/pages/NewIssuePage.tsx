/**
 * NewIssuePage - Full-page GitHub new issue creation form
 * Pixel-perfect recreation of GitHub's /issues/new page
 * Features: markdown editor with toolbar, write/preview tabs, sidebar selectors,
 *           auto-resize textarea, file attachment dropzone
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ThemeProvider,
  BaseStyles,
  Button,
  IconButton,
  Avatar,
  ActionMenu,
  ActionList,
  TextInput,
  UnderlineNav,
} from '@primer/react';
import {
  GearIcon,
  MarkdownIcon,
  PaperclipIcon,
  ImageIcon,
} from '@primer/octicons-react';
import { toast } from 'sonner';
import { useAuth } from '../../../../context/AuthContext';
import { apiConfig } from '../../../../api/config';
import { RepoHeader } from '../components/RepoHeader';
import { MarkdownEditor } from '../MarkdownEditor';
import { LABEL_CONFIG, OWNER_ASSIGNEE } from '../../../../types/guestbook';
import type { CommentLabel, CreateCommentRequest } from '../../../../types/guestbook';
import '../github-dark-theme.css';

export function NewIssuePage() {
  const navigate = useNavigate();
  const { user, login, token } = useAuth();

  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sidebar selections
  const [selectedLabels, setSelectedLabels] = useState<CommentLabel[]>([]);
  // TODO: wire up project selection UI
  const [selectedProjects] = useState<string[]>([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string | undefined>();

  // Dropzone
  const [isDragging, setIsDragging] = useState(false);
  const dropzoneRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea height
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (textareaRef.current && activeTab === 'write') {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.max(200, textareaRef.current.scrollHeight) + 'px';
    }
  }, [content, activeTab]);

  // Drag & Drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const fileNames = files.map(f => f.name).join(', ');
      setContent(prev => prev + `\n\n> Attached: ${fileNames}\n`);
      toast.info(`File attachment placeholder added for: ${fileNames}`);
    }
  }, []);

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error('Please sign in to create an issue'); return; }
    if (!title.trim()) { toast.error('Please add a title'); return; }
    if (!content.trim()) { toast.error('Please add a description'); return; }

    setIsSubmitting(true);
    try {
      const request: CreateCommentRequest = {
        title: title.trim(),
        content: content.trim(),
        labels: selectedLabels.length > 0 ? selectedLabels : ['feedback'],
        projects: selectedProjects,
        assigneeId: selectedAssigneeId,
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(request),
      });

      if (!response.ok) throw new Error('Failed to create issue');

      const created = await response.json();
      toast.success('Issue created successfully');
      navigate(`/issues/${created.id}`);
    } catch (error) {
      console.error('Failed to create issue:', error);
      toast.error('Failed to create issue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ThemeProvider preventSSRMismatch nightScheme="dark_tritanopia" colorMode="night">
      <BaseStyles>
        <div className="primer-wrapper github-issues-app" style={{ minHeight: '100vh' }}>
          <RepoHeader activeTab="issues" />

          {/* Content */}
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px 32px' }}>
            {!user ? (
              // Not Signed In
              <div style={{ textAlign: 'center', padding: '64px 0' }}>
                <span style={{ fontSize: '20px', color: 'var(--fgColor-default)', display: 'block', marginBottom: '16px' }}>
                  Sign in to create an issue
                </span>
                <Button variant="primary" onClick={() => login('github')} style={{ backgroundColor: '#238636' }}>
                  Sign in with GitHub
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div style={{ display: 'flex', gap: '24px' }}>

                  {/* Avatar */}
                  <div style={{ flexShrink: 0, paddingTop: '4px' }}>
                    <span style={{ border: '2px solid var(--borderColor-muted)', borderRadius: '50%', display: 'inline-block' }}>
                      <Avatar
                        src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                        size={40}
                      />
                    </span>
                  </div>

                  {/* Main Form */}
                  <div style={{ flex: 1, minWidth: 0 }}>

                    {/* Title */}
                    <div style={{ marginBottom: '8px' }}>
                      <TextInput
                        block
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Title"
                        aria-label="Issue Title"
                        required
                        style={{
                          fontSize: '14px', paddingTop: '5px', paddingBottom: '5px', paddingLeft: '12px', paddingRight: '12px',
                          backgroundColor: 'var(--bgColor-canvas-inset)', borderColor: 'var(--borderColor-default)',
                        }}
                      />
                    </div>

                    {/* Editor Container */}
                    <div
                      ref={dropzoneRef}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      style={{
                        border: `1px solid ${isDragging ? '#1f6feb' : 'var(--borderColor-default)'}`,
                        borderRadius: '6px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bgColor-canvas-default)',
                        transition: 'border-color 0.2s',
                        boxShadow: isDragging ? '0 0 0 3px rgba(31,111,235,0.3)' : 'none',
                      }}
                    >
                      {/* Write/Preview Tabs */}
                      <div style={{
                        borderBottom: '1px solid var(--borderColor-default)',
                        backgroundColor: 'var(--bgColor-canvas-subtle)',
                        padding: '0 4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}>
                        <UnderlineNav aria-label="Comment">
                          <UnderlineNav.Item
                            aria-current={activeTab === 'write' ? 'page' : undefined}
                            onSelect={() => setActiveTab('write')}
                          >Write</UnderlineNav.Item>
                          <UnderlineNav.Item
                            aria-current={activeTab === 'preview' ? 'page' : undefined}
                            onSelect={() => setActiveTab('preview')}
                          >Preview</UnderlineNav.Item>
                        </UnderlineNav>
                      </div>

                      {/* Editor / Preview */}
                      <div style={{ padding: '8px' }}>
                        {activeTab === 'write' ? (
                          <MarkdownEditor
                            value={content}
                            onChange={setContent}
                            placeholder="Leave a comment"
                            minHeight="300px"
                          />
                        ) : (
                          <div style={{ padding: '16px', minHeight: '300px' }} className="markdown-body">
                            {content.trim() ? (
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                            ) : (
                              <span style={{ color: 'var(--fgColor-muted)', fontStyle: 'italic' }}>Nothing to preview</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Drop Zone Indicator */}
                      {isDragging && (
                        <div style={{
                          padding: '16px 24px',
                          backgroundColor: 'rgba(31, 111, 235, 0.1)',
                          borderTop: '1px dashed #1f6feb',
                          display: 'flex', alignItems: 'center', gap: '8px',
                          color: 'var(--fgColor-accent)', fontSize: '14px',
                        }}>
                          <ImageIcon size={16} />
                          Drop files here to attach them
                        </div>
                      )}

                      {/* Footer */}
                      <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '6px 12px',
                        borderTop: '1px solid var(--borderColor-default)',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              toast.info('File attachment is a placeholder');
                            }}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '4px',
                              fontSize: '12px', color: 'var(--fgColor-muted)',
                              background: 'none', border: 'none', cursor: 'pointer',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                          >
                            <PaperclipIcon size={14} />
                            Attach files by dragging & dropping, selecting or pasting them.
                          </button>
                        </div>
                        <a
                          href="https://docs.github.com/en/get-started/writing-on-github"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)', textDecoration: 'none' }}
                        >
                          <MarkdownIcon size={14} />
                          Markdown is supported
                        </a>
                      </div>
                    </div>

                    {/* Submit Buttons */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                      <Button
                        variant="default"
                        onClick={() => navigate('/issues')}
                        type="button"
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="primary"
                        type="submit"
                        disabled={isSubmitting || !title.trim()}
                        style={{
                          backgroundColor: '#238636',
                          color: 'white',
                        }}
                      >
                        {isSubmitting ? 'Submitting...' : 'Submit new issue'}
                      </Button>
                    </div>
                  </div>

                  {/* Sidebar */}
                  <div style={{ width: '296px', flexShrink: 0 }}>
                    {/* Assignees */}
                    <SidebarSelect title="Assignees">
                      <ActionMenu>
                        <ActionMenu.Anchor>
                          <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage assignees"
                            style={{ position: 'absolute', top: 0, right: 0, color: 'var(--fgColor-muted)' }} />
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <ActionList selectionVariant="multiple">
                            <ActionList.Item
                              selected={selectedAssigneeId === OWNER_ASSIGNEE.id}
                              onSelect={() => setSelectedAssigneeId(selectedAssigneeId === OWNER_ASSIGNEE.id ? undefined : OWNER_ASSIGNEE.id)}
                            >
                              <ActionList.LeadingVisual>
                                <Avatar src={OWNER_ASSIGNEE.avatarUrl} size={20} />
                              </ActionList.LeadingVisual>
                              {OWNER_ASSIGNEE.name}
                            </ActionList.Item>
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                      {selectedAssigneeId ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                          <Avatar src={OWNER_ASSIGNEE.avatarUrl} size={20} />
                          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--fgColor-default)' }}>{OWNER_ASSIGNEE.name}</span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>
                          No one—
                          <button
                            type="button"
                            onClick={() => setSelectedAssigneeId(OWNER_ASSIGNEE.id)}
                            style={{ background: 'none', border: 'none', color: 'var(--fgColor-muted)', cursor: 'pointer', fontSize: '12px', padding: 0 }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                          >assign yourself</button>
                        </span>
                      )}
                    </SidebarSelect>

                    {/* Labels */}
                    <SidebarSelect title="Labels">
                      <ActionMenu>
                        <ActionMenu.Anchor>
                          <IconButton icon={GearIcon} variant="invisible" size="small" aria-label="Manage labels"
                            style={{ position: 'absolute', top: 0, right: 0, color: 'var(--fgColor-muted)' }} />
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay width="small">
                          <ActionList selectionVariant="multiple">
                            {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map(label => (
                              <ActionList.Item
                                key={label}
                                selected={selectedLabels.includes(label)}
                                onSelect={() => {
                                  setSelectedLabels(prev =>
                                    prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]
                                  );
                                }}
                              >
                                <ActionList.LeadingVisual>
                                  <div style={{
                                    width: '14px', height: '14px', borderRadius: '50%',
                                    backgroundColor: getLabelHexColor(label),
                                  }} />
                                </ActionList.LeadingVisual>
                                {label}
                                <ActionList.Description>{LABEL_CONFIG[label]?.description}</ActionList.Description>
                              </ActionList.Item>
                            ))}
                          </ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                        {selectedLabels.length > 0 ? selectedLabels.map(label => {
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
                    </SidebarSelect>

                    {/* Projects - placeholder */}
                    <SidebarSelect title="Projects">
                      <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>None yet</span>
                    </SidebarSelect>

                    {/* Milestone - placeholder */}
                    <SidebarSelect title="Milestone">
                      <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>No milestone</span>
                    </SidebarSelect>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </BaseStyles>
    </ThemeProvider>
  );
}

// ─── Sidebar Section ─────────────────────────────────────────────────────────
function SidebarSelect({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="group" style={{ position: 'relative', borderBottom: '1px solid var(--borderColor-default)', paddingBottom: '16px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--fgColor-muted)' }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

function getLabelHexColor(label: string): string {
  const colors: Record<string, string> = {
    bug: '#d73a4a', suggestion: '#a371f7', feedback: '#0969da',
    question: '#d4a72c', feature: '#238636',
  };
  return colors[label.toLowerCase()] || '#6e7681';
}
