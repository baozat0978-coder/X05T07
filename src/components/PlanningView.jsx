import React, { useState, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  Plus,
  CheckCircle2,
  Search,
  Check,
  RotateCcw,
  ArrowRight,
  X,
  CalendarRange,
  ShieldCheck,
  LayoutList,
  GanttChart,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { parseViDate } from '../utils/date';
import { useExecutiveEntrance } from '../utils/motion';
import {
  EXTERNAL_TEAM_SCHEDULES,
  findPlanOverlap,
  getExternalSchedulesForUnit,
} from '../utils/planning';
import { Button, IconButton, SegmentedButtons } from './ui/Button';
import { OverlayPortal } from './ui/OverlayPortal';
import PlanningTimeline from './planning/PlanningTimeline';
import InspectionCaseDrawer from './planning/InspectionCaseDrawer';
import TargetUnitsManagerModal from './ui/TargetUnitsManagerModal';

const LEAD_UNITS = [
  'Phòng 2 / Thanh tra Bộ',
  'Phòng 3 / Thanh tra Bộ',
  'Phòng 4 / Thanh tra Bộ',
  'Thanh tra Công an tỉnh',
];

const inputCls =
  'w-full h-10 px-3 text-[13px] bg-surface-subtle border border-line rounded-lg text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35] transition';

function formatShortDate(dateStr = '') {
  const parts = dateStr.split('/');
  if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
  return dateStr;
}

function getYearFromDate(dateStr = '') {
  const parts = dateStr.split('/');
  return parts.length === 3 ? parts[2] : '';
}

export default function PlanningView() {
  const {
    plans,
    setPlans,
    permissions,
    addLog,
    systemConfig,
    currentUser,
    handoffPlanToConclusion,
    targetUnits,
  } = useApp();

  const [title, setTitle] = useState('');
  const [leadUnit, setLeadUnit] = useState(LEAD_UNITS[0]);
  const [targetUnit, setTargetUnit] = useState(targetUnits[0] || '');
  const [startDate, setStartDate] = useState('15/12/2026');
  const [endDate, setEndDate] = useState('28/12/2026');

  const [filterTab, setFilterTab] = useState('Tất cả');
  const [viewMode, setViewMode] = useState('Danh sách');
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unitsModalOpen, setUnitsModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [checkUnit, setCheckUnit] = useState(targetUnits[0] || '');
  const [formError, setFormError] = useState('');
  const [toastMsg, triggerToast] = useToast(3000);
  const pageRef = useRef(null);

  React.useEffect(() => {
    if (targetUnits.length > 0 && !targetUnits.includes(targetUnit)) {
      setTargetUnit(targetUnits[0]);
    }
    if (targetUnits.length > 0 && !targetUnits.includes(checkUnit)) {
      setCheckUnit(targetUnits[0]);
    }
  }, [targetUnits, targetUnit, checkUnit]);

  useExecutiveEntrance(pageRef, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  const handleUpdatePlan = (id, patch) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    triggerToast(`Đã cập nhật hồ sơ đoàn ${id}.`);
  };

  const handleHandoff = (plan) => {
    handoffPlanToConclusion(plan);
    triggerToast(`Đã chuyển giao ${plan.id} sang tab Đôn đốc kết luận.`);
  };

  const handleSuggestWindow = (unit, windowObj) => {
    setTargetUnit(unit);
    setStartDate(windowObj.startDate);
    setEndDate(windowObj.endDate);
    setFormError('');
    setDrawerOpen(true);
    triggerToast(`Đã gợi ý lịch trống cho ${unit}: ${windowObj.startDate} – ${windowObj.endDate}`);
  };

  const parsedStart = parseViDate(startDate);
  const parsedEnd = parseViDate(endDate);
  const dateRangeInvalid =
    !parsedStart || !parsedEnd || parsedStart.getTime() > parsedEnd.getTime();

  const detectedOverlap = useMemo(
    () => (dateRangeInvalid ? null : findPlanOverlap(targetUnit, startDate, endDate, plans)),
    [dateRangeInvalid, targetUnit, startDate, endDate, plans]
  );

  const checkedSchedules = useMemo(() => {
    const ext = getExternalSchedulesForUnit(checkUnit).map(
      (e) => `${e.label} (${e.startDate} – ${e.endDate})`
    );
    const active = plans
      .filter((p) => p.targetUnit === checkUnit)
      .map((p) => `${p.id} (${p.startDate} – ${p.endDate})`);
    return [...ext, ...active];
  }, [checkUnit, plans]);
  const checkedOverlap = checkedSchedules.join(' • ') || null;

  const handleAddPlan = (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Vui lòng nhập nội dung cuộc thanh tra.');
      return;
    }
    if (!parsedStart || !parsedEnd) {
      setFormError('Ngày không hợp lệ. Vui lòng nhập đúng định dạng DD/MM/YYYY.');
      return;
    }
    if (parsedStart.getTime() > parsedEnd.getTime()) {
      setFormError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      return;
    }
    const initialStatus = detectedOverlap
      ? 'Chờ điều phối (Trùng lịch)'
      : permissions.canApprovePlan || !systemConfig.requireLeaderApproval
      ? 'Đã phê duyệt'
      : 'Chờ Lãnh đạo duyệt';

    const newPlan = {
      id: `KH-2026-0${plans.length + 1}`,
      title: title.trim(),
      leadUnit,
      targetUnit,
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      status: initialStatus,
      overlapWith: detectedOverlap,
    };
    setPlans([newPlan, ...plans]);
    addLog(`Đề xuất kế hoạch ${newPlan.id} (${newPlan.targetUnit}) — ${initialStatus}`);
    setTitle('');
    setFormError('');
    setDrawerOpen(false);
    triggerToast(`Đã thêm ${newPlan.id} vào lịch điều phối.`);
  };

  const handlePlanDecision = (id, status) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    addLog(`${status === 'Đã phê duyệt' ? 'Phê duyệt' : 'Yêu cầu chỉnh sửa'} kế hoạch ${id}`);
    triggerToast(
      status === 'Đã phê duyệt' ? `Đã phê duyệt ${id}.` : `Đã chuyển ${id} sang yêu cầu sửa.`
    );
  };

  const approvedCount = useMemo(
    () => plans.filter((p) => p.status === 'Đã phê duyệt').length,
    [plans]
  );

  const conflictPlans = useMemo(
    () => plans.filter((p) => Boolean(p.overlapWith) || p.status.includes('Trùng')),
    [plans]
  );

  const firstConflict = conflictPlans[0] || null;

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (filterTab === 'Trùng lịch' && !p.overlapWith && !p.status.includes('Trùng')) {
        return false;
      }
      if (filterTab === 'Chờ duyệt' && p.status === 'Đã phê duyệt') {
        return false;
      }
      if (filterTab === 'Đã duyệt' && p.status !== 'Đã phê duyệt') {
        return false;
      }
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.leadUnit.toLowerCase().includes(q) ||
        p.targetUnit.toLowerCase().includes(q)
      );
    });
  }, [plans, filterTab, search]);

  const getStatusMeta = (p) => {
    if (p.overlapWith || p.status.includes('Trùng')) {
      return { dot: 'bg-danger', text: 'text-danger-strong' };
    }
    if (p.status.includes('chỉnh sửa')) {
      return { dot: 'bg-warning-dot', text: 'text-warning-ink' };
    }
    if (p.status === 'Đã phê duyệt') {
      return { dot: 'bg-[#0E6E35]', text: 'text-brand-ink' };
    }
    if (p.status.includes('Chờ')) {
      return { dot: 'bg-stone-400', text: 'text-ink-secondary' };
    }
    return { dot: 'bg-sky-600', text: 'text-ink-secondary' };
  };

  const openComposerForUnit = (unit) => {
    setTargetUnit(unit);
    setDrawerOpen(true);
  };

  return (
    <div ref={pageRef} className="space-y-6">
      {/* 1. Editorial Page Header */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Điều phối đoàn thanh tra
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Kế hoạch thanh tra
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="btn-curtain group h-9 px-4 rounded-[6px] text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/40 focus-visible:ring-offset-1"
        >
          <Plus className="relative z-10 w-4 h-4 text-white/90" />
          <span className="relative z-10">Lập kế hoạch mới</span>
        </button>
      </div>

      {/* 2. Executive Coordination Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Dark Command Telemetry Card */}
        <div className="lg:col-span-7 command-surface rounded-2xl p-4 sm:p-6 text-white flex flex-col justify-between gap-4 sm:gap-5 shadow-lg border border-white/10 min-w-0">
          <div className="space-y-3 sm:space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/65">
              Tình hình điều phối • Quý IV/2026
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/10">
              <div className="pr-2 sm:pr-4 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] text-white/60 leading-tight">Tổng kế hoạch</div>
                <div className="font-mono text-xl sm:text-3xl font-bold text-white tabular-nums mt-1">
                  {String(plans.length).padStart(2, '0')}
                </div>
              </div>
              <div className="px-2 sm:px-4 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] text-white/60 leading-tight">Đã phê duyệt</div>
                <div className="font-mono text-xl sm:text-3xl font-bold text-[#C8F2C0] tabular-nums mt-1">
                  {String(approvedCount).padStart(2, '0')}
                </div>
              </div>
              <div className="pl-2 sm:pl-4 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] text-white/60 leading-tight">Cảnh báo trùng</div>
                <div
                  className={`font-mono text-xl sm:text-3xl font-bold tabular-nums mt-1 ${
                    conflictPlans.length > 0 ? 'text-[#FCA5A5]' : 'text-[#C8F2C0]'
                  }`}
                >
                  {String(conflictPlans.length).padStart(2, '0')}
                </div>
              </div>
            </div>
          </div>

          {firstConflict ? (
            <div className="rounded-xl bg-white/[0.07] border border-white/[0.14] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
                <div className="text-xs min-w-0">
                  <div className="font-semibold text-white truncate">
                    {firstConflict.targetUnit} •{' '}
                    <span className="font-mono">
                      {firstConflict.startDate} – {firstConflict.endDate}
                    </span>
                  </div>
                  <div className="text-white/70 truncate mt-0.5">
                    Trùng: {firstConflict.overlapWith}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFilterTab('Trùng lịch')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#C8F2C0] shrink-0 cursor-pointer transition-colors"
              >
                <span>Lọc trùng lịch</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-white/[0.06] border border-white/[0.14] px-4 py-3 flex items-center gap-2.5 text-xs text-white/90">
              <ShieldCheck className="w-4 h-4 text-[#C8F2C0] shrink-0" />
              <span>Toàn bộ lịch điều phối hiện không phát sinh chồng chéo.</span>
            </div>
          )}
        </div>

        {/* Right 5 cols: Quick Anti-Overlap Checker Card */}
        <div className="lg:col-span-5 card-elevated rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Tra cứu trùng lịch nhanh
              </h3>
              <div className="flex items-center gap-2">
                {permissions.canManageUnits && (
                  <button
                    type="button"
                    onClick={() => setUnitsModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Thêm / Sửa đơn vị
                  </button>
                )}
                <CalendarRange className="w-4 h-4 text-ink-muted" />
              </div>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              {targetUnits.map((unit) => {
                const active = checkUnit === unit;
                const hasOverlap =
                  EXTERNAL_TEAM_SCHEDULES.some((e) => e.unit === unit) ||
                  plans.some((p) => p.targetUnit === unit);
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setCheckUnit(unit)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition cursor-pointer flex items-center justify-between gap-1.5 ${
                      active
                        ? 'border-[#0E6E35] bg-brand-soft text-brand-ink font-semibold'
                        : 'border-line bg-surface-subtle text-ink-secondary hover:bg-surface hover:border-line-strong'
                    }`}
                  >
                    <span className="truncate">{unit}</span>
                    {hasOverlap && (
                      <span className="w-1.5 h-1.5 rounded-full bg-danger shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            {checkedOverlap ? (
              <div className="rounded-lg bg-danger-soft border border-danger-border px-3.5 py-2.5 text-xs text-danger-strong flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-danger shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <span className="font-semibold">Đang có đoàn:</span> {checkedOverlap}
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-success-soft border border-success-border px-3.5 py-2.5 text-xs text-success-ink flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-success-ink shrink-0" />
                <span>Không ghi nhận lịch kiểm tra trùng khớp.</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => openComposerForUnit(checkUnit)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink hover:text-ink transition-colors cursor-pointer"
            >
              <span>Lập kế hoạch cho đơn vị này</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Coordination Schedule Ledger / Timeline */}
      <div data-gsap="reveal" className="card-elevated rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-line-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl bg-surface-muted p-1 border border-line" role="group" aria-label="Chế độ xem kế hoạch">
              <button
                type="button"
                aria-pressed={viewMode === 'Danh sách'}
                onClick={() => setViewMode('Danh sách')}
                className={`inline-flex items-center gap-1.5 h-7.5 px-3 rounded-lg text-xs font-medium cursor-pointer transition ${
                  viewMode === 'Danh sách' ? 'bg-surface text-brand-ink shadow-xs font-semibold' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                Danh sách
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'Timeline'}
                onClick={() => setViewMode('Timeline')}
                className={`inline-flex items-center gap-1.5 h-7.5 px-3 rounded-lg text-xs font-medium cursor-pointer transition ${
                  viewMode === 'Timeline' ? 'bg-surface text-brand-ink shadow-xs font-semibold' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <GanttChart className="w-3.5 h-3.5" aria-hidden="true" />
                Timeline
              </button>
            </div>
            {viewMode === 'Danh sách' && (
              <SegmentedButtons
                options={['Tất cả', 'Trùng lịch', 'Chờ duyệt', 'Đã duyệt']}
                value={filterTab}
                onChange={setFilterTab}
              />
            )}
            {toastMsg && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {toastMsg}
              </span>
            )}
          </div>

          {viewMode === 'Danh sách' && (
            <div className="relative w-full lg:w-64">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã, nội dung, đơn vị..."
                className="w-full h-9 pl-8.5 pr-3 text-xs bg-surface-subtle border border-line rounded-lg text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35] transition"
              />
            </div>
          )}
        </div>

        {viewMode === 'Timeline' ? (
          <PlanningTimeline
            plans={plans}
            defaultUnits={targetUnits}
            onSuggestWindow={handleSuggestWindow}
          />
        ) : filteredPlans.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-ink">
              Không có kế hoạch nào khớp bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterTab('Tất cả');
                setSearch('');
              }}
              className="text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
            >
              Hiển thị tất cả kế hoạch
            </button>
          </div>
        ) : (
          <div className="divide-y divide-line-subtle">
            {filteredPlans.map((p) => {
              const meta = getStatusMeta(p);
              const year = getYearFromDate(p.endDate) || getYearFromDate(p.startDate);
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlanId(p.id)}
                  className="px-4 py-4 sm:px-5 sm:py-4.5 hover:bg-surface-subtle transition-colors flex flex-col lg:flex-row lg:items-center gap-3.5 lg:gap-6 cursor-pointer"
                >
                  {/* Zone 1: Date & Code Rail */}
                  <div className="lg:w-40 shrink-0 lg:border-r lg:border-line-subtle lg:pr-5">
                    <div className="font-mono text-[13px] font-semibold text-ink tabular-nums">
                      {formatShortDate(p.startDate)} → {formatShortDate(p.endDate)}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                      <span>{p.id}</span>
                      {year && <span>• {year}</span>}
                    </div>
                  </div>

                  {/* Zone 2: Plan Details */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        {p.status}
                      </span>
                      <span className="text-line-strong hidden sm:inline">•</span>
                      <span className="text-xs text-ink-muted">
                        {p.leadUnit} →{' '}
                        <strong className="text-brand-ink font-semibold">{p.targetUnit}</strong>
                      </span>
                    </div>

                    <div className="text-[15px] font-semibold text-ink leading-snug">
                      {p.title}
                    </div>

                    {p.overlapWith && (
                      <div className="pt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-danger-soft border border-danger-border text-[11.5px] text-danger-strong font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 text-danger shrink-0" />
                          Trùng: {p.overlapWith}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Zone 3: Understated Leader Decision Controls */}
                  <div
                    className="shrink-0 flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPlanId(p.id)}
                      className="h-8 px-2.5 rounded-[6px] border border-line bg-surface hover:border-brand/50 text-ink-secondary hover:text-brand-ink text-xs font-medium cursor-pointer transition"
                    >
                      Hồ sơ đoàn
                    </button>
                    {permissions.canApprovePlan ? (
                      p.status !== 'Đã phê duyệt' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePlanDecision(p.id, 'Đã phê duyệt')}
                            className="h-8 px-3 rounded-[6px] bg-obsidian hover:bg-brand text-white border border-line-strong/40 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Phê duyệt</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlanDecision(p.id, 'Yêu cầu chỉnh sửa')}
                            className="h-8 px-2.5 rounded-[6px] text-ink-muted hover:text-warning-ink hover:bg-warning-soft border border-transparent hover:border-warning-border text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Yêu cầu sửa</span>
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-soft text-brand-ink text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          Đã phê duyệt
                        </span>
                      )
                    ) : (
                      <span
                        className={`text-xs font-medium ${
                          p.status === 'Đã phê duyệt' ? 'text-brand-ink' : 'text-ink-muted'
                        }`}
                      >
                        {p.status === 'Đã phê duyệt' ? 'Đã phê duyệt' : 'Chờ Lãnh đạo'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Right Slide-Over Drawer for Creating a New Plan */}
      <OverlayPortal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        align="right"
        backdropClass="bg-obsidian-deep/65"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-plan-title"
          className="w-full sm:max-w-md bg-surface h-[100dvh] shadow-2xl border-l border-line flex flex-col animate-drawer overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-line-subtle flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 id="create-plan-title" className="text-sm sm:text-base font-bold text-ink">
                  Lập kế hoạch thanh tra mới
                </h3>
              </div>
              <IconButton
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng"
                className="text-ink-muted hover:text-ink shrink-0"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            <form onSubmit={handleAddPlan} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    Nội dung cuộc thanh tra *
                  </label>
                  <textarea
                    rows={3}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Thanh tra chuyên đề quản lý dữ liệu dân cư..."
                    className="w-full px-3 py-2.5 text-[13px] bg-surface-subtle border border-line rounded-lg text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    Đơn vị chủ trì
                  </label>
                  <select
                    value={leadUnit}
                    onChange={(e) => setLeadUnit(e.target.value)}
                    className={inputCls}
                  >
                    {LEAD_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-ink-secondary">
                      Đơn vị được thanh tra
                    </label>
                    {permissions.canManageUnits && (
                      <button
                        type="button"
                        onClick={() => setUnitsModalOpen(true)}
                        className="text-[11px] font-semibold text-brand-ink hover:underline cursor-pointer"
                      >
                        Thêm / Sửa đơn vị
                      </button>
                    )}
                  </div>
                  <select
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.target.value)}
                    className={inputCls}
                  >
                    {targetUnits.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                      Từ ngày
                    </label>
                    <input
                      type="text"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                      Đến ngày
                    </label>
                    <input
                      type="text"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                {/* Live Anti-Overlap Diagnostic */}
                <div className="pt-2 space-y-2.5">
                  {formError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-danger-soft border border-danger-border p-3 text-xs text-danger-strong font-medium"
                    >
                      {formError}
                    </div>
                  )}
                  {dateRangeInvalid ? (
                    <div className="rounded-xl bg-danger-soft border border-danger-border p-3.5 flex items-start gap-2.5 text-xs text-danger-strong">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <div className="font-semibold">Khoảng ngày chưa hợp lệ</div>
                        <div className="mt-0.5">
                          Nhập đúng định dạng DD/MM/YYYY và đảm bảo Từ ngày ≤ Đến ngày.
                        </div>
                      </div>
                    </div>
                  ) : detectedOverlap ? (
                    <div className="rounded-xl bg-danger-soft border border-danger-border p-3.5 flex items-start gap-2.5 text-xs text-danger-strong">
                      <AlertTriangle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <div className="font-semibold">Cảnh báo chồng chéo</div>
                        <div className="mt-0.5">
                          Tại <strong>{targetUnit}</strong> đang có{' '}
                          <strong>{detectedOverlap}</strong>. Kế hoạch sẽ vào trạng thái chờ điều phối.
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-success-soft border border-success-border p-3.5 flex items-start gap-2.5 text-xs text-success-ink">
                      <CheckCircle2 className="w-4 h-4 text-success-ink shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <div className="font-semibold">Lịch hợp lệ</div>
                        <div className="mt-0.5">
                          <strong>{targetUnit}</strong> hiện chưa có đoàn kiểm tra trùng thời điểm.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-surface-subtle border-t border-line-subtle flex flex-wrap items-center justify-end gap-2.5">
                <Button
                  variant="outlined"
                  size="md"
                  onClick={() => setDrawerOpen(false)}
                >
                  Hủy
                </Button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="btn-curtain h-9 px-4 rounded-[6px] text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                >
                  <Plus className="relative z-10 w-4 h-4 text-white/90" />
                  <span className="relative z-10">Thêm vào lịch điều phối</span>
                </button>
              </div>
            </form>
        </div>
      </OverlayPortal>

      <InspectionCaseDrawer
        plan={selectedPlan}
        onClose={() => setSelectedPlanId(null)}
        onUpdatePlan={handleUpdatePlan}
        onHandoff={handleHandoff}
        currentUser={currentUser}
      />

      <TargetUnitsManagerModal open={unitsModalOpen} onClose={() => setUnitsModalOpen(false)} />
    </div>
  );
}
