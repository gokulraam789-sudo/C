import { useState } from 'react';
import { NavLink, Link, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FilePlus, ListChecks, MapPin, Bell, User, Inbox, BarChart3, ClipboardList, Building2, Users, Settings, History, Flag,
  Menu, X, LogOut, Globe, Map as MapIcon,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { homePath } from '../utils/helpers';

const NAV = {
  citizen: [
    { to: '/citizen', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true },
    { to: '/citizen/report', label: 'Report an Issue', short: 'Report', icon: FilePlus },
    { to: '/citizen/complaints', label: 'My Complaints', short: 'Mine', icon: ListChecks },
    { to: '/citizen/map', label: 'Nearby Issues', short: 'Nearby', icon: MapPin },
    { to: '/citizen/notifications', label: 'Notifications', short: 'Alerts', icon: Bell, badge: true },
    { to: '/citizen/profile', label: 'Profile', short: 'Profile', icon: User, desktopOnly: true },
  ],
  department: [
    { to: '/department', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/department/notifications', label: 'Notifications', icon: Bell, badge: true },    
    { to: '/department/complaints', label: 'Complaints', icon: Inbox },
    { to: '/department/nearby', label: 'Nearby Complaints', icon: MapPin },
    { to: '/department/performance', label: 'Performance', icon: BarChart3 },
  ],
  admin: [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: true },
    { to: '/admin/complaints', label: 'Manage Complaints', icon: ClipboardList },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/fake-complaints', label: 'Fake Complaints', icon: Flag },
    { to: '/admin/account-history', label: 'Account History', icon: History },
    { to: '/admin/all-complaints', label: 'Complaints', icon: Inbox },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};
const PUBLIC_LINKS = [
  { to: '/public', label: 'Public Dashboard', icon: Globe, end: true },
  { to: '/public/map', label: 'Public Civic Map', icon: MapIcon },
];
const ROLE_LABEL = { citizen: 'Citizen', department: 'Department', admin: 'Administrator' };

// Buttons of the mobile bottom bar for the admin (the citizen bar is built from NAV.citizen)
const ADMIN_BOTTOM = [
  { to: '/admin', short: 'Home', icon: LayoutDashboard, end: true },
  { to: '/admin/fake-complaints', short: 'Fake Complaints', icon: Flag },
  { to: '/admin/account-history', short: 'Account History', icon: History },
  { to: '/admin/complaints', short: 'Manage Complaints', icon: ClipboardList },
];

// Buttons of the mobile bottom bar for the department
const DEPARTMENT_BOTTOM = [
  { to: '/department', short: 'Home', icon: LayoutDashboard, end: true },
  { to: '/department/complaints', short: 'Complaints', icon: Inbox },
  { to: '/department/nearby', short: 'Nearby Complaints', icon: MapPin },
  { to: '/department/performance', short: 'Performance', icon: BarChart3 },
];

const linkCls = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded px-3 text-sm font-bold focus-visible:outline-white ${isActive ? 'bg-green-700 text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white'}`;

/** Blocks access unless logged in with an allowed role. */
export function RequireRole({ roles }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (!roles.includes(user.role)) return <Navigate to={homePath(user.role)} replace />;
  return <RoleLayout role={user.role} />;
}

function RoleLayout({ role }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const unread = useApi(() => api.getNotifications(user.id), [user.id]);
  const unreadCount = (unread.data || []).filter((n) => !n.read).length;
  const items = NAV[role];
  const bottomItems = role === 'citizen' ? items.filter((i) => !i.desktopOnly) : role === 'admin' ? ADMIN_BOTTOM : role === 'department' ? DEPARTMENT_BOTTOM : null;  
  const bottom = !!bottomItems;
  const Links = ({ onClick }) => (
    <>
      <ul className="space-y-1">
        {items.map((it) => (
          <li key={it.to}>
            <NavLink to={it.to} end={it.end} className={linkCls} onClick={onClick}>
              <it.icon size={18} aria-hidden="true" /> {it.label}
              {it.badge && unreadCount > 0 && <span className="ml-auto rounded bg-red-600 px-1.5 text-xs text-white">{unreadCount}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="mb-1 mt-5 px-3 text-xs font-bold text-blue-200">Public pages</p>
      <ul className="space-y-1">
        {PUBLIC_LINKS.map((it) => (
          <li key={it.to}><NavLink to={it.to} end={it.end} className={linkCls} onClick={onClick}><it.icon size={18} aria-hidden="true" /> {it.label}</NavLink></li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to main content</a>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy-700 px-3 text-white md:px-5">
        <div className="flex items-center gap-2">
          <button type="button" className="flex h-11 w-11 items-center justify-center md:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu /></button>
          <Link to={homePath(role)} aria-label="CivicLoop home"><Logo light /></Link>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="hidden text-right sm:block"><p className="font-bold leading-tight">{user.name}</p><p className="text-xs text-blue-200">{ROLE_LABEL[role]}</p></div>
                    {role !== 'citizen' && (
            <Link to={`/${role}/notifications`} className="relative flex h-11 w-11 items-center justify-center" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}>
              <Bell size={20} aria-hidden="true" />
              {unreadCount > 0 && <span className="absolute right-1 top-1 rounded bg-red-600 px-1 text-[10px] font-bold text-white">{unreadCount}</span>}
            </Link>
          )}
          {role === 'citizen' && (
            <Link to="/citizen/profile" className="flex h-11 w-11 items-center justify-center md:hidden" aria-label="Profile"><User size={20} /></Link>
          )}
          <button type="button" onClick={() => { logout(); nav('/login'); }} className="flex min-h-[44px] items-center gap-1 rounded border border-white/40 px-3 text-sm font-bold hover:bg-white/10"><LogOut size={16} aria-hidden="true" /><span className="hidden sm:inline">Log out</span><span className="sr-only sm:hidden">Log out</span></button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-navy-800 bg-navy-700 p-3 md:block" aria-label="Main navigation">
          <Links />
        </aside>
        <main id="main" className={`min-w-0 flex-1 p-4 md:p-6 ${bottom ? 'pb-24 md:pb-6' : ''}`}><Outlet /></main>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-navy-700 p-3">
            <div className="mb-3 flex items-center justify-between"><Logo light /><button className="flex h-11 w-11 items-center justify-center text-white" aria-label="Close menu" onClick={() => setOpen(false)}><X /></button></div>
            <Links onClick={() => setOpen(false)} />
          </div>
        </div>
      )}

      {bottom && (
        <nav className={`fixed bottom-0 left-0 right-0 z-30 grid ${bottomItems.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} border-t border-gray-300 bg-white md:hidden`} aria-label={`${ROLE_LABEL[role]} navigation`}>
          {bottomItems.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => `relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-center text-[11px] font-bold leading-tight ${isActive ? 'text-navy' : 'text-gray-600'}`}>
              <it.icon size={20} aria-hidden="true" />{it.short}
              {it.badge && unreadCount > 0 && <span className="absolute right-4 top-1 rounded bg-red-600 px-1 text-[10px] text-white">{unreadCount}</span>}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}

export function PublicLayout() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to main content</a>
      <header className="bg-navy-700 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link to="/public" aria-label="CivicLoop public dashboard"><Logo light /></Link>
          <nav aria-label="Public navigation" className="flex flex-wrap items-center gap-1 text-sm font-bold">
            {PUBLIC_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `flex min-h-[44px] items-center rounded px-3 ${isActive ? 'bg-white text-navy' : 'hover:bg-white/10'}`}>{l.label}</NavLink>
            ))}
            {user ? (
              <Link to={homePath(user.role)} className="flex min-h-[44px] items-center rounded border border-white/50 px-3 hover:bg-white/10">My dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="flex min-h-[44px] items-center rounded border border-white/50 px-3 hover:bg-white/10">Log in</Link>
                <Link to="/register" className="flex min-h-[44px] items-center rounded bg-white px-3 text-navy">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl p-4 md:p-6"><Outlet /></main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-gray-500">CivicLoop is an independent civic accountability platform for Chennai. Only anonymised, public-safe data is shown here.</footer>
    </div>
  );
}

export function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-navy-700 px-4 py-3"><Link to="/public" aria-label="CivicLoop"><Logo light /></Link></header>
      <main className="mx-auto w-full max-w-md flex-1 p-4 py-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mb-5 mt-1 text-sm text-gray-600">{subtitle}</p>}
        <div className="card p-5">{children}</div>
        <p className="mt-4 text-center text-sm"><Link className="underline text-navy" to="/public">View the public dashboard without logging in</Link></p>
      </main>
    </div>
  );
}