import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  FileText,
  RotateCcw,
  CheckCircle2,
  BellRing,
  CalendarPlus,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { UNIT_OPTIONS, OFFICER_OPTIONS } from '../data/mockData';
import { formatViDate, formatDateTime, getDeadlineMeta } from '../utils/date';
import { useExecutiveEntrance } from '../utils/motion';
import { Button } from './ui/Button';
import { downloadDocOrSimulated } from './ui/FileUploadZone';
import TaskDocumentModal from './bulletin/TaskDocumentModal';
import CreateTaskModal from './bulletin/CreateTaskModal';

const PRIORITY_COLUMNS = [
  {
    key: 'Khẩn',
    label: 'Khẩn',
    ruleClass: 'border-b-2 border-[#B91C1C]',
    dotClass: 'bg-[#B91C1C]',
  },
  {
    key: 'Quan trọng',
    label: 'Quan trọng',
    ruleClass: 'border-b-2 border-[#D97706]',
    dotClass: 'bg-[#D97706]',
  },
  {
    key: 'Định kỳ',
    label: 'Định kỳ',
    ruleClass: 'border-b-2 border-[#0E6E35]',
    dotClass: 'bg-[#0E6E35]',
  },
];

/**
 * Clean Swiss-grid Bulletin Board: computes deadline metadata once per memo pass,
 * delegates document preview and task creation to focused modal components.
 */
