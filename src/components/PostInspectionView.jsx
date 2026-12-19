import React, { useState, useRef, useEffect } from 'react';
import { BellRing, CheckCircle2, FileText, Lock, AlertTriangle, Clock, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { useExecutiveEntrance } from '../utils/motion';
import { Button, SegmentedButtons } from './ui/Button';
import { Badge } from './ui/Badge';
import ConclusionDetailDrawer from './postInspection/ConclusionDetailDrawer';

export default function PostInspectionView({ focusItemId = null, onClearFocus }) {
  const {
    conclusions: items,
    setConclusions: setItems,
    permissions,
    addLog,
    currentUser,
    registerBlobUrl,
  } = useApp();
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [selectedId, setSelectedId] = useState(null);
  const [notifiedId, setNotifiedId] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');
  const notifyTimerRef = useRef(null);
  const pageRef = useRef(null);

  useExecutiveEntrance(pageRef, []);

  useEffect(() => {
    if (focusItemId && items.some((i) => i.id === focusItemId)) {
      setSelectedId(focusItemId);
      onClearFocus?.();
    }
  }, [focusItemId, items, onClearFocus]);

  const selectedConclusion = items.find((i) => i.id === selectedId) || null;

  const handleUpdateConclusion = (id, patch) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    setLiveMessage(`Đã cập nhật hồ sơ kết luận ${id}.`);
  };

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current);
    };
  }, []);

  const overdueCount = items.filter((i) => i.status === 'Quá hạn').length;
  const dueSoonCount = items.filter((i) => i.status === 'Sắp đến hạn').length;
  const doneCount = items.filter((i) => i.status === 'Đã hoàn thành').length;

  const filtered =
    statusFilter === 'Tất cả'
      ? items
      : items.filter((item) => item.status === statusFilter);

  const handleMarkDone = (id) => {
    if (!permissions.canCompleteConclusion) return;
    const target = items.find((i) => i.id === id);
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: 'Đã hoàn thành', progress: 100, daysLeft: 0 }
          : item
      )
    );
    addLog(`Xác nhận hoàn thành kết luận ${id} (${target?.targetUnit})`);
    setLiveMessage(`Đã xác nhận hoàn thành kết luận ${id}.`);
  };

  const handleSendReminder = (id) => {
    if (!permissions.canSendReminder) return;
    const target = items.find((i) => i.id === id);
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current);
    setNotifiedId(id);
    addLog(`Gửi văn bản đôn đốc ${id} tới ${target?.targetUnit}`);
    setLiveMessage(`Đã gửi văn bản đôn đốc tới ${target?.targetUnit}.`);
    notifyTimerRef.current = setTimeout(() => {
      setNotifiedId(null);
      notifyTimerRef.current = null;
    }, 2500);
  };

  const getStatusMeta = (status) => {
    if (status === 'Quá hạn') {
      return { tone: 'danger', bar: 'bg-[#A61B1B]', icon: AlertTriangle };
    }
    if (status === 'Sắp đến hạn') {
      return { tone: 'warning', bar: 'bg-[#D97706]', icon: Clock };
    }
    return { tone: 'success', bar: 'bg-[#0E6E35]', icon: CheckCircle2 };
  };

  return (
    <div ref={pageRef} className="space-y-6">
      <div aria-live="polite" role="status" className="sr-only">
        {liveMessage}
      </div>

      <div data-gsap="reveal" className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Hậu thanh tra
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Đôn đốc Kết luận Thanh tra
          </h1>
        </div>

        <SegmentedButtons
          ariaLabel="Lọc kết luận theo trạng thái"
          options={['Tất cả', 'Quá hạn', 'Sắp đến hạn', 'Đã hoàn thành']}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {/* 3 thẻ chỉ số lọc nhanh mỗi thẻ một màu */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'Quá hạn' ? 'Tất cả' : 'Quá hạn')}
          className={`kpi-surface-danger card-elevated-hover rounded-2xl p-5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
            statusFilter === 'Quá hạn' ? 'ring-2 ring-danger/70' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary">
              <span className="w-2 h-2 rounded-full bg-danger animate-pulse" aria-hidden="true" />
              Quá hạn
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-surface text-danger-strong border border-danger-border">
              Đôn đốc ngay
            </span>
          </div>
          <div className="text-[32px] font-bold text-ink mt-3 tabular-nums leading-none tracking-[-0.03em]">
            {String(overdueCount).padStart(2, '0')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'Sắp đến hạn' ? 'Tất cả' : 'Sắp đến hạn')}
          className={`kpi-surface-warning card-elevated-hover rounded-2xl p-5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
            statusFilter === 'Sắp đến hạn' ? 'ring-2 ring-warning/70' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary">
              <span className="w-2 h-2 rounded-full bg-warning-dot" aria-hidden="true" />
              Sắp đến hạn
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-surface text-warning-ink border border-warning-border">
              Theo dõi sát
            </span>
          </div>
          <div className="text-[32px] font-bold text-ink mt-3 tabular-nums leading-none tracking-[-0.03em]">
            {String(dueSoonCount).padStart(2, '0')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'Đã hoàn thành' ? 'Tất cả' : 'Đã hoàn thành')}
          className={`kpi-surface-emerald card-elevated-hover rounded-2xl p-5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
            statusFilter === 'Đã hoàn thành' ? 'ring-2 ring-brand/70' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary">
              <span className="w-2 h-2 rounded-full bg-brand" aria-hidden="true" />
              Hoàn thành
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-surface text-brand-ink border border-brand-border">
              Đã khép hồ sơ
            </span>
          </div>
          <div className="text-[32px] font-bold text-ink mt-3 tabular-nums leading-none tracking-[-0.03em]">
            {String(doneCount).padStart(2, '0')}
          </div>
        </button>
      </div>

      {/* Danh sách kiến nghị */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="card-elevated rounded-2xl p-12 text-center text-sm text-ink-muted">
            Không có kết luận thanh tra nào thuộc trạng thái đã chọn.
          </div>
        ) : (
          filtered.map((item) => {
            const st = getStatusMeta(item.status);
            return (
              <article
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className="group card-elevated card-elevated-hover rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 cursor-pointer"
              >
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={st.tone} icon={st.icon}>
                      {item.status}
                      {item.daysLeft < 0 && ` • trễ ${Math.abs(item.daysLeft)} ngày`}
                      {item.daysLeft > 0 && ` • còn ${item.daysLeft} ngày`}
                    </Badge>
                    <span className="font-mono text-xs text-ink-muted">
                      {item.docNo.replace(' (Mô phỏng)', '')}
                    </span>
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      • Hạn {item.deadline}
                    </span>
                  </div>

                  <h2 className="font-sans text-[15px] font-bold text-ink leading-snug">
                    {item.recommendation}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <strong className="text-ink">{item.targetUnit}</strong>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                      {item.evidence}
                    </span>
                  </div>

                  <div className="pt-1 max-w-sm flex items-center gap-3">
                    <div
                      className="flex-1 bg-surface-muted h-2 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={item.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Tiến độ khắc phục ${item.id}`}
                    >
                      <div
                        data-gsap="meter"
                        className={`h-full rounded-full transition-all duration-300 ${st.bar}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-ink tabular-nums">
                      {item.progress}%
                    </span>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="outlined"
                    size="sm"
                    onClick={() => setSelectedId(item.id)}
                  >
                    Chi tiết
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  {item.status !== 'Đã hoàn thành' && (
                    <>
                      {permissions.canSendReminder && (
                        <Button
                          variant="warning-outlined"
                          size="sm"
                          hasLeadingIcon
                          onClick={() => handleSendReminder(item.id)}
                        >
                          <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                          {notifiedId === item.id ? 'Đã gửi!' : 'Gửi đôn đốc'}
                        </Button>
                      )}
                      {permissions.canCompleteConclusion ? (
                        <Button
                          variant="success"
                          size="sm"
                          hasLeadingIcon
                          onClick={() => handleMarkDone(item.id)}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Hoàn thành
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-line text-[11px] font-medium text-ink-muted">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          Lãnh đạo chốt
                        </span>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      <ConclusionDetailDrawer
        conclusion={selectedConclusion}
        onClose={() => setSelectedId(null)}
        onUpdate={handleUpdateConclusion}
        permissions={permissions}
        currentUser={currentUser}
        addLog={addLog}
        registerBlobUrl={registerBlobUrl}
      />
    </div>
  );
}
