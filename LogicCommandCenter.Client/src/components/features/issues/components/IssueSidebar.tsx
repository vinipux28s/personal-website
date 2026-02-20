/**
 * IssueSidebar - Right sidebar for issue detail and new issue pages
 * Extracts sidebar sections: Assignees, Labels, Projects, Milestone, Actions
 * Matches GitHub's exact sidebar layout with collapsible sections and gear icons
 */
import { ActionMenu, ActionList, Avatar } from '@primer/react';
import { GearIcon, ProjectIcon, TrashIcon, PinIcon } from '@primer/octicons-react';
import { LABEL_CONFIG, type CommentLabel, type Comment } from '../../../../types/guestbook';
import { LabelBadge } from './LabelBadge';

interface IssueSidebarProps {
  // Assignee
  assignee?: { name: string; avatarUrl?: string };
  onAssigneeChange?: (assignee: { name: string; avatarUrl?: string } | undefined) => void;
  currentUser?: { id: string; name: string; avatarUrl: string; isAdmin: boolean } | null;

  // Labels
  labels: string[];
  onLabelToggle?: (label: string) => void;

  // Projects
  projects?: string;
  onProjectChange?: (project: string) => void;

  // Actions (for existing issues only)
  showActions?: boolean;
  isPinned?: boolean;
  isLocked?: boolean;
  onTogglePin?: () => void;
  onToggleLock?: () => void;
  onDelete?: () => void;
  isAdmin?: boolean;

  // Mode
  mode?: 'detail' | 'create';
}

const PROJECT_OPTIONS = ['Personal Website', 'Logic Command Center', 'Side Projects', 'Learning'];

