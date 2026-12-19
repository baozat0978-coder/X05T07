import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Users,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import {
  KpiConclusionSealIcon,
  KpiRecoveryPulseIcon,
  KpiTeamsDeployIcon,
  KpiAlertBeaconIcon,
} from './ui/NavIcons';
import { riskUnits, unitReports } from '../data/mockData';
import { ROLES } from '../data/authData';
import { useApp } from '../context/AuthContext';
import { getInitials } from '../utils/format';
import { computeLiveRiskUnits } from '../utils/riskEngine';
import { useExecutiveEntrance } from '../utils/motion';
import { SegmentedButtons } from './ui/Button';
import { StatCard } from './ui/StatCard';
import { Badge } from './ui/Badge';
import DutyRosterBar from './DutyRosterBar';
import AnalyticsSection from './dashboard/AnalyticsSection';
import RiskBreakdownModal from './dashboard/RiskBreakdownModal';

export default function DashboardView({ onNavigate }) {
  const {
    bulletinTasks,
    conclusions,
    plans,
    petitions,
    users,
    currentUser,
    systemConfig,
    scopeMode,
    targetUnits,
  } = useApp();
  const [riskFilter, setRiskFilter] = useState('Tất cả');
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [selectedRiskUnit, setSelectedRiskUnit] = useState(null);
  const pageRef = useRef(null);

  useExecutiveEntrance(pageRef, []);

  const highThreshold = systemConfig.riskHighThreshold;

  const syncedBaseUnits = useMemo(() => {
    const normalize = (s = '') => s.replace(/\s*\([^)]*\)\s*/g, '').trim().toLowerCase();
    const mapped = targetUnits.map((name, idx) => {
      const existing = riskUnits.find((r) => normalize(r.unit) === normalize(name));
      return existing
        ? { ...existing, unit: name }
        : {
            id: `RU-CUSTOM-${idx + 1}`,
            unit: name,
            domain: 'Đơn vị thuộc diện theo dõi',
          };
    });
    return mapped.length > 0 ? mapped : riskUnits;
  }, [targetUnits]);

  const computedRiskUnits = useMemo(
    () =>
      computeLiveRiskUnits({
        baseUnits: syncedBaseUnits,
        conclusions,
        plans,
        petitions,
        reports: unitReports,
        highThreshold,
      }),
    [syncedBaseUnits, conclusions, plans, petitions, highThreshold]
  );

  const overdueCount = conclusions.filter((c) => c.status === 'Quá hạn').length;
  const dueSoonCount = conclusions.filter((c) => c.status === 'Sắp đến hạn').length;
  const doneCount = conclusions.filter((c) => c.status === 'Đã hoàn thành').length;
  const totalConclusions = conclusions.length || 1;
  const completionNum = (doneCount / totalConclusions) * 100;
  const completionPct = completionNum.toFixed(1).replace('.', ',');
  const avgRecoveryNum =
    conclusions.reduce((sum, c) => sum + Number(c.progress || 0), 0) / totalConclusions;
  const avgRecoveryPct = avgRecoveryNum.toFixed(1).replace('.', ',');
  const overlapPlanCount = plans.filter(
    (p) => Boolean(p.overlapWith) || p.status.includes('Trùng')
  ).length;
  const overdueBadge = String(overdueCount).padStart(2, '0');

  const dynamicKpis = [
    {
      id: 'conclusion-rate',
      theme: 'indigo',
      icon: KpiConclusionSealIcon,
      label: 'Hoàn thành kết luận',
      value: `${completionPct}%`,
      progressPct: completionNum,
      delta: `${doneCount}/${conclusions.length} kết luận đã chốt`,
      targetTab: 'post-inspection',
    },
    {
      id: 'recovery-rate',
      theme: 'emerald',
      icon: KpiRecoveryPulseIcon,
      label: 'Khắc phục kiến nghị',
      value: `${avgRecoveryPct}%`,
      progressPct: avgRecoveryNum,
      delta: 'Tiến độ trung bình hậu thanh tra',
      targetTab: 'post-inspection',
    },
    {
      id: 'active-teams',
      theme: 'warning',
      icon: KpiTeamsDeployIcon,
      label: 'Kế hoạch & đoàn thanh tra',
      value: String(plans.length).padStart(2, '0'),
      statusPill: overlapPlanCount > 0 ? `${overlapPlanCount} trùng lịch` : 'Đồng bộ',
      delta: `${String(overlapPlanCount).padStart(2, '0')} cảnh báo trùng lịch kiểm tra`,
      targetTab: 'planning',
    },
    {
      id: 'overdue-alerts',
      theme: 'danger',
      icon: KpiAlertBeaconIcon,
      label: 'Kiến nghị cần đôn đốc',
      value: String(overdueCount + dueSoonCount).padStart(2, '0'),
      statusPill: overdueCount > 0 ? 'Khẩn' : 'Ổn định',
      delta: `${String(overdueCount).padStart(2, '0')} quá hạn • ${String(dueSoonCount).padStart(2, '0')} sắp đến hạn`,
      targetTab: 'post-inspection',
    },
  ];

  const highRiskCount = computedRiskUnits.filter((u) => u.level === 'Cao').length;
  const midRiskCount = computedRiskUnits.filter((u) => u.level === 'Trung bình').length;

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const aScore = a.active && a.isOnline ? 2 : a.active ? 1 : 0;
      const bScore = b.active && b.isOnline ? 2 : b.active ? 1 : 0;
      return bScore - aScore;
    });
  }, [users]);

  const onlineUsers = sortedUsers.filter((u) => u.active && u.isOnline);
  const displayedUsers = showAllUsers ? sortedUsers : onlineUsers;

  const filteredUnits =
    riskFilter === 'Tất cả'
      ? computedRiskUnits
      : computedRiskUnits.filter((u) => u.level === riskFilter);

  const spotlightTasks = useMemo(() => {
    if (scopeMode !== 'mine' || !currentUser) return bulletinTasks.slice(0, 4);
    const shortName = currentUser.fullName.split(' ').slice(-2).join(' ');
    return bulletinTasks
      .filter((t) => t.assignee?.includes(shortName) || t.supervisor?.includes(shortName))
      .slice(0, 4);
  }, [bulletinTasks, scopeMode, currentUser]);

  const getLevelMeta = (level) => {
    if (level === 'Cao') {
      return { tone: 'danger', bar: 'bg-[#A61B1B]', icon: ShieldAlert };
    }
    if (level === 'Trung bình') {
      return { tone: 'warning', bar: 'bg-[#D97706]', icon: AlertTriangle };
    }
    return { tone: 'success', bar: 'bg-[#0E6E35]', icon: ShieldCheck };
  };

  const getPriorityBadgeTone = (priority) => {
    if (priority === 'Khẩn') return 'danger';
    if (priority === 'Quan trọng') return 'warning';
    return 'primary';
  };

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header gọn gàng + 2 nút hành động trọng tâm */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Tổng quan chỉ huy
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Trung tâm Điều hành Phòng 1
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('reporting')}
            className="group inline-flex items-center gap-2 h-9.5 px-3.5 rounded-[8px] text-[13px] font-medium text-ink bg-surface border border-line hover:border-[#0E6E35]/50 hover:bg-surface-subtle shadow-[0_1px_2px_rgba(18,23,22,0.04)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/40"
          >
            <span>Báo cáo tuần</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 text-ink-muted group-hover:text-brand-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('post-inspection')}
            className="btn-curtain-crimson group inline-flex items-center h-9.5 rounded-[8px] pl-3.5 pr-2.5 text-[13px] font-semibold cursor-pointer shadow-[0_4px_12px_-4px_rgba(8,18,16,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A61B1B]/45 focus-visible:ring-offset-1"
          >
            <span className="relative z-10 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" aria-hidden="true" />
              <span>Xử lý quá hạn</span>
            </span>
            <span className="relative z-10 ml-3 pl-2.5 border-l border-white/20 font-mono text-[11px] font-semibold text-red-200 group-hover:text-white tabular-nums transition-colors">
              {overdueBadge}
            </span>
          </button>
        </div>
      </div>

      {/* Hero Trực ban 24/24 */}
      <div data-gsap="reveal">
        <DutyRosterBar />
      </div>

      {/* 4 Thẻ chỉ số điều hành tách rời nổi bật */}
      <section
        data-gsap="reveal"
        aria-label="Chỉ số điều hành chính"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {dynamicKpis.map((item) => (
          <StatCard
            key={item.id}
            theme={item.theme}
            showStatusDot={item.id === 'overdue-alerts' && overdueCount > 0}
            icon={item.icon}
            label={item.label}
            value={item.value}
            progressPct={item.progressPct ?? null}
            statusPill={item.statusPill ?? null}
            delta={item.delta}
            onClick={() => onNavigate(item.targetTab)}
          />
        ))}
      </section>

      {/* Biểu đồ phân tích tương tác (Recharts + live state) */}
      <AnalyticsSection
        conclusions={conclusions}
        plans={plans}
        riskUnits={computedRiskUnits}
        onNavigate={onNavigate}
      />

      {/* Không gian 2 cột: Risk Radar (7) + Nhân sự Online & Tiêu điểm Phòng 1 (5) */}
      <div data-gsap="reveal" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cột trái: Risk Radar */}
        <section
          aria-labelledby="risk-radar-heading"
          className="lg:col-span-7 card-elevated rounded-2xl overflow-hidden min-w-0"
        >
          <div className="px-4 py-4 sm:px-5 border-b border-line-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 id="risk-radar-heading" className="text-[16px] font-bold text-ink">
                Cảnh báo rủi ro (Risk Radar)
              </h2>
              <p className="text-xs text-ink-muted tabular-nums">
                {highRiskCount} mức cao (≥{highThreshold}) • {midRiskCount} trung bình • {computedRiskUnits.length} đơn vị theo dõi
              </p>
            </div>
            <SegmentedButtons
              ariaLabel="Lọc đơn vị theo mức độ rủi ro"
              options={['Tất cả', 'Cao', 'Trung bình', 'Thấp']}
              value={riskFilter}
              onChange={setRiskFilter}
            />
          </div>

          <div className="divide-y divide-line-subtle">
            {filteredUnits.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-ink-muted">
                Không có đơn vị nào thuộc nhóm rủi ro đã chọn.
              </div>
            ) : (
              filteredUnits.map((u) => {
                const meta = getLevelMeta(u.level);
                return (
                  <article
                    key={u.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedRiskUnit(u)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedRiskUnit(u);
                      }
                    }}
                    title="Nhấn để xem giải trình cách tính điểm rủi ro"
                    className="px-4 py-4 sm:px-5 hover:bg-surface-subtle transition-colors space-y-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink break-words">
                          {u.unit}
                        </div>
                        <div className="text-xs text-ink-muted break-words mt-0.5">{u.domain}</div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <Badge tone={meta.tone} icon={meta.icon}>
                          {u.level}
                        </Badge>
                        <span className="font-mono text-sm font-semibold text-ink tabular-nums sm:w-14 text-right">
                          {u.riskScore}
                          <span className="text-ink-muted font-normal">/100</span>
                        </span>
                      </div>
                    </div>

                    {/* Thanh điểm rủi ro — animate mượt bằng transform scaleX */}
                    <div
                      className="w-full h-2 bg-surface-muted rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={u.riskScore}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Điểm rủi ro của ${u.unit}`}
                    >
                      <div
                        data-gsap="meter"
                        className={`h-full rounded-full transition-transform duration-300 ${meta.bar}`}
                        style={{ width: `${u.riskScore}%` }}
                      />
                    </div>

                    <p className="text-xs text-ink-secondary leading-relaxed">{u.reason}</p>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Cột phải: Tài khoản đang Online + Việc trọng tâm Phòng 1 */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          {/* Nhân sự đang hoạt động */}
          <section
            aria-labelledby="online-staff-heading"
            className="card-elevated rounded-2xl overflow-hidden"
          >
            <div className="bg-surface-subtle px-4 py-3.5 sm:px-5 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2
                  id="online-staff-heading"
                  className="text-[15px] font-bold text-ink flex items-center gap-2"
                >
                  <Users className="w-4 h-4 text-brand-ink" aria-hidden="true" />
                  Đang làm việc
                </h2>
                <Badge tone="success" dot>
                  <span className="tabular-nums">
                    {onlineUsers.length}/{users.length} online
                  </span>
                </Badge>
              </div>

              <button
                type="button"
                onClick={() => setShowAllUsers((prev) => !prev)}
                className="text-xs font-semibold text-brand-ink hover:text-ink transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/40 rounded px-1"
              >
                {showAllUsers ? 'Chỉ Online' : 'Xem tất cả'}
              </button>
            </div>

            <div className="divide-y divide-line-subtle">
              {displayedUsers.map((u) => {
                const isWorking = u.active && u.isOnline;
                const isSelf = u.id === currentUser?.id;
                const roleMeta = ROLES[u.role];
                return (
                  <div
                    key={u.id}
                    className={`px-4 py-3 sm:px-5 flex items-start justify-between gap-3 transition-colors ${
                      isWorking ? 'bg-surface hover:bg-surface-subtle' : 'bg-surface-subtle opacity-80'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="relative shrink-0 mt-0.5">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-semibold tracking-wider ${
                            isWorking
                              ? 'bg-gradient-to-br from-[#083A1E] to-[#0E6E35] text-[#C8F2C0] ring-1 ring-[#C8F2C0]/30'
                              : 'bg-surface-muted text-ink-muted'
                          }`}
                        >
                          {getInitials(u.fullName)}
                        </div>
                        <span
                          title={isWorking ? 'Đang làm việc' : u.active ? 'Ngoại tuyến' : 'Đã khóa'}
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface ${
                            isWorking
                              ? 'bg-success-dot'
                              : u.active
                              ? 'bg-ink-muted'
                              : 'bg-danger'
                          }`}
                          aria-hidden="true"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-ink truncate">
                            {u.fullName}
                          </span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-brand-soft text-brand-ink text-[10px] font-semibold border border-brand-border">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-brand-ink truncate">
                          {u.title}
                        </div>
                        <div className="text-[11px] text-ink-muted truncate mt-0.5">
                          {isWorking ? u.currentActivity : `Đăng nhập cuối: ${u.lastLogin}`}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${roleMeta.badgeClass}`}
                      >
                        {roleMeta.shortLabel}
                      </span>
                      <span className="font-mono text-[10.5px] text-ink-muted">@{u.username}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Việc trọng tâm Phòng 1 */}
          <section
            aria-labelledby="spotlight-tasks-heading"
            className="card-elevated rounded-2xl overflow-hidden"
          >
            <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
              <h2 id="spotlight-tasks-heading" className="text-[15px] font-bold text-ink">
                Việc trọng tâm Phòng 1
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('bulletin')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:text-ink transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/40 rounded px-1"
              >
                Xem tất cả ({bulletinTasks.length})
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-line-subtle">
              {spotlightTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onNavigate('bulletin')}
                  className="w-full text-left px-4 py-3.5 sm:px-5 hover:bg-surface-subtle transition-colors space-y-2 cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E6E35]/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge tone={getPriorityBadgeTone(task.priority)} dot>
                        {task.priority}
                      </Badge>
                      <span className="font-mono text-[11px] font-semibold text-ink-muted">
                        {task.id}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-danger-strong shrink-0 tabular-nums">
                      <CalendarClock className="w-3 h-3" aria-hidden="true" />
                      {task.deadline}
                    </span>
                  </div>

                  <div className="text-[13.5px] font-semibold text-ink line-clamp-2 leading-snug">
                    {task.title}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-muted">
                    <span>
                      <strong className="font-medium text-ink-secondary">{task.assignee}</strong>
                      {task.assigneePosition ? ` • ${task.assigneePosition}` : ''}
                    </span>
                    <span className="text-ink-muted font-medium">{task.status}</span>
                  </div>

                  {task.supervisor && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-ink">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Phụ trách: {task.supervisor} ({task.supervisorRole})
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <RiskBreakdownModal
        unit={selectedRiskUnit}
        highThreshold={highThreshold}
        onClose={() => setSelectedRiskUnit(null)}
      />
    </div>
  );
}
