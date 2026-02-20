/**
 * RepoHeader - GitHub repository header with navigation tabs
 * Matches GitHub's exact layout: owner/repo, tabs (Code, Issues, Pull requests, etc.)
 */
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  ActionMenu,
  ActionList,
} from '@primer/react';
import {
  RepoIcon,
  CodeIcon,
  IssueOpenedIcon,
  GitPullRequestIcon,
  PlayIcon,
  TableIcon,
  BookIcon,
  ShieldIcon,
  GraphIcon,
  GearIcon,
  StarIcon,
  RepoForkedIcon,
  EyeIcon,
  TriangleDownIcon,
  MarkGithubIcon,
  SignOutIcon,
} from '@primer/octicons-react';
import { useAuth } from '../../../../context/AuthContext';

interface RepoHeaderProps {
  activeTab?: 'code' | 'issues' | 'pull-requests' | 'actions' | 'projects' | 'wiki' | 'security' | 'insights' | 'settings';
  issueCount?: number;
}

export function RepoHeader({ activeTab = 'issues', issueCount = 0 }: RepoHeaderProps) {
  const navigate = useNavigate();
  const { user, login, logout } = useAuth();

  const tabs = [
    { id: 'code', label: 'Code', icon: CodeIcon, path: '/' },
    { id: 'issues', label: 'Issues', icon: IssueOpenedIcon, path: '/issues', count: issueCount },
    { id: 'pull-requests', label: 'Pull requests', icon: GitPullRequestIcon, path: '#' },
    { id: 'actions', label: 'Actions', icon: PlayIcon, path: '#' },
    { id: 'projects', label: 'Projects', icon: TableIcon, path: '#' },
    { id: 'wiki', label: 'Wiki', icon: BookIcon, path: '#' },
    { id: 'security', label: 'Security', icon: ShieldIcon, path: '#' },
    { id: 'insights', label: 'Insights', icon: GraphIcon, path: '#' },
    { id: 'settings', label: 'Settings', icon: GearIcon, path: '#' },
  ];

  return (
    <>
      {/* ─── Global Nav Bar ─────────────────────────────────────────────── */}
      <div style={{
        backgroundColor: '#010409',
        borderBottom: '1px solid var(--borderColor-muted)',
        padding: '0 16px',
        height: '48px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={() => navigate('/')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
          >
            <MarkGithubIcon size={32} fill="#e6edf3" />
          </button>
          <span style={{ color: 'var(--fgColor-default)', fontSize: '14px', fontWeight: 600 }}>
            Dashboard
          </span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {user ? (
            <ActionMenu>
              <ActionMenu.Anchor>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Avatar src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`} size={20} />
                  <TriangleDownIcon size={12} fill="#7d8590" />
                </button>
              </ActionMenu.Anchor>
              <ActionMenu.Overlay width="auto">
                <ActionList>
                  <ActionList.Item disabled>
                    Signed in as <strong>{user.name}</strong>
                  </ActionList.Item>
                  <ActionList.Divider />
                  <ActionList.Item variant="danger" onSelect={logout}>
                    <ActionList.LeadingVisual><SignOutIcon size={16} /></ActionList.LeadingVisual>
                    Sign out
                  </ActionList.Item>
                </ActionList>
              </ActionMenu.Overlay>
            </ActionMenu>
          ) : (
            <button
              onClick={() => login('github')}
              style={{
                fontSize: '12px', padding: '3px 12px', borderRadius: '6px',
                border: '1px solid var(--borderColor-default)',
                backgroundColor: 'var(--bgColor-canvas-subtle)', color: 'var(--fgColor-default)',
                cursor: 'pointer',
              }}
            >
              Sign in
            </button>
          )}
        </div>
      </div>

      {/* ─── Repo Header ─────────────────────────────────────────────────── */}
      <div style={{
        backgroundColor: 'var(--bgColor-canvas-default)',
        borderBottom: '1px solid var(--borderColor-default)',
        padding: '16px 32px 0',
      }}>
        {/* Repo Name Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', maxWidth: '1280px', margin: '0 auto 16px' }}>
          <RepoIcon size={16} fill="var(--fgColor-muted)" />
          <span style={{ fontSize: '20px' }}>
            <button
              onClick={() => navigate('/')}
              style={{
                color: 'var(--fgColor-accent)', fontWeight: 400,
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', padding: 0,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
              onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
            >
              vinipux28
            </button>
            <span style={{ color: 'var(--fgColor-muted)', margin: '0 4px' }}>/</span>
            <button
              onClick={() => navigate('/')}
              style={{
                color: 'var(--fgColor-accent)', fontWeight: 600,
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', padding: 0,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
              onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
            >
              personal-website
            </button>
          </span>
          <span style={{
            fontSize: '12px', color: 'var(--fgColor-muted)',
            border: '1px solid var(--borderColor-default)',
            borderRadius: '2em', padding: '0 7px', lineHeight: '18px',
          }}>
            Public
          </span>

          {/* Right side: Watch, Fork, Star */}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)', padding: '3px 12px', borderRadius: '6px', border: '1px solid var(--borderColor-default)', backgroundColor: 'var(--bgColor-canvas-subtle)', cursor: 'pointer' }}>
              <EyeIcon size={16} /> Watch
            </button>
            <button style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)', padding: '3px 12px', borderRadius: '6px', border: '1px solid var(--borderColor-default)', backgroundColor: 'var(--bgColor-canvas-subtle)', cursor: 'pointer' }}>
              <RepoForkedIcon size={16} /> Fork
            </button>
            <button style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--fgColor-muted)', padding: '3px 12px', borderRadius: '6px', border: '1px solid var(--borderColor-default)', backgroundColor: 'var(--bgColor-canvas-subtle)', cursor: 'pointer' }}>
              <StarIcon size={16} /> Star
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ maxWidth: '1280px', margin: '0 auto', overflow: 'auto' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0',
          }}>
            {tabs.map(tab => {
              const isActive = tab.id === activeTab;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (tab.path !== '#') navigate(tab.path);
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 16px',
                    fontSize: '14px',
                    color: isActive ? 'var(--fgColor-default)' : 'var(--fgColor-muted)',
                    fontWeight: isActive ? 600 : 400,
                    background: 'none',
                    border: 'none',
                    borderBottom: isActive ? '2px solid #f78166' : '2px solid transparent',
                    cursor: tab.path !== '#' ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                    borderRadius: 0,
                    marginBottom: '-1px',
                    transition: 'color 0.1s',
                    opacity: tab.path === '#' ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--fgColor-default)'; }}
                  onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--fgColor-muted)'; }}
                >
                  <Icon size={16} />
                  {tab.label}
                  {tab.count !== undefined && tab.count > 0 && (
                    <span style={{
                      fontSize: '12px',
                      backgroundColor: 'var(--bgColor-neutral-muted)',
                      borderRadius: '2em',
                      padding: '0 6px',
                      minWidth: '20px',
                      textAlign: 'center',
                      lineHeight: '18px',
                    }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}
