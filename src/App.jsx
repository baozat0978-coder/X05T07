import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarRange,
  FileBarChart2,
  ClipboardCheck,
  BookMarked,
  Menu,
  X,
  UserCog,
  LogOut,
  KeyRound,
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
import AccessibilityControls from './components/ui/AccessibilityControls';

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
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const visibleNavItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || permissions.canManageSystem
  );

  useEffect(() => {
    if (!visibleNavItems.some((item) => item.id === activeTab)) {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab, visibleNavItems]);

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmLogoutOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmLogoutOpen]);

  const requestLogout = () => {
    setMobileOpen(false);
    setConfirmLogoutOpen(true);
  };

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    logout();
  };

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
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:sticky lg:top-0 lg:h-screen relative overflow-hidden bg-gradient-to-b from-[#0F2942] via-[#133352] to-[#0B2038] text-white shrink-0 border-r border-[#0F2942]/15">
        {/* Ảnh nền hoa sen giữ nguyên tỷ lệ 1:2, hòa tan mượt vào nền xanh navy */}
        <div
          className="sidebar-lotus-photo absolute inset-x-0 bottom-0 w-full aspect-[1/2] max-h-[82%] pointer-events-none"
          aria-hidden="true"
        />
        {/* Lớp phủ hòa sắc xanh navy: dịu vùng hoa sen, giữ tương phản sắc nét ở đầu & đáy */}
        <div
          className="sidebar-lotus-tint absolute inset-0 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col h-full">
          <div className="px-5 py-4 border-b border-white/15 flex items-center gap-3">
            <img
              src="/logo-bca.png"
              alt="Logo Bộ Công an"
              className="w-11 h-11 object-contain shrink-0 drop-shadow-sm"
            />
            <div>
              <div className="font-bold text-sm tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                THANH TRA SỐ
              </div>
              <div className="text-xs text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
                Phân hệ Phòng 1 (Tổng hợp)
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[6px] text-[0.9375rem] font-medium tracking-[0.005em] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                    active
                      ? 'bg-white text-[#0F2942] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.28)]'
                      : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] hover:bg-white/15 active:bg-white/20'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3.5 m-3 rounded-lg bg-[#0A1E36]/80 backdrop-blur-md border border-white/20 text-xs text-slate-100 space-y-1.5 shadow-md">
            <div className="font-semibold text-white truncate">{currentUser.fullName}</div>
            <div className="text-slate-200 truncate">{currentUser.title}</div>
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              <span className="inline-block px-2 py-0.5 rounded-[4px] bg-white/20 text-white font-medium">
                {roleInfo.label}
              </span>
              {currentUser.authMethod && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-emerald-500/25 text-emerald-100 font-medium">
                  <KeyRound className="w-3 h-3" />
                  {currentUser.authMethod}
                </span>
              )}
            </div>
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
          <aside className="relative w-64 overflow-hidden bg-gradient-to-b from-[#0F2942] via-[#133352] to-[#0B2038] text-white flex flex-col z-10">
            <div
              className="sidebar-lotus-photo absolute inset-x-0 bottom-0 w-full aspect-[1/2] max-h-[82%] pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="sidebar-lotus-tint absolute inset-0 pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col h-full">
              <div className="p-4 border-b border-white/15 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/logo-bca.png"
                    alt="Logo Bộ Công an"
                    className="w-8 h-8 object-contain shrink-0 drop-shadow-sm"
                  />
                  <span className="font-bold text-sm truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                    THANH TRA SỐ — PHÒNG 1
                  </span>
                </div>
                <IconButton
                  onClick={() => setMobileOpen(false)}
                  aria-label="Đóng menu"
                  className="text-white hover:bg-white/15 active:bg-white/25"
                >
                  <X className="w-5 h-5" />
                </IconButton>
              </div>
              <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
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
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[6px] text-sm font-medium tracking-[0.01em] transition-all cursor-pointer ${
                        activeTab === item.id
                          ? 'bg-white text-[#0F2942] shadow-[0_2px_8px_rgba(0,0,0,0.28)]'
                          : 'text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] hover:bg-white/15 active:bg-white/20'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-3 border-t border-white/15 bg-[#0A1E36]/60 backdrop-blur-sm">
                <Button
                  variant="banner-outlined"
                  size="sm"
                  hasLeadingIcon
                  onClick={requestLogout}
                  className="w-full"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Đăng xuất
                </Button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-20 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu"
              className="lg:hidden text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </IconButton>
            <img
              src="/logo-bca.png"
              alt="Logo Bộ Công an"
              className="lg:hidden w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                {currentNav?.label}
              </h1>
              <p className="text-[0.8125rem] text-slate-600 hidden sm:block truncate mt-0.5">
                Hệ thống Tham mưu, Tổng hợp & Quản trị Rủi ro Thanh tra CAND
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <AccessibilityControls tone="light" />
            <span
              className={`hidden xl:inline-flex items-center px-3 py-1 rounded-[4px] text-[0.8125rem] font-semibold border ${roleInfo.badgeClass}`}
            >
              {roleInfo.label}
            </span>
            <div className="hidden md:block text-right">
              <div className="text-sm font-semibold text-slate-900">{currentUser.fullName}</div>
              <div className="text-xs text-slate-600">
                {currentUser.authMethod || currentUser.username}
              </div>
            </div>
            <Button
              variant="outlined"
              size="sm"
              hasLeadingIcon
              onClick={requestLogout}
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </Button>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-8 lg:px-10 max-w-6xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Hộp thoại xác nhận đăng xuất */}
      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setConfirmLogoutOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="logout-confirm-title"
                  className="text-base font-bold text-slate-900"
                >
                  Xác nhận đăng xuất
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Bạn có chắc chắn muốn đăng xuất khỏi tài khoản{' '}
                  <span className="font-semibold text-slate-800">{currentUser.fullName}</span>{' '}
                  không?
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <Button
                variant="outlined"
                size="md"
                onClick={() => setConfirmLogoutOpen(false)}
              >
                Hủy
              </Button>
              <Button
                variant="danger"
                size="md"
                hasLeadingIcon
                onClick={handleConfirmLogout}
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </Button>
            </div>
          </div>
        </div>
      )}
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
