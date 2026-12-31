import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  X,
  MessageSquare,
  Globe,
  Shield,
  HelpCircle,
  Info,
  User,
  Settings,
  History,
  LogOut,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { useSessionStore } from '@/store/useSessionStore';
import { cn } from '@/lib/utils';
import { Logo } from '../brand/Logo';

const navLinks = [
  { to: '/', label: 'Home', end: true, icon: null },
  { to: '/how-it-works', label: 'How It Works', icon: HelpCircle },
  { to: '/globe', label: 'Explore Globe', icon: Globe },
  { to: '/safety', label: 'Safety', icon: Shield },
  { to: '/about', label: 'About', icon: Info },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useSessionStore();
  const navigate = useNavigate();

  const handleStartChat = () => {
    setMobileOpen(false);
    navigate('/matching');
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 bg-midnight-950/8 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex ">
          <Logo />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'relative rounded-xl px-4 py-2 text-sm font-medium',
                  'border transition-all duration-300 ease-out',
                  'focus-ring',
                  isActive
                    ? 'border-white/20 bg-white/[0.09] text-white shadow-[0_0_15px_rgba(255,255,255,0.07),inset_0_0_12px_rgba(255,255,255,0.03)]'
                    : 'border-transparent text-slate-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white hover:shadow-[0_0_18px_rgba(255,255,255,0.08),inset_0_0_12px_rgba(255,255,255,0.035)]'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-midnight-800/80 px-3 py-1.5 text-sm text-slate-100 hover:border-cyan-400/35 transition-colors focus-ring"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400/30 to-indigo-400/30 text-xs font-semibold text-cyan-200">
                  {user.displayName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{user.displayName}</span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-52 rounded-2xl glass-panel border border-white/12 p-1.5 shadow-2xl"
                  >
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/[0.06]"
                    >
                      <User className="h-4 w-4 text-slate-400" /> Profile
                    </Link>
                    <Link
                      to="/history"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/[0.06]"
                    >
                      <History className="h-4 w-4 text-slate-400" /> Chat History
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/[0.06]"
                    >
                      <Settings className="h-4 w-4 text-slate-400" /> Settings
                    </Link>
                    {(user.role === 'admin' || user.role === 'moderator') && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-amber-200 hover:bg-amber-400/10"
                      >
                        <ShieldAlert className="h-4 w-4 text-amber-300" /> Admin Panel
                      </Link>
                    )}
                    <div className="my-1 border-t border-white/[0.07]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-400/10"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Login
              </Button>
            </Link>
          )}

          <Button size="sm" onClick={handleStartChat}>
            <Sparkles className="h-3.5 w-3.5" />
            Start Chatting
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="inline-flex md:hidden items-center justify-center rounded-xl border border-white/10 p-2 text-slate-200 hover:bg-white/[0.05] focus-ring"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/[0.06] bg-midnight-900/95 md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-300 hover:bg-white/[0.04]'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              <div className="my-2 border-t border-white/[0.06]" />

              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04]"
                  >
                    <User className="h-4 w-4 text-slate-400" /> Profile ({user.displayName})
                  </Link>
                  <Link
                    to="/history"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04]"
                  >
                    <History className="h-4 w-4 text-slate-400" /> Chat History
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04]"
                  >
                    <Settings className="h-4 w-4 text-slate-400" /> Settings
                  </Link>
                  {(user.role === 'admin' || user.role === 'moderator') && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-amber-200 hover:bg-amber-400/10"
                    >
                      <ShieldAlert className="h-4 w-4 text-amber-300" /> Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-rose-300 hover:bg-rose-400/10"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}

              <Button className="mt-2 w-full" onClick={handleStartChat}>
                <MessageSquare className="h-4 w-4" />
                Start Chatting
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
