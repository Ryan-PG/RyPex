import React, { useState, useEffect } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext.js';
import { Login } from './components/Login.js';
import { MainOverview } from './components/MainOverview.js';
import { IncomeDashboard } from './components/IncomeDashboard.js';
import { ExpenseDashboard } from './components/ExpenseDashboard.js';
import { FuturePlanning } from './components/FuturePlanning.js';
import { AnalyticsDashboard } from './components/AnalyticsDashboard.js';
import { SettingsView } from './components/SettingsView.js';
import { QuickActionModal } from './components/QuickActionModal.js';
import { AuthResponse, User } from './types.js';
import { 
  LogOut, 
  Globe, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Sparkles, 
  TrendingUp, 
  Menu, 
  X, 
  Settings, 
  Plus 
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { t, language, toggleLanguage, direction } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);

  // Check if session exists on load
  useEffect(() => {
    // Force dark mode to unlock stunning Bento/Linear Grid aesthetics
    document.documentElement.classList.add('dark');

    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json() as AuthResponse;
          if (data.user) {
            setUser(data.user);
          }
        }
      } catch (err) {
        console.error('Session check failed:', err);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setActiveTab('dashboard');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
  };

  // Callback to force-update pages when transactions change
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const handleRefreshAnalytics = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950">
        <span className="font-mono text-xs text-neutral-400 animate-pulse">...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col justify-between py-6 relative overflow-hidden">
        {/* Backdrop for auth screen */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0c0c14_0%,#050506_60%,#020203_100%)] z-0" />
        <div className="absolute inset-0 grid-overlay opacity-50 z-0 pointer-events-none" />
        <div className="absolute top-[10%] left-[15%] w-[350px] h-[350px] rounded-full bg-indigo-500/5 blur-[100px] pointer-events-none z-0 animate-blob-1" />

        <div className="max-w-7xl mx-auto w-full px-6 flex justify-end relative z-10">
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest border border-white/[0.06] bg-neutral-900/40 rounded-xl px-3 py-1.5 hover:border-indigo-500 hover:text-white transition-all cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-neutral-400" />
            {language === 'en' ? 'فارسی' : 'English'}
          </button>
        </div>

        <div className="relative z-10 flex-1 flex items-center justify-center">
          <Login onAuthSuccess={handleAuthSuccess} />
        </div>

        <div className="max-w-7xl mx-auto w-full px-6 text-center text-[10px] font-mono text-neutral-500 relative z-10">
          MONO FINANCE © 2026. SECURE SERVER-SIDE SQLITE ENGINE.
        </div>
      </div>
    );
  }

  // Define tabs with icons & labels
  const navItems = [
    { id: 'dashboard', label: t.dashboard, icon: Wallet },
    { id: 'incomes', label: t.incomes, icon: ArrowUpRight },
    { id: 'expenses', label: t.expenses, icon: ArrowDownLeft },
    { id: 'future', label: t.futurePlanning, icon: Sparkles },
    { id: 'analytics', label: t.analytics, icon: TrendingUp },
    { id: 'settings', label: language === 'fa' ? 'تنظیمات' : 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col relative overflow-hidden font-sans">
      
      {/* 1. Base radial gradient & grid overlay backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0c0c14_0%,#050506_60%,#020203_100%)] z-0" />
      <div className="absolute inset-0 grid-overlay opacity-40 z-0 pointer-events-none" />

      {/* 2. Animated floating gradient light pools */}
      <div className="absolute top-[10%] left-[15%] w-[400px] h-[400px] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none z-0 animate-blob-1" />
      <div className="absolute bottom-[20%] right-[10%] w-[500px] h-[500px] rounded-full bg-violet-500/5 blur-[150px] pointer-events-none z-0 animate-blob-2" />

      {/* Header Bar */}
      <header className="bg-neutral-900/40 border-b border-white/[0.06] sticky top-0 z-40 backdrop-blur-md relative">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          
          <div className="flex items-center gap-6">
            <h1 className="font-mono font-bold tracking-widest text-sm uppercase text-white cursor-pointer" onClick={() => setActiveTab('dashboard')}>
              {t.appName}
            </h1>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-4 py-2 hover:text-white transition-all flex items-center gap-1.5 rounded-lg border border-transparent ${
                      isSelected
                        ? 'text-white font-bold bg-white/[0.03] border-white/[0.04]'
                        : 'text-neutral-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-indigo-500" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Settings / Controls */}
          <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-widest">
            {/* Quick Action Button in Header for desk */}
            <button
              onClick={() => setQuickActionOpen(true)}
              className="hidden md:flex items-center gap-1.5 border border-white/[0.06] bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-3 py-1.5 rounded-xl transition-all shadow-md shadow-indigo-500/10"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.add}
            </button>

            {/* Language switch */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 border border-white/[0.06] bg-neutral-900/40 rounded-xl px-3 py-1.5 hover:border-indigo-500 hover:text-white transition-colors cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-neutral-400" />
              {language === 'en' ? 'FA' : 'EN'}
            </button>

            {/* Logout button (Desktop) */}
            <button
              onClick={handleLogout}
              className="hidden sm:flex items-center gap-1.5 border border-white/[0.06] bg-neutral-900/40 rounded-xl px-3 py-1.5 hover:border-red-500/30 hover:text-red-400 text-neutral-400 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.logout}
            </button>

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 border border-white/[0.06] rounded-xl text-neutral-400 hover:text-white"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-white/[0.06] bg-neutral-900/90 backdrop-blur-md p-4 space-y-2 font-mono text-xs uppercase tracking-wider relative z-50">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-center gap-2.5 rounded-xl border border-transparent ${
                    isSelected
                      ? 'bg-white/[0.04] border-white/[0.05] text-white font-bold'
                      : 'text-neutral-400 hover:bg-white/[0.02]'
                  }`}
                  style={{ textAlign: direction === 'rtl' ? 'right' : 'left' }}
                >
                  <Icon className="h-4 w-4 text-indigo-500" />
                  {item.label}
                </button>
              );
            })}

            <button
              onClick={() => {
                setQuickActionOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-3 text-indigo-400 hover:bg-white/[0.02] flex items-center gap-2.5 font-bold"
              style={{ textAlign: direction === 'rtl' ? 'right' : 'left' }}
            >
              <Plus className="h-4 w-4" />
              {t.add}
            </button>

            <button
              onClick={() => {
                handleLogout();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-3 text-neutral-400 hover:bg-white/[0.02] flex items-center gap-2.5 border-t border-white/[0.04] mt-2"
              style={{ textAlign: direction === 'rtl' ? 'right' : 'left' }}
            >
              <LogOut className="h-4 w-4 text-neutral-500" />
              {t.logout}
            </button>
          </nav>
        )}
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 relative z-10">
        <div className="bg-transparent">
          {activeTab === 'dashboard' && (
            <MainOverview 
              user={user} 
              onNavigate={(tab) => setActiveTab(tab)} 
              refreshTrigger={refreshTrigger} 
            />
          )}
          {activeTab === 'incomes' && (
            <IncomeDashboard 
              user={user} 
              onRefreshAnalytics={handleRefreshAnalytics} 
              refreshTrigger={refreshTrigger} 
            />
          )}
          {activeTab === 'expenses' && (
            <ExpenseDashboard 
              user={user} 
              onRefreshAnalytics={handleRefreshAnalytics} 
              refreshTrigger={refreshTrigger} 
            />
          )}
          {activeTab === 'future' && (
            <FuturePlanning 
              user={user} 
              onRefreshAnalytics={handleRefreshAnalytics} 
              refreshTrigger={refreshTrigger} 
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsDashboard 
              user={user} 
              refreshTrigger={refreshTrigger} 
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView 
              user={user} 
              onUpdateUser={(updated) => setUser(updated)} 
            />
          )}
        </div>
      </main>

      {/* Global Quick-Action Floating Dial Button */}
      <button
        onClick={() => setQuickActionOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-14 w-14 bg-indigo-500 hover:bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer group border border-white/10"
        title={language === 'fa' ? 'تراکنش سریع' : 'Quick Transaction'}
      >
        <Plus className="h-6 w-6 group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* Global Quick Action Modal */}
      <QuickActionModal
        isOpen={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
        user={user}
        onSuccess={handleRefreshAnalytics}
      />

      {/* Footer */}
      <footer className="border-t border-white/[0.04] py-6 bg-neutral-950/80 relative z-10 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center text-[10px] font-mono text-neutral-500 gap-4">
          <span>MONO FINANCE © 2026. THE LINEAR TECHNICAL MINIMALIST LEDGER.</span>
          <span>STRICTLY SECURED EMBEDDED SQLITE ENGINE.</span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
