import React, { useContext, useState, useEffect } from 'react';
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

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname, location.search]);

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
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0B2E22]/10 text-[#0B2E22]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo */}
            <Link
              to={user ? '/dashboard' : '/'}
              className="flex items-center group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
              aria-label="PrepPilot AI Home"
            >
              <PrepPilotLogo variant="light" size="sm" />
            </Link>

            {/* Desktop Navigation Row */}
            {user && (
              <nav
                role="navigation"
                aria-label="Primary Application Navigation"
                className="hidden xl:flex items-center gap-1"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      aria-current={item.isActive ? 'page' : undefined}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22] ${
                        item.isActive
                          ? 'bg-[#0B2E22] text-white'
                          : 'text-[#0B2E22]/75 hover:text-[#0B2E22] hover:bg-[#FAFAF7]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          item.isActive ? 'text-[#C6F432]' : 'text-[#0B2E22]/60'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            {/* Right Section */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {user ? (
                <>
                  {/* Logged-In User Dropdown */}
                  <div className="relative hidden sm:block">
                    <button
                      type="button"
                      onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                      className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/12 text-xs font-medium shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                      aria-expanded={profileDropdownOpen}
                      aria-label="User profile and account options"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#0B2E22] text-white flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden">
                        {user.avatar ? (
                          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : user.name ? (
                          user.name.charAt(0).toUpperCase()
                        ) : (
                          'U'
                        )}
                      </div>
                      <span className="text-[#0B2E22] max-w-[120px] truncate" title={user.name}>
                        {user.name}
                      </span>
                      <span className="bg-[#C6F432] text-[#0B2E22] px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0">
                        {user.targetRole ? user.targetRole.split(' ')[0] : 'Pro'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#0B2E22]/55 transition-transform ${
                          profileDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {profileDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.1)] py-1.5 z-50 animate-fadeIn">
                        <div className="px-4 py-2.5 border-b border-[#0B2E22]/10">
                          <p className="text-xs font-semibold text-[#0B2E22] truncate">{user.name}</p>
                          <p className="text-[11px] text-[#0B2E22]/60 truncate">{user.email}</p>
                        </div>

                        <div className="py-1">
                          <Link
                            to="/profile"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#0B2E22] hover:bg-[#FAFAF7] transition-colors"
                          >
                            <User className="w-4 h-4 text-[#0B2E22]/70" />
                            <span>My Profile</span>
                          </Link>
                          <Link
                            to="/profile?tab=settings"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#0B2E22] hover:bg-[#FAFAF7] transition-colors"
                          >
                            <Settings className="w-4 h-4 text-[#0B2E22]/70" />
                            <span>Account Settings</span>
                          </Link>
                        </div>

                        <div className="border-t border-[#0B2E22]/10 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setProfileDropdownOpen(false);
                              handleLogout();
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                          >
                            <LogOut className="w-4 h-4 text-rose-600" />
                            <span>Logout</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Desktop Visible Logout */}
                  <button
                    onClick={handleLogout}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0B2E22]/75 hover:text-rose-700 hover:bg-rose-50 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                    title="Log out of PrepPilot AI"
                    aria-label="Log out"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden 2xl:inline">Log out</span>
                  </button>

                  {/* Mobile / Tablet Hamburger Toggle */}
                  <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="xl:hidden flex items-center justify-center gap-1.5 p-2 text-[#0B2E22] rounded-full border border-[#0B2E22]/15 bg-[#FAFAF7] hover:bg-[#F1F4EF] transition-colors shrink-0 min-h-[44px] min-w-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2E22]"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-navigation-drawer"
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  >
                    <div className="w-6 h-6 rounded-full bg-[#0B2E22] text-white flex sm:hidden items-center justify-center text-[10px] font-semibold shrink-0 overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : user.name ? (
                        user.name.charAt(0).toUpperCase()
                      ) : (
                        'U'
                      )}
                    </div>
                    {mobileMenuOpen ? (
                      <X className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Menu className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </>
              ) : (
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
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Responsive Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 z-50">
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
            className="fixed inset-y-0 right-0 w-full max-w-xs sm:max-w-sm bg-white border-l border-[#0B2E22]/12 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto z-50 animate-fadeIn"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#0B2E22]/10">
                <PrepPilotLogo variant="light" size="sm" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[#0B2E22]/15 bg-[#FAFAF7] text-[#0B2E22] transition-colors cursor-pointer"
                  aria-label="Close navigation drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {user && (
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-3.5 rounded-2xl bg-[#FAFAF7] hover:bg-[#F1F4EF] border border-[#0B2E22]/12 flex items-center space-x-3 transition-colors group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-[#0B2E22] text-white flex items-center justify-center text-sm font-semibold shrink-0 overflow-hidden">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : user.name ? (
                      user.name.charAt(0).toUpperCase()
                    ) : (
                      'U'
                    )}
                  </div>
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

            <div className="pt-6 border-t border-[#0B2E22]/10 space-y-3">
              {user ? (
                <button
                  onClick={handleLogout}
                  className="w-full min-h-[44px] flex items-center justify-center space-x-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </button>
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
