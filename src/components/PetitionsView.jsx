import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  AlertTriangle,
  CopyCheck,
  CheckCircle2,
  Clock,
  ChevronRight,
  X,
  Send,
  History,
  User,
  RotateCcw,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { PETITION_TYPES, PETITION_STATUSES } from '../data/petitionsData';
import { OFFICER_OPTIONS } from '../data/mockData';
import { findDuplicatePetition } from '../utils/petitions';
import { formatDateTime, formatViDate, getDeadlineMeta, parseViDate } from '../utils/date';
import { useExecutiveEntrance } from '../utils/motion';
import { Button, IconButton, SegmentedButtons } from './ui/Button';
import { Badge } from './ui/Badge';
import { OverlayPortal } from './ui/OverlayPortal';
import TargetUnitsManagerModal from './ui/TargetUnitsManagerModal';

function getStatusTone(status) {
  if (status === 'Đã giải quyết') return 'success';
  if (status === 'Trùng lặp') return 'neutral';
  if (status === 'Đang xác minh') return 'warning';
  if (status === 'Đã chuyển xử lý') return 'primary';
  return 'gold';
}

export default function PetitionsView({ focusItemId = null, onClearFocus }) {
  const { petitions, setPetitions, currentUser, addLog, scopeMode, permissions, targetUnits } = useApp();
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [typeFilter, setTypeFilter] = useState('Tất cả');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [unitsModalOpen, setUnitsModalOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [toastMsg, showToast] = useToast(3000);
  const pageRef = useRef(null);

  useExecutiveEntrance(pageRef, []);

  // Create form state
  const [sender, setSender] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [type, setType] = useState(PETITION_TYPES[0]);
  const [targetUnit, setTargetUnit] = useState(targetUnits[0] || '');

  useEffect(() => {
    if (targetUnits.length > 0 && !targetUnits.includes(targetUnit)) {
      setTargetUnit(targetUnits[0]);
    }
  }, [targetUnits, targetUnit]);
  const [domain, setDomain] = useState('Quản lý hành chính & Tiếp công dân');
  const [summary, setSummary] = useState('');
  const [assignee, setAssignee] = useState(OFFICER_OPTIONS[0].name);
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return formatViDate(d);
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (focusItemId && petitions.some((p) => p.id === focusItemId)) {
      setSelectedId(focusItemId);
      onClearFocus?.();
    }
  }, [focusItemId, petitions, onClearFocus]);

  const liveDuplicate = useMemo(
    () =>
      findDuplicatePetition(
        { sender, isAnonymous, targetUnit, summary },
        petitions
      ),
    [sender, isAnonymous, targetUnit, summary, petitions]
  );

  const enrichedPetitions = useMemo(
    () =>
      petitions.map((p) => ({
        ...p,
        _deadlineMeta: getDeadlineMeta(
          p.deadline,
          p.status === 'Đã giải quyết' || p.status === 'Trùng lặp' ? 'Hoàn thành' : p.status
        ),
      })),
    [petitions]
  );

  const stats = useMemo(() => {
    const active = enrichedPetitions.filter(
      (p) => p.status !== 'Đã giải quyết' && p.status !== 'Trùng lặp'
    );
    return {
      total: enrichedPetitions.length,
      verifying: enrichedPetitions.filter((p) => p.status === 'Đang xác minh').length,
      duplicates: enrichedPetitions.filter((p) => p.status === 'Trùng lặp').length,
      urgent: active.filter((p) => p._deadlineMeta.isOverdue || p._deadlineMeta.isDueSoon).length,
    };
  }, [enrichedPetitions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedPetitions.filter((p) => {
      if (scopeMode === 'mine' && currentUser && !p.assignee.includes(currentUser.fullName.split(' ').slice(-2).join(' '))) {
        return false;
      }
      if (statusFilter !== 'Tất cả' && p.status !== statusFilter) return false;
      if (typeFilter !== 'Tất cả' && p.type !== typeFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.sender.toLowerCase().includes(q) ||
        p.targetUnit.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });
  }, [enrichedPetitions, scopeMode, currentUser, statusFilter, typeFilter, query]);

  const selectedPetition = enrichedPetitions.find((p) => p.id === selectedId) || null;

  const handleCreatePetition = (e) => {
    e.preventDefault();
    setFormError('');
    if (!summary.trim()) {
      setFormError('Vui lòng nhập tóm tắt nội dung đơn thư.');
      return;
    }
    if (!isAnonymous && !sender.trim()) {
      setFormError('Vui lòng nhập tên người gửi hoặc đánh dấu "Đơn nặc danh".');
      return;
    }
    if (!parseViDate(deadline)) {
      setFormError('Hạn giải quyết phải đúng định dạng DD/MM/YYYY.');
      return;
    }

    const nextIdx = String(petitions.length + 1).padStart(2, '0');
    const isDup = Boolean(liveDuplicate);
    const newPetition = {
      id: `DT-2026-${nextIdx}`,
      code: `Đơn số ${150 + petitions.length}/${type === 'Tố cáo' ? 'TC' : type === 'Khiếu nại' ? 'KN' : 'PA'}-P1`,
      receivedAt: formatViDate(new Date()),
      sender: isAnonymous ? 'Đơn nặc danh' : sender.trim(),
      isAnonymous,
      type,
      targetUnit,
      domain: domain.trim() || 'Tổng hợp',
      summary: summary.trim(),
      status: isDup ? 'Trùng lặp' : 'Mới tiếp nhận',
      deadline: deadline.trim(),
      assignee,
      duplicateOfId: isDup ? liveDuplicate.petition.id : null,
      history: [
        {
          id: `PH-${Date.now()}`,
          time: formatDateTime(),
          actor: currentUser?.fullName || 'Cán bộ Phòng 1',
          action: isDup
            ? `Tiếp nhận đơn — hệ thống tự gắn nhãn trùng với ${liveDuplicate.petition.id} (${liveDuplicate.reason}).`
            : 'Tiếp nhận đơn mới vào sổ theo dõi KNTC.',
        },
      ],
    };

    setPetitions((prev) => [newPetition, ...prev]);
    addLog(`Tiếp nhận đơn thư ${newPetition.id} (${newPetition.targetUnit})${isDup ? ' — Trùng lặp' : ''}`);
    showToast(`Đã tiếp nhận ${newPetition.id}. Điểm rủi ro đơn vị đã tự động cập nhật.`);
    setSender('');
    setIsAnonymous(false);
    setSummary('');
    setCreateOpen(false);
  };

  const handleStatusChange = (id, nextStatus) => {
    const event = {
      id: `PH-${Date.now()}`,
      time: formatDateTime(),
      actor: currentUser?.fullName || 'Cán bộ Phòng 1',
      action: `Chuyển trạng thái hồ sơ sang "${nextStatus}".`,
    };
    setPetitions((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: nextStatus, history: [event, ...(p.history || [])] } : p
      )
    );
    addLog(`Cập nhật trạng thái đơn thư ${id} → ${nextStatus}`);
    showToast(`Đã chuyển ${id} → "${nextStatus}".`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!noteInput.trim() || !selectedPetition) return;
    const event = {
      id: `PH-${Date.now()}`,
      time: formatDateTime(),
      actor: currentUser?.fullName || 'Cán bộ Phòng 1',
      action: noteInput.trim(),
    };
    setPetitions((prev) =>
      prev.map((p) =>
        p.id === selectedPetition.id ? { ...p, history: [event, ...(p.history || [])] } : p
      )
    );
    addLog(`Ghi nhận xử lý trên đơn thư ${selectedPetition.id}`);
    setNoteInput('');
    showToast('Đã lưu nhật ký xử lý đơn thư.');
  };

  const hasFilter = statusFilter !== 'Tất cả' || typeFilter !== 'Tất cả' || query.trim() !== '';

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Tiếp công dân &amp; KNTC
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Quản lý Đơn thư &amp; Khiếu nại Tố cáo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {permissions.canManageUnits && (
            <Button variant="outlined" size="md" hasLeadingIcon onClick={() => setUnitsModalOpen(true)}>
              <Building2 className="w-4 h-4" aria-hidden="true" />
              Quản lý đơn vị
            </Button>
          )}
          <Button variant="primary" size="md" hasLeadingIcon onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tiếp nhận đơn thư
          </Button>
        </div>
      </div>

      {/* 4 Thẻ chỉ số tách rời mỗi thẻ một màu */}
      <div
        data-gsap="reveal"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          {
            label: 'Tổng hồ sơ đơn',
            value: stats.total,
            dot: 'kpi-bar-indigo',
            pill: 'Đang theo dõi',
            surfaceCls: 'kpi-surface-indigo',
            pillCls: 'bg-surface kpi-ink-indigo border-line',
          },
          {
            label: 'Đang xác minh',
            value: stats.verifying,
            dot: 'bg-warning-dot',
            pill: 'Thẩm tra',
            surfaceCls: 'kpi-surface-warning',
            pillCls: 'bg-surface text-warning-ink border-warning-border',
          },
          {
            label: 'Đơn trùng lặp',
            value: stats.duplicates,
            dot: 'bg-brand',
            pill: 'Đã gộp',
            surfaceCls: 'kpi-surface-emerald',
            pillCls: 'bg-surface text-brand-ink border-brand-border',
          },
          {
            label: 'Sắp / Quá hạn',
            value: stats.urgent,
            dot: 'bg-danger',
            pill: 'Ưu tiên',
            surfaceCls: 'kpi-surface-danger',
            pillCls: 'bg-surface text-danger-strong border-danger-border',
          },
        ].map((item) => (
          <div
            key={item.label}
            className={`${item.surfaceCls} card-elevated-hover rounded-2xl p-5 flex flex-col justify-between gap-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary">
                <span className={`w-2 h-2 rounded-full shrink-0 ${item.dot}`} aria-hidden="true" />
                {item.label}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${item.pillCls}`}>
                {item.pill}
              </span>
            </div>
            <div className="text-[32px] font-bold tabular-nums leading-none tracking-[-0.03em] text-ink">
              {String(item.value).padStart(2, '0')}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div data-gsap="reveal" className="card-elevated rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedButtons
            ariaLabel="Lọc đơn thư theo trạng thái"
            options={['Tất cả', ...PETITION_STATUSES]}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              aria-label="Lọc theo loại đơn"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink"
            >
              <option value="Tất cả">Loại: Tất cả</option>
              {PETITION_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <div className="relative flex-1 sm:w-60">
              <label htmlFor="petition-search" className="sr-only">Tìm kiếm đơn thư</label>
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="petition-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm mã, người gửi, đơn vị..."
                className="w-full h-9 pl-8.5 pr-3 text-xs bg-surface border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
            </div>
          </div>
        </div>
        {(toastMsg || hasFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-line-subtle">
            {toastMsg ? (
              <span role="status" className="inline-flex items-center gap-1.5 text-brand-ink font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {toastMsg}
              </span>
            ) : <span />}
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('Tất cả');
                  setTypeFilter('Tất cả');
                  setQuery('');
                }}
                className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        )}
      </div>

      {/* Ledger */}
      <section data-gsap="reveal" className="card-elevated rounded-2xl overflow-hidden" aria-label="Danh sách đơn thư">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            Không có đơn thư nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-line-subtle">
            {filtered.map((p) => {
              const dm = p._deadlineMeta;
              return (
                <article
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className="px-4 py-4 sm:px-5 hover:bg-surface-subtle transition-colors flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-5 cursor-pointer"
                >
                  <div className="lg:w-36 shrink-0">
                    <div className="font-mono text-xs font-semibold text-brand-ink">{p.id}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">{p.code}</div>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getStatusTone(p.status)} dot>
                        {p.status}
                      </Badge>
                      <span className="text-[11px] font-medium text-ink-secondary">{p.type}</span>
                      {p.duplicateOfId && (
                        <Badge tone="neutral" icon={CopyCheck}>
                          Trùng {p.duplicateOfId}
                        </Badge>
                      )}
                      {dm.isOverdue && (
                        <Badge tone="danger" icon={AlertTriangle}>
                          Quá hạn {dm.daysOverdue} ngày
                        </Badge>
                      )}
                      {!dm.isOverdue && dm.isDueSoon && (
                        <Badge tone="warning" icon={Clock}>
                          Còn {dm.daysLeft} ngày
                        </Badge>
                      )}
                    </div>
                    <h2 className="font-sans text-sm font-semibold text-ink leading-snug">
                      {p.summary}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3" aria-hidden="true" />
                        {p.sender}
                      </span>
                      <span>• Đối tượng: <strong className="text-ink-secondary">{p.targetUnit}</strong></span>
                      <span>• Phụ trách: {p.assignee}</span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-between lg:justify-end gap-3">
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      Hạn {p.deadline}
                    </span>
                    <ChevronRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Detail Drawer */}
      <OverlayPortal open={Boolean(selectedPetition)} onClose={() => setSelectedId(null)} align="right">
        {selectedPetition && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="petition-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-surface h-[100dvh] shadow-2xl border-l border-line flex flex-col animate-drawer overflow-hidden"
          >
            <div className="emerald-gradient-surface text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="font-mono text-xs text-gold-light font-semibold">
                  {selectedPetition.id} • {selectedPetition.code}
                </div>
                <h3 id="petition-drawer-title" className="text-base font-bold text-white">
                  {selectedPetition.targetUnit}
                </h3>
                <p className="text-xs text-emerald-100/85">{selectedPetition.type} • Nhận ngày {selectedPetition.receivedAt}</p>
              </div>
              <IconButton
                onClick={() => setSelectedId(null)}
                aria-label="Đóng chi tiết đơn thư"
                className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </IconButton>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="rounded-xl bg-surface-subtle border border-line p-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Nội dung đơn thư
                </div>
                <p className="text-sm font-medium text-ink leading-relaxed">
                  {selectedPetition.summary}
                </p>
                <div className="pt-2 border-t border-line-subtle space-y-1 text-ink-secondary">
                  <div>Người gửi: <strong className="text-ink">{selectedPetition.sender}</strong></div>
                  <div>Lĩnh vực: {selectedPetition.domain}</div>
                  <div>Cán bộ xử lý: <strong className="text-ink">{selectedPetition.assignee}</strong></div>
                  <div>Hạn giải quyết: <strong className="font-mono text-ink">{selectedPetition.deadline}</strong></div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-bold text-ink block">Chuyển bước xử lý</span>
                <div className="flex flex-wrap gap-1.5">
                  {PETITION_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={selectedPetition.status === st}
                      onClick={() => handleStatusChange(selectedPetition.id, st)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        selectedPetition.status === st
                          ? 'bg-brand text-white border-brand font-semibold'
                          : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddNote} className="space-y-2 pt-3 border-t border-line-subtle">
                <label htmlFor="petition-note" className="font-bold text-ink block">
                  Ghi nhật ký xác minh / chuyển đơn
                </label>
                <div className="flex gap-2">
                  <input
                    id="petition-note"
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="VD: Đã xác minh xong nội dung phản ánh..."
                    className="flex-1 h-9 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink"
                  />
                  <Button type="submit" size="sm" variant="primary" hasLeadingIcon disabled={!noteInput.trim()}>
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    Lưu
                  </Button>
                </div>
              </form>

              <div className="pt-3 border-t border-line-subtle space-y-2.5">
                <div className="font-bold text-ink flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                  Lịch sử xử lý ({selectedPetition.history?.length || 0})
                </div>
                <ol className="relative pl-4 space-y-3 before:content-[''] before:absolute before:left-[4px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-line">
                  {(selectedPetition.history || []).map((h) => (
                    <li key={h.id} className="relative">
                      <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-surface border-2 border-brand" aria-hidden="true" />
                      <div className="text-ink font-medium">{h.action}</div>
                      <div className="text-[11px] font-mono text-ink-muted mt-0.5">{h.actor} • {h.time}</div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </OverlayPortal>

      {/* Create Petition Modal */}
      <OverlayPortal open={createOpen} onClose={() => setCreateOpen(false)}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-petition-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl bg-surface rounded-2xl border border-line shadow-2xl overflow-hidden animate-modal max-h-[90vh] flex flex-col"
        >
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h3 id="create-petition-title" className="text-base font-bold text-ink">
              Tiếp nhận đơn thư mới
            </h3>
            <IconButton onClick={() => setCreateOpen(false)} aria-label="Đóng form tiếp nhận">
              <X className="w-4 h-4" aria-hidden="true" />
            </IconButton>
          </div>

          <form onSubmit={handleCreatePetition} className="p-5 overflow-y-auto space-y-4 text-xs">
            {formError && (
              <div role="alert" className="p-3 rounded-xl bg-danger-soft border border-danger-border text-danger-strong font-medium">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="pt-type" className="block font-semibold text-ink-secondary mb-1">Loại đơn</label>
                <select id="pt-type" value={type} onChange={(e) => setType(e.target.value)} className="w-full h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink">
                  {PETITION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="pt-unit" className="block font-semibold text-ink-secondary">Đơn vị liên quan</label>
                  {permissions.canManageUnits && (
                    <button
                      type="button"
                      onClick={() => setUnitsModalOpen(true)}
                      className="text-[11px] font-semibold text-brand-ink hover:underline cursor-pointer"
                    >
                      Thêm / Sửa
                    </button>
                  )}
                </div>
                <select id="pt-unit" value={targetUnit} onChange={(e) => setTargetUnit(e.target.value)} className="w-full h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink">
                  {targetUnits.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="pt-sender" className="font-semibold text-ink-secondary">Người gửi đơn</label>
                  <label className="inline-flex items-center gap-1.5 text-ink-muted cursor-pointer">
                    <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} className="accent-[#0E6E35]" />
                    Đơn nặc danh
                  </label>
                </div>
                <input
                  id="pt-sender"
                  type="text"
                  disabled={isAnonymous}
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="Họ và tên công dân / tổ chức"
                  className="w-full h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink disabled:opacity-50"
                />
              </div>
              <div>
                <label htmlFor="pt-assignee" className="block font-semibold text-ink-secondary mb-1">Cán bộ thụ lý</label>
                <select id="pt-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} className="w-full h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink">
                  {OFFICER_OPTIONS.map((o) => <option key={o.name} value={o.name}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pt-deadline" className="block font-semibold text-ink-secondary mb-1">Hạn giải quyết (DD/MM/YYYY)</label>
                <input id="pt-deadline" type="text" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full h-9 px-3 font-mono bg-surface border border-line-strong rounded-lg text-ink" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="pt-domain" className="block font-semibold text-ink-secondary mb-1">Lĩnh vực</label>
                <input id="pt-domain" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} className="w-full h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="pt-summary" className="block font-semibold text-ink-secondary mb-1">Tóm tắt nội dung *</label>
                <textarea id="pt-summary" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Mô tả nội dung chính để hệ thống tự rà trùng đơn..." className="w-full px-3 py-2 bg-surface border border-line-strong rounded-lg text-ink" />
              </div>
            </div>

            {liveDuplicate && (
              <div className="rounded-xl bg-warning-soft border border-warning-border p-3.5 flex items-start gap-2.5 text-warning-ink">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="leading-relaxed">
                  <div className="font-bold">Cảnh báo có khả năng trùng lặp ({liveDuplicate.score}%)</div>
                  <div className="mt-0.5">
                    Khớp với <strong>{liveDuplicate.petition.id}</strong>: {liveDuplicate.reason}. Nếu lưu, đơn sẽ tự gắn trạng thái &ldquo;Trùng lặp&rdquo;.
                  </div>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-line-subtle flex justify-end gap-2">
              <Button variant="outlined" size="md" onClick={() => setCreateOpen(false)}>Hủy</Button>
              <Button type="submit" variant="primary" size="md" hasLeadingIcon>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Tiếp nhận đơn
              </Button>
            </div>
          </form>
        </div>
      </OverlayPortal>

      <TargetUnitsManagerModal open={unitsModalOpen} onClose={() => setUnitsModalOpen(false)} />
    </div>
  );
}
