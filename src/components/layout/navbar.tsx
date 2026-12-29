'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import logo from './cinefolio-logo.png';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Bookmark, BarChart3, Search, LogIn, LogOut, Settings, History, Film } from 'lucide-react';
import { MobileNav } from './mobile-nav';
import { useAuth } from '@/features/auth/context/auth-context';
import { useProfile } from '@/features/profile/context/profile-context';
import { AVATAR_OPTIONS, getAvatarOption } from '@/features/profile/types';
import { AuthModal } from '@/features/auth/components/auth-modal';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const { user, signOut } = useAuth();
  const { activeProfile, setIsPickerOpen, clearActiveProfile } = useProfile();

  // Shortcut Ctrl+K / Cmd+K behavior:
  // If on /search, Ctrl+K / ESC goes back to Home (/)
  // If NOT on /search, Ctrl+K navigates to /search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (pathname === '/search') {
          router.push('/');
        } else {
          router.push('/search');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pathname, router]);

  const headerClasses = 'fixed top-0 z-50 w-full py-1.5 md:py-2 bg-transparent border-transparent pointer-events-none';

  const navItems = [
    { title: 'Home', href: '/', icon: Home },
    { title: 'Anime', href: '/anime', icon: Film },
    { title: 'My Library', href: '/watchlist', icon: Bookmark },
  ];

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  // Hide navigation entirely on video playback pages (/play/*)
  if (pathname?.startsWith('/play')) {
    return null;
  }

  return (
    <>
      <header className={`${headerClasses} pt-[env(safe-area-inset-top)]`}>
        <div className="mx-auto flex h-12 md:h-16 max-w-[1600px] items-center justify-between px-4 sm:px-8 lg:px-12">
          {pathname === '/' && (
            <Link
              href="/"
              className="flex size-11 items-center justify-center rounded-full select-none pointer-events-auto motion-safe:transition-transform motion-safe:hover:scale-110 motion-safe:active:scale-95"
            >
              <Image
                src={logo}
                alt="Cinefolio home"
                width={32}
                height={36}
                className="h-7 w-auto md:h-9 drop-shadow-[0_0_6px_rgba(255,35,45,0.4)]"
              />
            </Link>
          )}

          {/* Right Cinejoy-style Glassmorphic Floating Pill Header Navigation */}
          <div className="ml-auto hidden md:flex items-center pointer-events-auto">
            <nav className="flex items-center gap-0.5 rounded-full border border-white/15 bg-zinc-950/65 p-1 backdrop-blur-xl shadow-2xl shadow-black/40">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-colors select-none ${
                      isActive
                        ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                        : 'text-zinc-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {isActive && <Icon className="h-3.5 w-3.5 text-zinc-950 stroke-[2.2]" />}
                    <span>{item.title}</span>
                  </Link>
                );
              })}

              {/* Subtle Divider */}
              <div className="mx-1.5 h-5 w-px bg-white/15" />

              {/* Search Icon Link */}
              <Link
                href="/search"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                  pathname === '/search'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                }`}
                aria-label="Search"
                title="Search (Ctrl+K)"
              >
                <Search className="h-4 w-4" />
              </Link>

              {/* Settings / Account Menu Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isDropdownOpen
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                  }`}
                  aria-label="Menu"
                  aria-expanded={isDropdownOpen}
                >
                  <Settings className="h-4 w-4" />
                </button>

                {isDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2.5 w-56 rounded-2xl border border-white/15 bg-zinc-950/85 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl z-50"
                    onMouseLeave={() => setIsDropdownOpen(false)}
                  >
                    {user ? (
                      <>
                        {/* Active Profile Header */}
                        <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-white/10 mb-1">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 shadow-sm overflow-hidden p-0.5">
                            <img
                              src={getAvatarOption(activeProfile?.avatarUrl).url}
                              alt="Avatar"
                              className="h-full w-full object-cover rounded-full"
                            />
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-xs font-semibold text-white truncate">{activeProfile?.name || 'Profile'}</p>
                            <p className="text-[10px] text-zinc-400 truncate">{user.email}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            setIsPickerOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                        >
                          <Settings className="h-4 w-4 text-zinc-400" />
                          <span>Settings</span>
                        </button>
                      </>
                    ) : (
                      <div className="border-b border-white/10 pb-1 mb-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            handleOpenAuth('login');
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                        >
                          <LogIn className="h-4 w-4 text-zinc-400" />
                          <span>Login</span>
                        </button>
                      </div>
                    )}

                    <Link
                      href="/history"
                      onClick={() => setIsDropdownOpen(false)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                        pathname === '/history'
                          ? 'bg-white/10 text-white'
                          : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <History className="h-4 w-4 text-zinc-400" />
                      <span>Watch History</span>
                    </Link>

                    <Link
                      href="/stats"
                      onClick={() => setIsDropdownOpen(false)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                        pathname === '/stats'
                          ? 'bg-white/10 text-white'
                          : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <BarChart3 className="h-4 w-4 text-zinc-400" />
                      <span>Analytics</span>
                    </Link>

                    {user && (
                      <div className="border-t border-white/10 mt-1 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            clearActiveProfile();
                            signOut();
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                        >
                          <LogOut className="h-4 w-4 text-red-400" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Mobile Top Header Actions - Compact Floating Pill */}
          <div className="flex md:hidden items-center ml-auto pointer-events-auto">
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/90 p-1 shadow-lg shadow-black/40 transform-gpu">
              <Link
                href="/search"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors active:scale-95 ${pathname === '/search'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white'
                  }`}
                aria-label="Search"
              >
                <Search className="h-3.5 w-3.5" />
              </Link>

              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    clearActiveProfile();
                    signOut();
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-red-400 hover:bg-red-500/20 active:scale-95 transition-colors cursor-pointer"
                  aria-label="Log Out"
                  title="Log Out"
                >
                  <LogOut className="h-3.5 w-3.5 text-red-400" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login')}
                  className="flex h-8 items-center gap-1 rounded-full bg-red-600 px-3 text-[11px] font-bold text-white hover:bg-red-500 active:scale-95 transition-colors shadow-sm cursor-pointer"
                >
                  <LogIn className="h-3 w-3" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>

        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (Independent of top header) */}
      <MobileNav onOpenAuth={handleOpenAuth} />

      {/* Supabase Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authMode}
      />
    </>
  );
}
