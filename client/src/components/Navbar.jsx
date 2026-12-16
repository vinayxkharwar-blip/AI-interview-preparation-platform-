import React, { useContext, useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  BarChart3,
  FileText,
  LogOut,
  LayoutDashboard,
  Briefcase,
  Home,
  Menu,
  X,
  ArrowRight,
  Trophy,
  User,
  Settings,
  ChevronDown,
} from 'lucide-react';
import PrepPilotLogo from './brand/PrepPilotLogo';

export default function Navbar({ sidebarMode = false }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const profileDropdownRef = useRef(null);

  const renderAvatar = (sizeClass = 'w-9 h-9 text-xs') => (
    <div
      className={`${sizeClass} rounded-full bg-[#0B2E22] text-white flex items-center justify-center font-semibold shrink-0 overflow-hidden`}
    >
      {user?.avatar && !avatarError ? (
        <img
          src={user.avatar}
          alt={user.name}
          onError={() => setAvatarError(true)}
          className="w-full h-full object-cover"
        />
      ) : user?.name ? (
        user.name.charAt(0).toUpperCase()
      ) : (
        'U'
      )}
    </div>
  );

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profileDropdownOpen) return;
    const handleOutsideClick = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [profileDropdownOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (mobileMenuOpen) setMobileMenuOpen(false);
        if (profileDropdownOpen) setProfileDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, profileDropdownOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      isActive: location.pathname === '/dashboard',
    },
    {
      name: 'Placement Arena',
      path: '/placement-drive',
      icon: Trophy,
      isActive: location.pathname === '/placement-drive',
    },
    {
      name: 'Resume Studio',
      path: '/resumes',
      icon: FileText,
      isActive: location.pathname === '/resumes',
    },
    {
      name: 'Career Hub',
      path: '/career-hub',
      icon: Briefcase,
      isActive: location.pathname === '/career-hub',
    },
    {
      name: 'Analytics',
      path: '/analytics',
      icon: BarChart3,
      isActive: location.pathname === '/analytics',
    },
  ];
  if (user?.role === 'admin') {
    navItems.push({
      name: 'Admin',
      path: '/admin',
      icon: Settings,
      isActive: location.pathname === '/admin',
    });
  }

  return (
    <>
      {sidebarMode && user ? (
        <>
          {/* Desktop Left Sidebar */}
          <aside
            aria-label="Primary Sidebar Navigation"
            className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 sticky top-0 h-screen bg-white border-r border-[#0B2E22]/10 text-[#0B2E22] justify-between z-30"
          >
            <div className="flex flex-col min-h-0 flex-1">
              <div className="px-5 h-16 flex items-center border-b border-[#0B2E22]/10 shrink-0">
                <Link
                  to="/dashboard"
                  className="flex items-center group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                  aria-label="PrepPilot AI Home"
                >
                  <PrepPilotLogo variant="light" size="sm" />
                </Link>
              </div>

              <nav
                role="navigation"
                aria-label="Primary Application Navigation"
                className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1"
              >
                <div className="text-xs font-medium text-[#0B2E22]/50 px-3 pb-1.5">
                  Workspace
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      aria-current={item.isActive ? 'page' : undefined}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] ${
                        item.isActive
                          ? 'bg-[#0B2E22] text-white'
                          : 'text-[#0B2E22]/80 hover:text-[#0B2E22] hover:bg-[#FAFAF7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.isActive ? 'text-[#C6F432]' : 'text-[#0B2E22]/60'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.isActive && (
                        <span className="w-2 h-2 rounded-full bg-[#C6F432] shrink-0" aria-hidden="true" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Bottom-Left User Profile & Account Controls */}
            <div className="p-3.5 border-t border-[#0B2E22]/10 space-y-2.5 bg-white shrink-0">
              <div ref={profileDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  className="w-full p-2.5 rounded-2xl bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/10 flex items-center gap-2.5 transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                  aria-expanded={profileDropdownOpen}
                  aria-haspopup="menu"
                  aria-label="User profile and account options"
                >
                  {renderAvatar('w-9 h-9 text-xs')}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#0B2E22] truncate" title={user.name}>
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#0B2E22]/60 truncate" title={user.email}>
                      {user.email}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#0B2E22]/55 shrink-0 transition-transform ${
                      profileDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {profileDropdownOpen && (
                  <div
                    role="menu"
                    className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl bg-white border border-[#0B2E22]/15 shadow-[0_14px_36px_rgba(11,46,34,0.16)] py-1.5 z-50 animate-fadeIn"
                  >
                    <div className="py-1">
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#0B2E22] hover:bg-[#FAFAF7] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#0B2E22]/70" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        to="/profile?tab=settings"
                        role="menuitem"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#0B2E22] hover:bg-[#FAFAF7] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#0B2E22]/70" />
                        <span>Account Settings</span>
                      </Link>
                    </div>

                    <div className="border-t border-[#0B2E22]/10 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-600" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/profile?tab=settings"
                  className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/12 text-xs font-medium text-[#0B2E22] transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-[#0B2E22]/70 shrink-0" aria-hidden="true" />
                  <span>Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-medium text-rose-700 transition-colors cursor-pointer"
                  title="Log out of PrepPilot AI"
                  aria-label="Log out"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Mobile & Tablet Compact Top Bar */}
          <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0B2E22]/10 text-[#0B2E22]">
            <div className="px-4 sm:px-6">
              <div className="flex items-center justify-between h-16 gap-4">
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="flex items-center justify-center p-2 text-[#0B2E22] rounded-full border border-[#0B2E22]/15 bg-[#FAFAF7] hover:bg-[#F1F4EF] transition-colors shrink-0 min-h-[44px] min-w-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-navigation-drawer"
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  >
                    {mobileMenuOpen ? (
                      <X className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Menu className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <Link
                    to="/dashboard"
                    className="flex items-center group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                    aria-label="PrepPilot AI Home"
                  >
                    <PrepPilotLogo variant="light" size="sm" />
                  </Link>
                </div>
              </div>
            </div>
          </header>
        </>
      ) : (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0B2E22]/10 text-[#0B2E22]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16 gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                <Link
                  to={user ? '/dashboard' : '/'}
                  className="flex items-center group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                  aria-label="PrepPilot AI Home"
                >
                  <PrepPilotLogo variant="light" size="sm" />
                </Link>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <Link
                  to="/"
                  className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#0B2E22]/75 hover:text-[#0B2E22] px-3 py-1.5 rounded-full hover:bg-[#FAFAF7]"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Home</span>
                </Link>
                <Link
                  to="/login"
                  className="inline-flex min-h-[40px] items-center px-3.5 sm:px-4 text-xs font-medium text-[#0B2E22] hover:bg-[#FAFAF7] rounded-full transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[40px] items-center gap-1.5 px-4 sm:px-5 text-xs font-semibold text-white bg-black hover:bg-[#0B2E22] rounded-full transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                >
                  <span>Sign up</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#C6F432]" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Responsive Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-[#0B2E22]/40 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Drawer"
            className="fixed inset-y-0 left-0 w-full max-w-xs sm:max-w-sm bg-white border-r border-[#0B2E22]/12 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto z-50 animate-fadeIn"
          >
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#0B2E22]/10">
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[#0B2E22]/15 bg-[#FAFAF7] text-[#0B2E22] transition-colors cursor-pointer"
                  aria-label="Close navigation drawer"
                >
                  <X className="w-4 h-4" />
                </button>
                <PrepPilotLogo variant="light" size="sm" />
              </div>

              {user && (
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-3.5 rounded-2xl bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/12 flex items-center space-x-3 transition-colors group cursor-pointer"
                >
                  {renderAvatar('w-10 h-10 text-sm')}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-[#0B2E22] truncate">
                        {user.name}
                      </span>
                      <span className="bg-[#C6F432] text-[#0B2E22] px-2 py-0.5 rounded-full text-[10px] font-semibold">
                        {user.targetRole ? user.targetRole.split(' ')[0] : 'Pro'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#0B2E22]/60 truncate mt-0.5">{user.email}</p>
                    <span className="text-[11px] font-medium text-[#0B2E22] flex items-center gap-1 mt-1">
                      <span>View profile</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              )}

              <div className="space-y-1">
                <div className="text-xs font-medium text-[#0B2E22]/50 px-2 pb-1">
                  Workspace
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={item.isActive ? 'page' : undefined}
                      className={`flex items-center justify-between px-4 py-3 rounded-full text-sm font-medium transition-colors ${
                        item.isActive
                          ? 'bg-[#0B2E22] text-white'
                          : 'text-[#0B2E22]/85 hover:bg-[#FAFAF7]'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.isActive ? 'text-[#C6F432]' : 'text-[#0B2E22]/60'
                          }`}
                        />
                        <span className="whitespace-nowrap">{item.name}</span>
                      </div>
                      {item.isActive && <span className="w-2 h-2 rounded-full bg-[#C6F432] shrink-0" />}
                    </Link>
                  );
                })}
              </div>

              {!user && (
                <div className="pt-2 border-t border-[#0B2E22]/10 space-y-1">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center space-x-2.5 px-4 py-3 rounded-full text-sm font-medium text-[#0B2E22] hover:bg-[#FAFAF7]"
                  >
                    <Home className="w-4 h-4 text-[#0B2E22]/60" />
                    <span>Home</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-[#0B2E22]/10 space-y-2.5">
              {user ? (
                <>
                  <Link
                    to="/profile?tab=settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full min-h-[44px] flex items-center justify-center space-x-2 bg-[#FAFAF7] hover:bg-[#F1F4EF] text-[#0B2E22] border border-[#0B2E22]/15 py-2.5 rounded-full text-xs font-semibold transition-colors"
                  >
                    <Settings className="w-4 h-4 text-[#0B2E22]/75" />
                    <span>Account Settings</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full min-h-[44px] flex items-center justify-center space-x-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <div className="space-y-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full min-h-[44px] flex items-center justify-center bg-white hover:bg-[#FAFAF7] text-[#0B2E22] border border-[#0B2E22]/15 rounded-full text-sm font-medium"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full min-h-[44px] flex items-center justify-center space-x-1.5 bg-black hover:bg-[#0B2E22] text-white rounded-full text-sm font-medium"
                  >
                    <span>Sign up</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#C6F432]" />
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
