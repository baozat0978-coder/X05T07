import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ArrowRight,
  CalendarDays,
  Search,
  Sun,
  Moon,
  UserCheck,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AuthContext';
import { ROLES } from './data/authData';
import { getInitials } from './utils/format';
import { getIsoWeekInfo } from './utils/date';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import BulletinBoardView from './components/BulletinBoardView';
import PlanningView from './components/PlanningView';
import PetitionsView from './components/PetitionsView';
import ReportingView from './components/ReportingView';
import PostInspectionView from './components/PostInspectionView';
import KnowledgeView from './components/KnowledgeView';
import AdminView from './components/AdminView';
import AuditLogView from './components/AuditLogView';
import { Button, IconButton } from './components/ui/Button';
import NotificationBell from './components/ui/NotificationBell';
import CommandPalette from './components/ui/CommandPalette';
import { lockViewportScroll } from './components/ui/OverlayPortal';
import {
  ThanhTraEmblemLogo,
  CommandRadarIcon,
  BulletinDispatchIcon,
  ScheduleGridIcon,
  ReportLedgerIcon,
  SealVerifyIcon,
  ArchiveVaultIcon,
  AccessMatrixIcon,
  AuditLogIcon,
  PetitionsIcon,
  InspectorateWatermark,
  SidebarRibbonLayer,
} from './components/ui/NavIcons';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Điều hành', group: 'Nghiệp vụ', icon: CommandRadarIcon },
  { id: 'bulletin', label: 'Bảng tin Phòng 1', group: 'Nghiệp vụ', icon: BulletinDispatchIcon },
  { id: 'petitions', label: 'Đơn thư KNTC', group: 'Nghiệp vụ', icon: PetitionsIcon },
  { id: 'planning', label: 'Kế hoạch', group: 'Nghiệp vụ', icon: ScheduleGridIcon },
  { id: 'reporting', label: 'Báo cáo tuần', group: 'Nghiệp vụ', icon: ReportLedgerIcon },
  { id: 'post-inspection', label: 'Đôn đốc kết luận', group: 'Nghiệp vụ', icon: SealVerifyIcon },
  { id: 'knowledge', label: 'Thư viện số', group: 'Nghiệp vụ', icon: ArchiveVaultIcon },
  { id: 'admin', label: 'Quản trị', group: 'Hệ thống', icon: AccessMatrixIcon, adminOnly: true },
  { id: 'audit-log', label: 'Nhật ký hệ thống', group: 'Hệ thống', icon: AuditLogIcon, adminOnly: true },
];

