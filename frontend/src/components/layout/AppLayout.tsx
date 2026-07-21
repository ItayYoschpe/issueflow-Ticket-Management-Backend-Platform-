import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  ScrollText,
  AtSign,
  LogOut,
  Menu,
  Workflow,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/context/AuthContext';
import { RoleBadge } from '@/components/ui/Badge';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/mentions', label: 'My Mentions', icon: AtSign },
];

const adminNavItems = [
  { to: '/users', label: 'Users', icon: Users },
  { to: '/audit-log', label: 'Audit Log', icon: ScrollText },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Workflow className="h-6 w-6 text-brand-600" />
          <span className="text-lg font-semibold text-slate-900">IssueFlow</span>
        </div>
        <button
          onClick={() => setMobileNavOpen((v) => !v)}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      <aside
        className={clsx(
          'w-full flex-shrink-0 flex-col border-r border-slate-200 bg-white md:flex md:w-64',
          mobileNavOpen ? 'flex' : 'hidden',
        )}
      >
        <div className="hidden items-center gap-2 border-b border-slate-200 px-5 py-4 md:flex">
          <Workflow className="h-6 w-6 text-brand-600" />
          <span className="text-lg font-semibold text-slate-900">IssueFlow</span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} onClick={() => setMobileNavOpen(false)} />
          ))}

          {isAdmin && (
            <>
              <p className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Admin
              </p>
              {adminNavItems.map((item) => (
                <NavItem
                  key={item.to}
                  {...item}
                  onClick={() => setMobileNavOpen(false)}
                />
              ))}
            </>
          )}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900">{user?.fullName}</p>
              <p className="text-xs text-slate-500">@{user?.username}</p>
            </div>
            {user && <RoleBadge role={user.role} />}
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  end,
  onClick,
}: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        clsx(
          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-brand-50 text-brand-700'
            : 'text-slate-600 hover:bg-slate-100',
        )
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  );
}
