import React from 'react';
import {
  BarChart3,
  Bell,
  Camera,
  ClipboardCheck,
  ClipboardList,
  Home,
  LayoutDashboard,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ActiveTab } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  unreadCount: number;
  onOpenNotifications: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  unreadCount,
  onOpenNotifications,
  children,
}) => {
  const { userProfile, activePortal, setActivePortal, darkMode, toggleDarkMode } = useAuth();
  const isAdminUser = userProfile?.role === 'admin';
  const isAdminMode = isAdminUser && activePortal === 'admin';

  const studentNav: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'my-complaints', label: 'My Complaints', icon: ClipboardList },
    { id: 'raise', label: 'Report Issue', icon: Camera },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const adminNav: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'admin-manage', label: 'Manage', icon: ClipboardCheck },
    { id: 'admin-analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const navItems = isAdminMode ? adminNav : studentNav;

  const handlePortalSwitch = () => {
    if (!isAdminUser) return;
    if (isAdminMode) {
      setActivePortal('student');
      onSelectTab('home');
    } else {
      setActivePortal('admin');
      onSelectTab('admin-dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1215] text-[#1E293B] dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-4 py-5 justify-between z-30">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#1E293B] dark:text-white leading-tight">
                CleanCanteen
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAdminMode ? 'Admin Console' : 'Student Portal'}
              </p>
            </div>
          </div>

          <nav aria-label="Primary sidebar navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {isAdminUser && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={handlePortalSwitch}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#0F766E]/30 dark:border-[#14B8A6]/30 bg-teal-50/60 dark:bg-teal-950/30 text-[#0F766E] dark:text-[#14B8A6] text-xs font-semibold hover:bg-teal-100/70 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
              >
                {isAdminMode ? 'Switch to Student View' : 'Switch to Admin Console'}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-semibold hover:border-[#0F766E] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
                Alerts
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#DC2626] text-white font-mono text-[11px] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[42px] min-h-[42px] rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[#0F766E] cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
          >
            <SmartImage
              src={userProfile?.photoURL || (isAdminMode ? '/src/assets/images/avatar_admin_1796991230662.jpg' : '/src/assets/images/avatar_student_1796991228931.jpg')}
              alt={userProfile?.fullName || 'User'}
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              fallbackLabel="User"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#1E293B] dark:text-white truncate">
                {userProfile?.fullName || 'Campus User'}
              </p>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userProfile?.studentId || 'STUDENT'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Responsive Content Container */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen w-full">
        {/* Mobile Top Bar (non-sticky so sticky cap stays < 10%) */}
        <header className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <SmartImage
              src={userProfile?.photoURL || (isAdminMode ? '/src/assets/images/avatar_admin_1796991230662.jpg' : '/src/assets/images/avatar_student_1796991228931.jpg')}
              alt={userProfile?.fullName || 'User'}
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              fallbackLabel="User"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#1E293B] dark:text-white truncate">
                {isAdminMode ? 'Admin Console' : `Hi, ${userProfile?.fullName?.split(' ')[0] || 'Student'}`}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isAdminMode ? 'Canteen Hygiene Operations' : 'CleanCanteen Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdminUser && (
              <button
                type="button"
                onClick={handlePortalSwitch}
                className="min-h-[36px] px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-[#14B8A6] border border-teal-200 dark:border-teal-800 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {isAdminMode ? 'Student' : 'Admin'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Fixed Bottom Navigation (64px fixed height = ~7.5% mobile viewport) */}
        <nav
          aria-label="Mobile bottom navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 h-16 pb-safe"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0F766E] dark:text-[#14B8A6]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#1E293B]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