function SidebarContent({
  visibleNavItems,
  activeTab,
  onSelect,
  currentUser,
  roleInfo,
  onLogout,
  collapsed = false,
  mobile = false,
}) {
  const isCompact = collapsed && !mobile;
  const operationItems = visibleNavItems.filter((item) => item.group === 'Nghiệp vụ');
  const systemItems = visibleNavItems.filter((item) => item.group === 'Hệ thống');

  const renderNavButton = (item) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id, true)}
        title={isCompact ? item.label : undefined}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={`group relative flex items-center rounded-xl text-[13px] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8F2C0]/60 ${
          isCompact ? 'w-11 h-11 mx-auto justify-center' : 'w-full gap-3 px-3.5 py-2.5'
        } ${
          active
            ? 'bg-gradient-to-r from-[#0E6E35]/70 via-[#0E6E35]/40 to-white/[0.06] text-white ring-1 ring-[#C8F2C0]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_16px_rgba(0,0,0,0.28)] font-semibold'
            : 'text-[#B9C7C3] hover:text-white hover:bg-white/[0.06] font-medium'
        }`}
      >
        {active && !isCompact && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#C8F2C0]"
            aria-hidden="true"
          />
        )}
        <Icon
          active={active}
          className={`w-[20px] h-[20px] shrink-0 transition-transform duration-200 ${
            active
              ? 'text-[#C8F2C0] scale-105'
              : 'text-[#9CB0AA] group-hover:text-[#A7F3D0] group-hover:scale-105'
          }`}
        />
        {!isCompact && <span className="truncate">{item.label}</span>}
      </button>
    );
  };

  return (
    <div className="relative flex flex-col h-full command-surface text-slate-100 select-none border-r border-[#C8F2C0]/15 overflow-hidden">
      {/* Layered flowing signal ribbons background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-[#C8F2C0]/25"
      >
        <SidebarRibbonLayer className="w-full h-full" />
      </div>

      {/* Subtle architectural top hairline */}
      <div className="relative z-10 inset-x-0 top-0 h-[2px] gold-hairline opacity-75 shrink-0" aria-hidden="true" />

      {/* Brand */}
      <div
        className={`relative z-10 h-[64px] border-b border-white/[0.08] flex items-center shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <div className={`flex items-center min-w-0 ${isCompact ? 'justify-center' : 'gap-2.5'}`}>
          <div
            title={isCompact ? 'THANH TRA SỐ — Phòng 1' : undefined}
            className="w-9 h-10 rounded-lg bg-white/[0.04] ring-1 ring-[#C8F2C0]/20 flex items-center justify-center shrink-0 p-0.5"
          >
            <ThanhTraEmblemLogo className="w-7 h-9" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="font-bold text-[13px] tracking-[0.12em] text-white truncate">
                THANH TRA SỐ
              </div>
              <div className="text-[11px] text-[#C8F2C0]/90 truncate font-medium">
                Phòng 1 • Tổng hợp
              </div>
            </div>
          )}
        </div>
        {mobile && (
          <IconButton
            onClick={() => onSelect(activeTab, true)}
            aria-label="Đóng menu"
            className="text-slate-200 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </IconButton>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Điều hướng chính"
        className={`relative z-10 flex-1 py-5 overflow-y-auto ${isCompact ? 'px-2.5 space-y-1.5' : 'px-3 space-y-5'}`}
      >
        <div className="space-y-1">
          {!isCompact && (
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8CA39C]">
              Nghiệp vụ
            </div>
          )}
          {operationItems.map(renderNavButton)}
        </div>

        {systemItems.length > 0 && (
          <div className={`space-y-1 ${isCompact ? 'pt-2 border-t border-white/[0.08]' : ''}`}>
            {!isCompact && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8CA39C]">
                Hệ thống
              </div>
            )}
            {systemItems.map(renderNavButton)}
          </div>
        )}
      </nav>

      {/* Account Footer */}
      <div className={`relative z-10 border-t border-white/[0.08] space-y-2.5 shrink-0 ${isCompact ? 'p-2.5' : 'p-3.5'}`}>
        {isCompact ? (
          <div
            title={`${currentUser.fullName} (${roleInfo.label})`}
            className="w-10 h-10 mx-auto rounded-full bg-gradient-to-br from-[#0D4D28] to-[#0E6E35] border border-[#C8F2C0]/35 flex items-center justify-center text-[11px] font-semibold tracking-wider text-[#C8F2C0] shadow-sm"
          >
            {getInitials(currentUser.fullName)}
          </div>
        ) : (
          <div className="px-3.5 py-3 rounded-xl bg-white/[0.05] border border-white/[0.09] space-y-1">
            <div className="text-xs font-semibold text-white truncate">
              {currentUser.fullName}
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A7F3D0] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                {roleInfo.shortLabel}
              </span>
              <span className="font-mono text-[10.5px] text-[#9CB0AA]">@{currentUser.username}</span>
            </div>
          </div>
        )}

        {mobile && (
          <Button
            variant="banner-outlined"
            size="sm"
            hasLeadingIcon
            onClick={onLogout}
            className="w-full"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Đăng xuất
          </Button>
        )}
      </div>
    </div>
  );
}

function AppShell() {
  const { currentUser, logout, permissions, theme, toggleTheme, scopeMode, setScopeMode } = useApp();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [focusTargetId, setFocusTargetId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const userMenuRef = useRef(null);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const visibleNavItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || permissions.canManageSystem
  );

  useEffect(() => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    setPaletteOpen(false);
    setActiveTab('dashboard');
    setFocusTargetId(null);
  }, [currentUser?.id]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const releaseScroll = lockViewportScroll();
    const handleKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      releaseScroll();
      document.removeEventListener('keydown', handleKey);
    };
  }, [mobileOpen]);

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
  const { week: currentWeek, year: currentYear } = getIsoWeekInfo();

  const handleSelectNav = (tabId, closeMobile = false, targetId = null) => {
    if (tabId !== activeTab) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setActiveTab(tabId);
    setFocusTargetId(targetId);
    if (closeMobile) setMobileOpen(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={(tab, id) => handleSelectNav(tab, false, id)} />;
      case 'bulletin':
        return <BulletinBoardView focusItemId={focusTargetId} onClearFocus={() => setFocusTargetId(null)} />;
      case 'petitions':
        return <PetitionsView focusItemId={focusTargetId} onClearFocus={() => setFocusTargetId(null)} />;
      case 'planning':
        return <PlanningView />;
      case 'reporting':
        return <ReportingView />;
      case 'post-inspection':
        return <PostInspectionView focusItemId={focusTargetId} onClearFocus={() => setFocusTargetId(null)} />;
      case 'knowledge':
        return <KnowledgeView />;
      case 'admin':
        return permissions.canManageSystem ? <AdminView /> : <DashboardView onNavigate={(tab, id) => handleSelectNav(tab, false, id)} />;
      case 'audit-log':
        return permissions.canManageSystem ? <AuditLogView /> : <DashboardView onNavigate={(tab, id) => handleSelectNav(tab, false, id)} />;
      default:
        return <DashboardView onNavigate={(tab, id) => handleSelectNav(tab, false, id)} />;
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-canvas text-ink overflow-x-clip">
      <a href="#main-content" className="skip-link">
        Bỏ qua tới nội dung chính
      </a>

      {/* Sidebar Desktop */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 fixed inset-y-0 left-0 h-[100dvh] transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] z-30 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[248px]'
        }`}
      >
        <SidebarContent
          visibleNavItems={visibleNavItems}
          activeTab={activeTab}
          onSelect={(id) => handleSelectNav(id, false)}
          currentUser={currentUser}
          roleInfo={roleInfo}
          onLogout={logout}
          collapsed={sidebarCollapsed}
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Menu điều hướng">
          <div
            className="fixed inset-0 bg-[#041A0D]/65 backdrop-blur-[2px] animate-backdrop"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[min(17.5rem,85vw)] z-10 h-full shadow-2xl">
            <SidebarContent
              visibleNavItems={visibleNavItems}
              activeTab={activeTab}
              onSelect={handleSelectNav}
              currentUser={currentUser}
              roleInfo={roleInfo}
              onLogout={() => {
                setMobileOpen(false);
                logout();
              }}
              mobile
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding-left] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] print:pl-0 ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
        }`}
      >
        <header className="h-[60px] bg-surface/90 backdrop-blur-md border-b border-line px-3.5 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 gap-2 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden text-ink"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </IconButton>

            {/* Toggle thu gọn thanh bên (Desktop) */}
            <div className="hidden lg:flex items-center pr-3 border-r border-line">
              <button
                type="button"
                role="switch"
                aria-checked={!sidebarCollapsed}
                aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                title={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên (chỉ icon)'}
                data-checked={!sidebarCollapsed}
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                className="ios-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2"
              >
                <span className="ios-switch-thumb" />
              </button>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-xs font-medium text-ink-muted shrink-0">
                {currentNav?.group}
              </span>
              <span className="hidden sm:inline text-line-strong" aria-hidden="true">
                /
              </span>
              <span className="text-sm sm:text-[14.5px] font-semibold text-ink truncate">
                {currentNav?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScopeMode((prev) => (prev === 'mine' ? 'all' : 'mine'))}
              aria-pressed={scopeMode === 'mine'}
              title="Chuyển nhanh chế độ lọc: Toàn phòng hoặc chỉ Việc của tôi"
              className={`hidden xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition cursor-pointer ${
                scopeMode === 'mine'
                  ? 'bg-brand-soft border-brand-border text-brand-ink font-semibold'
                  : 'bg-surface border-line text-ink-secondary hover:border-line-strong hover:text-ink'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {scopeMode === 'mine' ? 'Việc của tôi' : 'Toàn phòng'}
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Mở tìm kiếm nhanh (Ctrl+K)"
              className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-full bg-surface border border-line hover:border-brand/45 text-xs text-ink-muted hover:text-ink transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Search className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
              <span>Tìm nhanh...</span>
              <kbd className="ml-1 px-1.5 py-0.5 rounded bg-surface-muted border border-line font-mono text-[10px] font-semibold text-ink-secondary">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối (ca trực đêm)'}
              className="w-9 h-9 rounded-full border border-line bg-surface hover:border-line-strong text-ink-secondary hover:text-ink flex items-center justify-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-gold-light" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <NotificationBell onNavigate={(tab, id) => handleSelectNav(tab, false, id)} />

            <div className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-subtle border border-line text-[11px] font-medium text-ink-secondary tabular-nums">
              <CalendarDays className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
              Tuần {currentWeek} • {currentYear}
            </div>

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className={`group flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
                  userMenuOpen
                    ? 'bg-brand-soft border-brand-border'
                    : 'bg-surface border-line hover:border-line-strong hover:bg-surface-subtle'
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#083A1E] to-[#0E6E35] text-[#C8F2C0] text-[11px] font-semibold tracking-wider flex items-center justify-center shrink-0 ring-1 ring-inset ring-[#C8F2C0]/30">
                  {getInitials(currentUser.fullName)}
                </span>
                <span className="hidden sm:flex flex-col items-start text-left min-w-0">
                  <span className="text-[12.5px] font-semibold text-ink leading-tight truncate max-w-[165px]">
                    {currentUser.fullName}
                  </span>
                  <span className="text-[10.5px] text-ink-muted leading-tight truncate max-w-[165px]">
                    {roleInfo.label}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-200 ${
                    userMenuOpen ? 'rotate-180 text-brand-ink' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="fixed right-3 top-[66px] w-[min(320px,calc(100vw-1.5rem))] sm:top-auto sm:absolute sm:right-0 sm:mt-2.5 sm:w-[320px] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl bg-surface shadow-[0_22px_52px_-10px_rgba(4,26,13,0.34),0_6px_16px_-4px_rgba(4,26,13,0.16)] border border-line z-40 animate-popover"
                >
                  {/* Top Dark Executive Credential Header */}
                  <div className="command-surface p-4 relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-[2px] gold-hairline" aria-hidden="true" />
                    <InspectorateWatermark
                      className="pointer-events-none absolute -right-5 -bottom-7 w-28 h-32 text-[#C8F2C0]/[0.09]"
                    />
                    <div className="relative z-10 flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-white/[0.08] border border-[#C8F2C0]/35 text-sm font-semibold tracking-wider text-[#C8F2C0] flex items-center justify-center shrink-0">
                        {getInitials(currentUser.fullName)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[15px] text-white leading-snug truncate">
                          {currentUser.fullName}
                        </div>
                        <div className="text-[11.5px] text-[#C7D7D3] truncate mt-0.5">
                          {currentUser.title}
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 mt-3.5 pt-3 border-t border-white/[0.1] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#C8F2C0]">
                        <Shield className="w-3 h-3" aria-hidden="true" />
                        {roleInfo.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#B9C7C3]">
                        @{currentUser.username}
                      </span>
                    </div>
                  </div>

                  {/* Crisp Metadata Body */}
                  <div className="px-4 py-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink-muted shrink-0">Đơn vị</span>
                      <span className="text-ink font-medium text-right truncate max-w-[195px]">
                        {currentUser.unit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink-muted shrink-0">Phiên gần nhất</span>
                      <span className="font-mono text-[11px] text-ink tabular-nums">
                        {currentUser.lastLogin}
                      </span>
                    </div>
                    <p className="pt-2.5 border-t border-line-subtle text-[11.5px] text-ink-secondary leading-relaxed">
                      {roleInfo.description}
                    </p>
                  </div>

                  {/* Footer Logout Action */}
                  <div className="p-2 pt-0">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="group w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-ink-secondary hover:text-danger-strong hover:bg-danger-soft transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        Đăng xuất khỏi phiên
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          key={activeTab}
          className="flex-1 px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 max-w-[1440px] w-full mx-auto min-w-0 animate-enter"
        >
          {renderContent()}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navItems={visibleNavItems}
        onNavigate={(tab, id) => handleSelectNav(tab, false, id)}
      />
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
