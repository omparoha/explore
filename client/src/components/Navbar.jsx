import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  Sparkles,
  Briefcase,
  User,
  LogOut,
  Menu,
  X,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenChat }) {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-sm group-hover:scale-105 transition-transform">
            <Compass className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              EXPLORE
            </span>
            <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-teal-700">
              AI Travel Companion
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/planner" className={navLinkClass}>
                <Sparkles className="h-4 w-4" />
                AI Trip Planner
              </NavLink>
              <NavLink to="/trips" className={navLinkClass}>
                <Briefcase className="h-4 w-4" />
                My Trips
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                <User className="h-4 w-4" />
                Profile
              </NavLink>
            </>
          ) : (
            <>
              <a
                href="/#destinations"
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                Destinations
              </a>
              <a
                href="/#how-it-works"
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                How It Works
              </a>
              <a
                href="/#features"
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                Features
              </a>
              <NavLink to="/planner" className={navLinkClass}>
                <Sparkles className="h-4 w-4" />
                AI Planner
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {onOpenChat && (
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              AI Assistant
            </button>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {user?.name?.[0]?.toUpperCase() || 'T'}
                </span>
                <span className="max-w-[110px] truncate">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Dashboard
              </NavLink>
              <NavLink to="/planner" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                AI Trip Planner
              </NavLink>
              <NavLink to="/trips" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                My Trips
              </NavLink>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Profile
              </NavLink>
              {onOpenChat && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenChat();
                  }}
                  className="w-full text-left rounded-lg px-3 py-2 text-sm font-semibold text-teal-700 bg-teal-50"
                >
                  Open AI Travel Assistant
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/planner" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                AI Trip Planner
              </NavLink>
              <NavLink to="/login" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Sign in
              </NavLink>
              <NavLink to="/register" onClick={() => setMobileOpen(false)} className="block rounded-lg bg-teal-600 px-3 py-2 text-center text-sm font-semibold text-white">
                Get Started
              </NavLink>
            </>
          )}
        </div>
      )}
    </header>
  );
}
