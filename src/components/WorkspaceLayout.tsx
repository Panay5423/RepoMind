import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { getAccountDisplayEmail, getAccountDisplayName } from '../lib/userDisplay.ts';
import { ThemeToggle } from './ThemeToggle.tsx';

interface WorkspaceLayoutProps {
  breadcrumbs: Array<{ label: string; to?: string }>;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkspaceLayout({ breadcrumbs, actions, children }: WorkspaceLayoutProps) {
  const { user, logout, connectGitHub } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/repositories', label: 'Repositories', icon: FolderGit2 },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#DCEAF7] w-[248px]">
      <div>
        <div className="flex items-center justify-between h-16 px-5 border-b border-[#DCEAF7]">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#172B45] whitespace-nowrap shrink-0"
          >
            RepoMind
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-[#71849B] hover:text-[#172B45] p-1"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EAF4FF] text-[#155AA8] border border-[#DCEAF7]'
                      : 'text-[#71849B] hover:text-[#172B45] hover:bg-[#F5F9FF]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="px-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate('/repositories?import=open');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Analyze Codebase</span>
          </button>
        </div>
      </div>

      <div className="p-3 border-t border-[#DCEAF7] space-y-3">
        {user?.githubConnected ? (
          <div className="px-3 py-2 rounded-lg bg-[#F5F9FF] border border-[#DCEAF7]">
            <div className="flex items-center gap-2 text-xs text-[#405873]">
              <GitBranch className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="truncate font-medium">@{user.githubUsername}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#71849B]">GitHub OAuth linked</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void connectGitHub()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#405873] border border-[#DCEAF7] hover:bg-[#EAF4FF] transition-colors whitespace-nowrap"
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            <span>Connect GitHub</span>
          </button>
        )}

        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#172B45] truncate">{getAccountDisplayName(user)}</p>
            <p className="text-xs text-[#71849B] truncate">{getAccountDisplayEmail(user)}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 text-[#71849B] hover:text-[#172B45] rounded-lg hover:bg-[#F5F9FF] transition-colors shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F9FF] text-[#172B45] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#172B45]/25 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[#DCEAF7] bg-white/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#71849B] hover:text-[#172B45] rounded-lg"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              {breadcrumbs.map((crumb, i) => (
                <React.Fragment key={crumb.label}>
                  {i > 0 && <span className="text-[#9BB0C7]">/</span>}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="text-[#71849B] hover:text-[#155AA8] transition-colors truncate whitespace-nowrap"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-[#172B45] font-medium truncate whitespace-nowrap">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle compact />
            {actions && <div className="flex items-center gap-3">{actions}</div>}
          </div>
        </header>

        <main className="workspace-main flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