export function IssueSidebar({
  assignee,
  onAssigneeChange,
  currentUser,
  labels,
  onLabelToggle,
  projects,
  onProjectChange,
  showActions = false,
  isPinned = false,
  onTogglePin,
  onDelete,
  isAdmin = false,
  mode = 'detail',
}: IssueSidebarProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
      {/* Assignees */}
      <SidebarSection title="Assignees" icon={<GearIcon size={16} />}>
        {onAssigneeChange ? (
          <ActionMenu>
            <ActionMenu.Button
              variant="invisible"
              style={{ padding: '4px 0', color: 'var(--fgColor-muted)', fontWeight: 400, fontSize: '12px', width: '100%', textAlign: 'left' }}
            >
              {assignee ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Avatar
                    src={assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee.name)}&background=random`}
                    size={20}
                  />
                  <span style={{ color: 'var(--fgColor-default)', fontWeight: 600 }}>{assignee.name}</span>
                </div>
              ) : (
                'No one—assign yourself'
              )}
            </ActionMenu.Button>
            <ActionMenu.Overlay width="medium">
              <ActionList>
                <ActionList.Group title="Assign up to 10 people">
                  {currentUser && (
                    <ActionList.Item
                      onSelect={() => {
                        if (assignee?.name === currentUser.name) {
                          onAssigneeChange(undefined);
                        } else {
                          onAssigneeChange({ name: currentUser.name, avatarUrl: currentUser.avatarUrl });
                        }
                      }}
                    >
                      <ActionList.LeadingVisual>
                        <Avatar src={currentUser.avatarUrl} size={20} />
                      </ActionList.LeadingVisual>
                      {currentUser.name}
                      {assignee?.name === currentUser.name && (
                        <ActionList.TrailingVisual>✓</ActionList.TrailingVisual>
                      )}
                    </ActionList.Item>
                  )}
                </ActionList.Group>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        ) : (
          <div style={{ fontSize: '12px', color: 'var(--fgColor-muted)', padding: '4px 0' }}>
            {assignee ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Avatar
                  src={assignee.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(assignee.name)}&background=random`}
                  size={20}
                />
                <span style={{ color: 'var(--fgColor-default)', fontWeight: 600 }}>{assignee.name}</span>
              </div>
            ) : (
              'No one assigned'
            )}
          </div>
        )}

        {/* Self-assign shortcut */}
        {mode === 'create' && !assignee && currentUser && onAssigneeChange && (
          <button
            onClick={() => onAssigneeChange({ name: currentUser.name, avatarUrl: currentUser.avatarUrl })}
            style={{
              background: 'none', border: 'none', color: 'var(--fgColor-accent)', fontSize: '12px',
              cursor: 'pointer', padding: '2px 0', textAlign: 'left',
            }}
          >
            assign yourself
          </button>
        )}
      </SidebarSection>

      {/* Labels */}
      <SidebarSection title="Labels" icon={<GearIcon size={16} />}>
        {onLabelToggle ? (
          <ActionMenu>
            <ActionMenu.Button
              variant="invisible"
              style={{ padding: '4px 0', color: 'var(--fgColor-muted)', fontWeight: 400, fontSize: '12px', width: '100%', textAlign: 'left' }}
            >
              {labels.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {labels.map(l => <LabelBadge key={l} label={l} size="small" />)}
                </div>
              ) : (
                'None yet'
              )}
            </ActionMenu.Button>
            <ActionMenu.Overlay width="medium">
              <ActionList selectionVariant="multiple">
                <ActionList.Group title="Apply labels to this issue">
                  {(Object.keys(LABEL_CONFIG) as CommentLabel[]).map(label => (
                    <ActionList.Item
                      key={label}
                      selected={labels.includes(label)}
                      onSelect={() => onLabelToggle(label)}
                    >
                      <ActionList.LeadingVisual>
                        <span style={{
                          display: 'inline-block', width: '14px', height: '14px', borderRadius: '50%',
                          backgroundColor: LABEL_CONFIG[label].color,
                        }} />
                      </ActionList.LeadingVisual>
                      <span style={{ textTransform: 'capitalize' }}>{label}</span>
                      <ActionList.Description>{LABEL_CONFIG[label].description}</ActionList.Description>
                    </ActionList.Item>
                  ))}
                </ActionList.Group>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', padding: '4px 0' }}>
            {labels.length > 0 ? (
              labels.map(l => <LabelBadge key={l} label={l} size="small" />)
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)' }}>None yet</span>
            )}
          </div>
        )}
      </SidebarSection>

      {/* Projects */}
      <SidebarSection title="Projects" icon={<GearIcon size={16} />}>
        {onProjectChange ? (
          <ActionMenu>
            <ActionMenu.Button
              variant="invisible"
              style={{ padding: '4px 0', color: 'var(--fgColor-muted)', fontWeight: 400, fontSize: '12px', width: '100%', textAlign: 'left' }}
            >
              {projects || 'None yet'}
            </ActionMenu.Button>
            <ActionMenu.Overlay width="medium">
              <ActionList selectionVariant="single">
                <ActionList.Group title="Set project">
                  {PROJECT_OPTIONS.map(p => (
                    <ActionList.Item
                      key={p}
                      selected={projects === p}
                      onSelect={() => onProjectChange(projects === p ? '' : p)}
                    >
                      <ActionList.LeadingVisual>
                        <ProjectIcon size={16} />
                      </ActionList.LeadingVisual>
                      {p}
                    </ActionList.Item>
                  ))}
                </ActionList.Group>
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        ) : (
          <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)', padding: '4px 0' }}>
            {projects || 'None yet'}
          </span>
        )}
      </SidebarSection>

      {/* Milestone */}
      <SidebarSection title="Milestone" icon={<GearIcon size={16} />}>
        <span style={{ fontSize: '12px', color: 'var(--fgColor-muted)', padding: '4px 0' }}>
          No milestone
        </span>
      </SidebarSection>

      {/* Actions (detail mode only) */}
      {showActions && isAdmin && (
        <div style={{ borderTop: '1px solid var(--borderColor-default)', paddingTop: '16px', marginTop: '8px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: 'none', border: 'none', color: 'var(--fgColor-muted)',
                  cursor: 'pointer', padding: '4px 0', fontSize: '12px', textAlign: 'left',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--fgColor-accent)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
              >
                <PinIcon size={16} />
                {isPinned ? 'Unpin issue' : 'Pin issue'}
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: 'none', border: 'none', color: 'var(--fgColor-danger)',
                  cursor: 'pointer', padding: '4px 0', fontSize: '12px', textAlign: 'left',
                }}
              >
                <TrashIcon size={16} />
                Delete issue
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Sidebar Section Wrapper */
function SidebarSection({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ borderBottom: '1px solid var(--borderColor-default)', padding: '16px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--fgColor-muted)' }}>
          {title}
        </span>
        {icon && (
          <span style={{ color: 'var(--fgColor-muted)', cursor: 'pointer', display: 'flex' }}>
            {icon}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export { PROJECT_OPTIONS };
