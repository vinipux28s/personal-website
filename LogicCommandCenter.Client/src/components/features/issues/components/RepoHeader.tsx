import { ExploreTrigger } from '../../../ui/ExploreTrigger';
import { useNavigate } from 'react-router-dom';
import { Avatar, ActionMenu, ActionList } from '@primer/react';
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
import { useSiteLocale } from '../../../../i18n/locale-context';
import { portfolioHref } from '../../../../lib/portfolio-routing';

interface RepoHeaderProps {
  activeTab?: 'code' | 'issues' | 'pull-requests' | 'actions' | 'projects' | 'wiki' | 'security' | 'insights' | 'settings';
  issueCount?: number;
}

export function RepoHeader({ activeTab = 'issues', issueCount = 0 }: RepoHeaderProps) {
  const navigate = useNavigate();
  const { user, openAuthModal, logout } = useAuth();
  const { locale } = useSiteLocale();

  const tabs = [
    { id: 'code', label: 'Code', icon: CodeIcon, path: portfolioHref(locale) },
    { id: 'issues', label: 'Issues', icon: IssueOpenedIcon, path: '/issues', count: issueCount },
    { id: 'pull-requests', label: 'Pull requests', icon: GitPullRequestIcon, path: '#' },
    { id: 'actions', label: 'Actions', icon: PlayIcon, path: '#' },
    { id: 'projects', label: 'Projects', icon: TableIcon, path: '#' },
    { id: 'wiki', label: 'Wiki', icon: BookIcon, path: '#' },
    { id: 'security', label: 'Security', icon: ShieldIcon, path: '#' },
    { id: 'insights', label: 'Insights', icon: GraphIcon, path: '#' },
    { id: 'settings', label: 'Settings', icon: GearIcon, path: '#' },
  ] as const;

  return (
    <>
      <div className="border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.assign(portfolioHref(locale))}
              className="flex items-center rounded-lg border border-white/10 bg-white/5 p-2 text-white/80 transition-colors hover:border-[#0070f3]/40 hover:bg-[#0070f3]/10 hover:text-white"
            >
              <MarkGithubIcon size={20} />
            </button>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#66c7ff]">Feedback Grid</span>
              <span className="text-sm font-medium text-white/90">Community signals and issue tracking</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ExploreTrigger />
            {user ? (
              <ActionMenu>
                <ActionMenu.Anchor>
                  <button className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-white/80 transition-colors hover:border-[#0070f3]/35 hover:bg-white/10">
                    <Avatar src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`} size={22} />
                    <span className="hidden text-xs font-medium sm:inline">{user.name}</span>
                    <TriangleDownIcon size={12} />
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
                onClick={() => openAuthModal('login')}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#0070f3]/35 hover:bg-[#0070f3]/10"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="border-b border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent">
        <div className="mx-auto max-w-7xl px-4 pb-1 pt-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0070f3]/10 text-[#66c7ff]">
              <RepoIcon size={16} />
            </div>
            <span className="text-xl">
              <button
                onClick={() => window.location.assign(portfolioHref(locale))}
                className="bg-transparent p-0 font-normal text-[#66c7ff] transition-colors hover:text-white"
              >
                vinipux28
              </button>
              <span className="mx-1 text-white/30">/</span>
              <button
                onClick={() => window.location.assign(portfolioHref(locale))}
                className="bg-transparent p-0 font-semibold text-white transition-colors hover:text-[#66c7ff]"
              >
                personal-website
              </button>
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Public
            </span>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <ActionPill icon={<EyeIcon size={16} />} label="Watch" />
              <ActionPill icon={<RepoForkedIcon size={16} />} label="Fork" />
              <ActionPill icon={<StarIcon size={16} />} label="Star" />
            </div>
          </div>

          <nav className="overflow-x-auto">
            <div className="flex min-w-max items-center gap-1">
              {tabs.map(tab => {
                const isActive = tab.id === activeTab;
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (tab.path !== '#') navigate(tab.path);
                    }}
                    className={`flex items-center gap-2 rounded-t-2xl border px-4 py-3 text-sm transition-all ${
                      isActive
                        ? 'border-white/10 border-b-transparent bg-white/[0.06] font-semibold text-white shadow-[0_-1px_0_rgba(255,255,255,0.06)]'
                        : 'border-transparent text-white/50 hover:bg-white/[0.04] hover:text-white/80'
                    } ${tab.path === '#' ? 'cursor-default opacity-45' : ''}`}
                  >
                    <Icon size={16} />
                    {tab.label}
                    {tab.count !== undefined && tab.count > 0 && (
                      <span className="min-w-5 rounded-full bg-[#0070f3]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8bd6ff]">
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}

function ActionPill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/65 transition-colors hover:border-[#0070f3]/35 hover:bg-[#0070f3]/10 hover:text-white">
      {icon}
      {label}
    </button>
  );
}
