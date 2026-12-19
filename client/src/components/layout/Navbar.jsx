import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { Button } from '../ui/Button';
import { NotificationBell } from './NotificationBell';

const MARQUEE_QUOTES = [
  { text: 'MYPRINT', highlight: true, sep: '✦' },
  { text: 'YOUR STYLE, YOUR DESIGN', highlight: false, sep: '•' },
  { text: 'DREAM IT, DESIGN IT, WEAR IT', highlight: true, sep: '✦' },
  { text: 'BE BOLD, BE UNIQUE', highlight: false, sep: '•' },
  { text: 'WEAR YOUR CREATIVITY', highlight: true, sep: '✦' },
  { text: 'MADE FOR YOU, BY YOU', highlight: false, sep: '•' },
  { text: 'CREATE YOUR OWN STYLE ✨', highlight: true, sep: '✦' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const { user, isAuthenticated, logout } = useAuthStore();
  const items = useCartStore((s) => s.items);
  const { fetchNotifications } = useNotificationStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
    }
  }, [isAuthenticated, fetchNotifications]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
    }`;

  const isAdmin = user?.role === 'admin';

  return (
    <header className="sticky top-0 z-40">
      <div className="glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to={isAdmin ? '/admin' : '/'} className="flex items-center gap-2.5 group">
            <img
              src="/logo.jpg"
              alt="My_Prints Logo"
              className="h-9 w-12 rounded-lg object-contain bg-white px-1 py-0.5 border border-border/60 shadow-sm transition-transform group-hover:scale-105"
            />
            <span className="font-display text-lg font-bold tracking-tight leading-none">
              My_Prints
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {isAdmin ? (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Portal
              </NavLink>
            ) : (
              <>
                <NavLink to="/" className={navLinkClass}>
                  Home
                </NavLink>
                <NavLink to="/products" className={navLinkClass}>
                  Catalog
                </NavLink>
                <NavLink to="/studio" className={navLinkClass}>
                  Design Studio
                </NavLink>
                {isAuthenticated && (
                  <NavLink to="/dashboard" className={navLinkClass}>
                    Dashboard
                  </NavLink>
                )}
              </>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {!isAdmin && (
              <Link to="/studio" className="relative">
                <Button variant="ghost" size="icon" aria-label="Cart">
                  <ShoppingBag className="h-4 w-4" />
                  {items.length > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                      {items.length}
                    </span>
                  )}
                </Button>
              </Link>
            )}

            {isAuthenticated ? (
              <>
                <NotificationBell />

                <Link to={isAdmin ? '/admin' : '/dashboard'}>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    {isAdmin ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <LayoutDashboard className="h-3.5 w-3.5" />
                    )}
                    <span className="max-w-[100px] truncate">{user?.name}</span>
                  </Button>
                </Link>

                {!isAdmin && (
                  <Link to="/profile">
                    <Button variant="ghost" size="icon" aria-label="Profile">
                      <User className="h-4 w-4" />
                    </Button>
                  </Link>
                )}

                <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Logout">
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Start Designing</Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            {isAuthenticated && <NotificationBell />}
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-background/95 px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              {isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm font-medium text-primary"
                >
                  Admin Portal
                </Link>
              ) : (
                <>
                  <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
                    Home
                  </Link>
                  <Link to="/products" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
                    Catalog
                  </Link>
                  <Link to="/studio" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
                    Design Studio
                  </Link>
                  {isAuthenticated && (
                    <>
                      <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
                        Dashboard
                      </Link>
                      <Link to="/profile" onClick={() => setMobileOpen(false)} className="py-1.5 text-sm font-medium">
                        Profile
                      </Link>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="pt-2 border-t border-border flex gap-2">
              {isAuthenticated ? (
                <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
                  Log out
                </Button>
              ) : (
                <>
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button size="sm" className="w-full">
                      Sign up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Theme-Adaptive Glassmorphic Moving Marquee Bar */}
      {!isAdmin && (
        <div className="w-full overflow-hidden border-b border-violet-500/25 dark:border-white/15 bg-gradient-to-r from-violet-50/90 via-white/95 to-cyan-50/90 dark:from-[#120e24]/95 dark:via-[#0b0d14]/95 dark:to-[#0d1522]/95 backdrop-blur-xl py-2.5 sm:py-3 select-none shadow-[0_4px_20px_-8px_rgba(124,58,237,0.22)] dark:shadow-[0_4px_20px_-8px_rgba(255,255,255,0.12)]">
          <div className="marquee-mask w-full overflow-hidden">
            <div className="animate-marquee-rtl items-center">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center shrink-0">
                  {MARQUEE_QUOTES.map((item, idx) => (
                    <span
                      key={`${dupIdx}-${idx}`}
                      className="inline-flex items-center font-display text-xs sm:text-[13px] font-bold uppercase tracking-[0.18em] whitespace-nowrap"
                    >
                      <span
                        className={
                          item.highlight
                            ? 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-600 dark:from-violet-400 dark:via-fuchsia-400 dark:to-cyan-400 bg-clip-text text-transparent'
                            : 'text-slate-800 dark:text-zinc-100'
                        }
                      >
                        {item.text}
                      </span>
                      <span className="mx-5 text-violet-500 dark:text-cyan-400/90 font-bold">
                        {item.sep}
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
