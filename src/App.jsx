import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarRange,
  FileBarChart2,
  ClipboardCheck,
  BookMarked,
  Shield,
  Menu,
  X,
  UserCog,
  LogOut,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AuthContext';
import { ROLES } from './data/authData';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import PlanningView from './components/PlanningView';
import ReportingView from './components/ReportingView';
import PostInspectionView from './components/PostInspectionView';
import KnowledgeView from './components/KnowledgeView';
import AdminView from './components/AdminView';
import { Button, IconButton } from './components/ui/Button';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Điều hành & Rủi ro', icon: LayoutDashboard },
  { id: 'planning', label: 'Kế hoạch & Chống trùng', icon: CalendarRange },
  { id: 'reporting', label: 'Tổng hợp Báo cáo', icon: FileBarChart2 },
  { id: 'post-inspection', label: 'Đôn đốc Kết luận', icon: ClipboardCheck },
  { id: 'knowledge', label: 'Thể chế & Nhật ký', icon: BookMarked },
  { id: 'admin', label: 'Quản trị & Phân quyền', icon: UserCog, adminOnly: true },
];

function AppShell() {
  const { currentUser, logout, permissions } = useApp();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNavItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || permissions.canManageSystem
  );

  useEffect(() => {
    if (!visibleNavItems.some((item) => item.id === activeTab)) {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab, visibleNavItems]);

  if (!currentUser) {
    return <LoginView />;
  }

  const roleInfo = ROLES[currentUser.role];
  const currentNav = visibleNavItems.find((n) => n.id === activeTab) ?? visibleNavItems[0];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={setActiveTab} />;
      case 'planning':
        return <PlanningView />;
      case 'reporting':
        return <ReportingView />;
      case 'post-inspection':
        return <PostInspectionView />;
      case 'knowledge':
        return <KnowledgeView />;
      case 'admin':
        return permissions.canManageSystem ? <AdminView /> : <DashboardView onNavigate={setActiveTab} />;
      default:
        return <DashboardView onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#0F2942] text-white shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center shrink-0 shadow-sm">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold text-sm tracking-wide">THANH TRA SỐ</div>
            <div className="text-[11px] text-slate-300">Phân hệ Phòng 1 (Tổng hợp)</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-sm font-medium tracking-[0.01em] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                  active
                    ? 'bg-white text-[#0F2942] shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                    : 'text-slate-200 hover:bg-white/10 active:bg-white/15'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 m-3 rounded-[4px] bg-white/10 text-[11px] text-slate-200 space-y-1.5">
          <div className="font-semibold text-white truncate">{currentUser.fullName}</div>
          <div className="text-slate-300 truncate">{currentUser.title}</div>
          <div className="pt-1">
            <span className="inline-block px-2 py-0.5 rounded-[4px] bg-white/15 text-white font-medium">
              {roleInfo.label}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 bg-[#0F2942] text-white flex flex-col z-10">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-bold text-sm">THANH TRA SỐ — PHÒNG 1</span>
              <IconButton
                onClick={() => setMobileOpen(false)}
                aria-label="Đóng menu"
                className="text-white hover:bg-white/10 active:bg-white/20"
              >
                <X className="w-5 h-5" />
              </IconButton>
            </div>
            <nav className="p-3 space-y-1 flex-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[4px] text-sm font-medium tracking-[0.01em] transition-all cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-white text-[#0F2942] shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                        : 'text-slate-200 hover:bg-white/10 active:bg-white/15'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <Button
                variant="banner-outlined"
                size="sm"
                hasLeadingIcon
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full"
              >
                <LogOut className="w-3.5 h-3.5" />
                Đăng xuất
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-20 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu"
              className="lg:hidden text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </IconButton>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentNav?.label}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                Hệ thống Tham mưu, Tổng hợp & Quản trị Rủi ro Thanh tra CAND
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-[4px] text-xs font-semibold border ${roleInfo.badgeClass}`}
            >
              {roleInfo.label}
            </span>
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-slate-800">{currentUser.fullName}</div>
              <div className="text-[11px] text-slate-500">{currentUser.username}</div>
            </div>
            <Button
              variant="outlined"
              size="sm"
              hasLeadingIcon
              onClick={logout}
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