export default function BulletinBoardView({ focusItemId = null, onClearFocus }) {
  const { bulletinTasks, setBulletinTasks, addLog, registerBlobUrl, currentUser, scopeMode } = useApp();

  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [unitFilter, setUnitFilter] = useState('Tất cả');
  const [officerFilter, setOfficerFilter] = useState('Tất cả');
  const [query, setQuery] = useState('');

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toastMsg, triggerToast] = useToast(3200);
  const pageRef = useRef(null);

  useExecutiveEntrance(pageRef, []);

  useEffect(() => {
    if (focusItemId && bulletinTasks.some((t) => t.id === focusItemId)) {
      setSelectedTaskId(focusItemId);
      onClearFocus?.();
    }
  }, [focusItemId, bulletinTasks, onClearFocus]);

  const selectedDocTask = bulletinTasks.find((t) => t.id === selectedTaskId) || null;

  const handleAddComment = (taskId, text) => {
    const comment = {
      id: `CM-${Date.now()}`,
      author: currentUser?.fullName || 'Cán bộ Phòng 1',
      time: formatDateTime(),
      text,
    };
    setBulletinTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, comments: [...(t.comments || []), comment] } : t))
    );
    addLog(`Thêm ý kiến trao đổi vào đầu việc ${taskId}`);
    triggerToast(`Đã gửi trao đổi trên "${taskId}".`);
  };

  const handleChangePriority = (taskId, newPriority) => {
    setBulletinTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, priority: newPriority } : t))
    );
    addLog(`Chuyển mức ưu tiên ${taskId} → ${newPriority}`);
    triggerToast(`Đã chuyển "${taskId}" sang cột "${newPriority}".`);
  };

  const handleDeleteTask = (task) => {
    if (!window.confirm(`Xóa đầu việc "${task.id}: ${task.title}"?`)) return;
    setBulletinTasks((prev) => prev.filter((t) => t.id !== task.id));
    setSelectedTaskId(null);
    addLog(`Xóa đầu việc ${task.id}`);
    triggerToast(`Đã xóa "${task.id}".`);
  };

  // Precompute deadline metadata once per task list change instead of repeating in filter/sort/render.
  const enrichedTasks = useMemo(
    () =>
      bulletinTasks.map((task) => ({
        ...task,
        _deadlineMeta: getDeadlineMeta(task.deadline, task.status),
      })),
    [bulletinTasks]
  );

  const unitOptions = useMemo(() => {
    const set = new Set(UNIT_OPTIONS);
    bulletinTasks.forEach((t) => t.leadUnit && set.add(t.leadUnit));
    return ['Tất cả', ...Array.from(set)];
  }, [bulletinTasks]);

  const officerOptions = useMemo(() => {
    const set = new Set(OFFICER_OPTIONS.map((o) => o.name));
    bulletinTasks.forEach((t) => t.assignee && set.add(t.assignee));
    return ['Tất cả', ...Array.from(set)];
  }, [bulletinTasks]);

  const stats = useMemo(
    () => ({
      total: enrichedTasks.length,
      overdue: enrichedTasks.filter((t) => t._deadlineMeta.isOverdue).length,
    }),
    [enrichedTasks]
  );

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shortName = currentUser?.fullName ? currentUser.fullName.split(' ').slice(-2).join(' ') : '';
    return enrichedTasks.filter((task) => {
      if (
        scopeMode === 'mine' &&
        shortName &&
        !task.assignee?.includes(shortName) &&
        !task.supervisor?.includes(shortName)
      ) {
        return false;
      }
      if (statusFilter === 'Quá hạn') {
        if (!task._deadlineMeta.isOverdue) return false;
      } else if (statusFilter !== 'Tất cả' && task.status !== statusFilter) {
        return false;
      }
      if (unitFilter !== 'Tất cả' && task.leadUnit !== unitFilter) return false;
      if (officerFilter !== 'Tất cả' && task.assignee !== officerFilter) return false;
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        task.content.toLowerCase().includes(q) ||
        task.document.code.toLowerCase().includes(q) ||
        task.document.abstract.toLowerCase().includes(q) ||
        task.leadUnit.toLowerCase().includes(q) ||
        task.assignee.toLowerCase().includes(q) ||
        (task.supervisor && task.supervisor.toLowerCase().includes(q))
      );
    });
  }, [enrichedTasks, scopeMode, currentUser, statusFilter, unitFilter, officerFilter, query]);

  const groupedByPriority = useMemo(() => {
    const map = { Khẩn: [], 'Quan trọng': [], 'Định kỳ': [] };
    filteredTasks.forEach((task) => {
      const key = map[task.priority] ? task.priority : 'Định kỳ';
      map[key].push(task);
    });

    Object.keys(map).forEach((key) => {
      map[key].sort((a, b) => {
        const metaA = a._deadlineMeta;
        const metaB = b._deadlineMeta;
        if (metaA.isOverdue !== metaB.isOverdue) return metaA.isOverdue ? -1 : 1;
        if (metaA.isOverdue && metaB.isOverdue) {
          return metaB.daysOverdue - metaA.daysOverdue;
        }
        if ((a.status === 'Hoàn thành') !== (b.status === 'Hoàn thành')) {
          return a.status === 'Hoàn thành' ? 1 : -1;
        }
        return 0;
      });
    });

    return map;
  }, [filteredTasks]);

  const hasActiveFilter =
    statusFilter !== 'Tất cả' ||
    unitFilter !== 'Tất cả' ||
    officerFilter !== 'Tất cả' ||
    query.trim() !== '';

  const resetFilters = () => {
    setStatusFilter('Tất cả');
    setUnitFilter('Tất cả');
    setOfficerFilter('Tất cả');
    setQuery('');
  };

  const handleStatusChange = (taskId, newStatus) => {
    const target = bulletinTasks.find((t) => t.id === taskId);
    setBulletinTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );
    addLog(`Cập nhật trạng thái đầu việc ${taskId} (${target?.document.code}) → ${newStatus}`);
    triggerToast(`Đã chuyển "${taskId}" → "${newStatus}".`);
  };

  const handleRemindOverdue = (task) => {
    addLog(
      `Gửi đôn đốc quá hạn ${task.id} tới ${task.assignee} (Báo cáo ${task.supervisor || 'Lãnh đạo Phòng 1'})`
    );
    triggerToast(`Đã gửi nhắc việc quá hạn "${task.id}" tới ${task.assignee}.`);
  };

  const handleExtendDeadline = (task) => {
    const base = new Date();
    base.setDate(base.getDate() + 3);
    const nextDeadline = formatViDate(base);
    setBulletinTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, deadline: nextDeadline } : t))
    );
    addLog(`Gia hạn deadline đầu việc ${task.id} đến ${nextDeadline}`);
    triggerToast(`Đã gia hạn "${task.id}" đến ${nextDeadline}.`);
  };

  const handleCreateTask = (newTask) => {
    setBulletinTasks((prev) => [newTask, ...prev]);
    addLog(
      `Đăng thông báo / Giao việc mới ${newTask.id} (${newTask.document.code}) — Phụ trách: ${newTask.supervisor} (${newTask.supervisorRole})`
    );
    triggerToast(`Đã đăng ${newTask.id} lên Bảng tin.`);
  };

  const handleDownloadAttachment = (doc, file) => {
    downloadDocOrSimulated(file.fileUrl, file.name, () =>
      [
        'THANH TRA SỐ — PHÂN HỆ PHÒNG 1 (TÀI LIỆU MÔ PHỎNG)',
        '====================================================================',
        `Tệp: ${file.name} (${file.type} - ${file.size})`,
        `Văn bản: ${doc.code} • Ngày: ${doc.issueDate} • ${doc.issuer}`,
        `Trích yếu: ${doc.abstract}`,
        '',
        doc.summary,
      ].join('\n')
    );
    addLog(`Tải tệp ${file.name} của văn bản ${doc.code}`);
    triggerToast(`Đã tải "${file.name}".`);
  };

  const nextTaskNum = bulletinTasks.reduce((max, t) => {
    const num = parseInt(String(t.id || '').replace(/\D+/g, ''), 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0) + 1;
  const nextTaskId = `BT-${String(nextTaskNum).padStart(3, '0')}`;

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Điều phối công việc
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Bảng tin Phòng 1
          </h1>
          <p className="text-[13px] text-ink-muted tabular-nums">
            {stats.total} đầu việc
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          hasLeadingIcon
          onClick={() => setShowCreateModal(true)}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Giao việc mới
        </Button>
      </div>

      {/* Khu vực tìm kiếm & lọc */}
      <div className="card-elevated rounded-2xl p-3 sm:p-3.5 space-y-2.5">
        <div className="bg-surface-subtle rounded-xl border border-line grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden">
          <div className="relative lg:col-span-6 flex items-center">
            <label htmlFor="bulletin-search" className="sr-only">
              Tìm công việc, số hiệu công văn hoặc lãnh đạo phụ trách
            </label>
            <Search className="w-4 h-4 text-brand-ink absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              id="bulletin-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm công việc, số hiệu công văn, lãnh đạo phụ trách..."
              className="w-full h-10 pl-10 pr-3.5 text-[13px] bg-transparent text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>

          <div className="relative lg:col-span-3 flex items-center">
            <select
              aria-label="Lọc theo Đơn vị chủ trì"
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="w-full h-10 pl-3.5 pr-8 text-[13px] font-medium bg-transparent text-ink-secondary appearance-none focus:outline-none cursor-pointer"
            >
              {unitOptions.map((u) => (
                <option key={u} value={u}>
                  {u === 'Tất cả' ? 'Đơn vị: Tất cả' : u}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-ink-muted absolute right-3 pointer-events-none" aria-hidden="true" />
          </div>

          <div className="relative lg:col-span-3 flex items-center">
            <select
              aria-label="Lọc theo Cán bộ phụ trách"
              value={officerFilter}
              onChange={(e) => setOfficerFilter(e.target.value)}
              className="w-full h-10 pl-3.5 pr-8 text-[13px] font-medium bg-transparent text-ink-secondary appearance-none focus:outline-none cursor-pointer"
            >
              {officerOptions.map((o) => (
                <option key={o} value={o}>
                  {o === 'Tất cả' ? 'Cán bộ: Tất cả' : o}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-ink-muted absolute right-3 pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {['Tất cả', 'Chưa xử lý', 'Đang thực hiện', 'Hoàn thành', 'Quá hạn'].map((opt) => {
              const active = statusFilter === opt;
              const isOverdueTab = opt === 'Quá hạn';
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt)}
                  className={`h-7 px-3 rounded-md text-xs font-medium transition cursor-pointer ${
                      active
                        ? isOverdueTab
                          ? 'bg-danger text-white font-semibold'
                          : 'bg-brand text-white font-semibold shadow-2xs'
                        : isOverdueTab && stats.overdue > 0
                        ? 'bg-danger-soft text-danger-strong hover:brightness-95 border border-danger-border'
                        : 'bg-surface-muted text-ink-secondary hover:bg-surface-subtle hover:text-ink border border-line'
                  }`}
                >
                  {opt}
                  {isOverdueTab && stats.overdue > 0 ? ` (${stats.overdue})` : ''}
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Đặt lại ({filteredTasks.length}/{bulletinTasks.length})
            </button>
          )}
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-brand-border text-brand-ink text-xs font-medium shadow-2xs"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {toastMsg}
        </div>
      )}

      {/* 3 Cột Kanban */}
      {filteredTasks.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            Không có đầu việc nào khớp bộ lọc.
          </p>
          <Button variant="outlined" size="sm" onClick={resetFilters}>
            Hiển thị tất cả
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {PRIORITY_COLUMNS.map((col) => {
            const colTasks = groupedByPriority[col.key] || [];
            return (
              <section key={col.key} aria-label={`Mức độ ${col.label}`} className="min-w-0">
                <div className={`pb-2.5 mb-3.5 flex items-baseline justify-between gap-2 ${col.ruleClass}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${col.dotClass}`} aria-hidden="true" />
                    <h2 className="font-sans text-sm font-bold text-ink tracking-tight">
                      {col.label}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums shrink-0">
                    {String(colTasks.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-line-strong py-8 px-4 text-center text-xs text-ink-muted">
                      Không có đầu việc {col.label.toLowerCase()}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const deadlineMeta = task._deadlineMeta;
                      const isDone = task.status === 'Hoàn thành';

                      return (
                        <article
                          key={task.id}
                          onClick={() => setSelectedTaskId(task.id)}
                          title="Nhấn vào thẻ để xem công văn đính kèm"
                          className={`group rounded-lg bg-surface border p-4 text-left transition-all duration-150 cursor-pointer ${
                            deadlineMeta.isOverdue
                              ? 'border-danger-border hover:border-danger-border shadow-[0_1px_2px_rgba(185,28,28,0.05)]'
                              : 'border-line hover:border-line-strong shadow-[0_1px_2px_rgba(22,25,29,0.03)] hover:shadow-[0_6px_16px_-6px_rgba(22,25,29,0.1)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-medium text-ink-muted">
                                {task.id}
                              </span>
                              <span className="text-line-strong" aria-hidden="true">•</span>
                              {deadlineMeta.isOverdue ? (
                                <span className="font-semibold text-danger-strong">
                                  Quá hạn {deadlineMeta.daysOverdue} ngày
                                </span>
                              ) : deadlineMeta.isDueSoon ? (
                                <span className="font-semibold text-warning-ink">
                                  {deadlineMeta.daysLeft === 0
                                    ? 'Hạn hôm nay'
                                    : `Còn ${deadlineMeta.daysLeft} ngày`}
                                </span>
                              ) : (
                                <span className="text-ink-muted tabular-nums">
                                  Hạn {task.deadline}
                                </span>
                              )}
                            </div>

                            <div
                              className="relative inline-flex items-center shrink-0"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              <select
                                aria-label={`Trạng thái công việc ${task.id}`}
                                value={task.status}
                                onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                className={`appearance-none pl-2.5 pr-6 py-0.5 rounded-md text-[11px] font-medium border-0 focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/25 cursor-pointer transition ${
                                  isDone
                                    ? 'bg-success-soft text-brand-ink'
                                    : task.status === 'Đang thực hiện'
                                    ? 'bg-warning-soft text-warning-ink'
                                    : 'bg-surface-muted text-ink-secondary hover:bg-line'
                                }`}
                              >
                                <option value="Chưa xử lý">Chưa xử lý</option>
                                <option value="Đang thực hiện">Đang thực hiện</option>
                                <option value="Hoàn thành">Hoàn thành</option>
                              </select>
                              <ChevronDown className="w-3 h-3 pointer-events-none absolute right-1.5 text-current opacity-65" aria-hidden="true" />
                            </div>
                          </div>

                          <div
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedTaskId(task.id);
                              }
                            }}
                            className="mt-2.5 space-y-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/35"
                          >
                            <h3 className="font-sans text-[14px] font-semibold text-ink leading-[1.45] group-hover:text-brand-ink transition-colors">
                              {task.title}
                            </h3>

                            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {task.document.code.replace(' (Mô phỏng)', '')}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 pt-3 border-t border-line-subtle space-y-1.5 text-xs">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-medium text-ink truncate">
                                {task.assignee}
                              </span>
                              {task.assigneePosition && (
                                <span className="text-[11px] text-ink-muted truncate text-right">
                                  {task.assigneePosition}
                                </span>
                              )}
                            </div>

                            {task.supervisor && (
                              <div className="text-[11.5px] text-ink-muted">
                                <span className="font-medium text-brand-ink">
                                  {task.supervisorRole}:
                                </span>{' '}
                                <span className="text-ink-secondary">{task.supervisor}</span>
                              </div>
                            )}
                          </div>

                          {deadlineMeta.isOverdue && (
                            <div
                              className="mt-3 pt-2.5 border-t border-danger-border flex items-center justify-between gap-2 text-[11.5px]"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleRemindOverdue(task)}
                                className="inline-flex items-center gap-1.5 font-semibold text-danger-strong hover:underline cursor-pointer"
                              >
                                <BellRing className="w-3 h-3" aria-hidden="true" />
                                Đôn đốc xử lý
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExtendDeadline(task)}
                                className="inline-flex items-center gap-1 text-ink-muted hover:text-ink font-medium cursor-pointer"
                              >
                                <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                                Gia hạn +3 ngày
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <TaskDocumentModal
        task={selectedDocTask}
        onClose={() => setSelectedTaskId(null)}
        onDownloadAttachment={handleDownloadAttachment}
        onAddComment={handleAddComment}
        onChangePriority={handleChangePriority}
        onDeleteTask={handleDeleteTask}
      />

      <CreateTaskModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        nextId={nextTaskId}
        onCreate={handleCreateTask}
        registerBlobUrl={registerBlobUrl}
      />
    </div>
  );
}
