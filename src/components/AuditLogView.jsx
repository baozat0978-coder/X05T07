import React, { useState, useMemo, useRef } from 'react';
import { Search, Download, ShieldCheck, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { triggerBlobDownload } from '../utils/format';
import { useExecutiveEntrance } from '../utils/motion';
import { Button, SegmentedButtons } from './ui/Button';
import { Badge } from './ui/Badge';

const ROLE_FILTERS = ['Tất cả', 'Cán bộ TT', 'Lãnh đạo', 'Admin'];

function getActorTone(userText = '') {
  if (userText.includes('(Admin)')) return 'success';
  if (userText.includes('(Lãnh đạo)')) return 'gold';
  if (userText.includes('(Cán bộ TT)')) return 'primary';
  return 'neutral';
}

/**
 * Admin-only System Audit Log & Access Monitoring view.
 */
export default function AuditLogView() {
  const { auditLogs, addLog } = useApp();
  const [roleFilter, setRoleFilter] = useState('Tất cả');
  const [query, setQuery] = useState('');
  const pageRef = useRef(null);
  useExecutiveEntrance(pageRef, []);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (roleFilter !== 'Tất cả' && !log.user.includes(`(${roleFilter})`)) {
        return false;
      }
      if (!q) return true;
      return (
        log.user.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.time.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, roleFilter, query]);

  const handleExportLogs = () => {
    const lines = [
      'NHẬT KÝ HỆ THỐNG & KIỂM SOÁT TRUY CẬP — THANH TRA SỐ (PHÒNG 1)',
      '====================================================================',
      ...filteredLogs.map((l) => `[${l.time}] ${l.user} — ${l.action}`),
    ];
    triggerBlobDownload(lines.join('\n'), 'NhatKyHeThong_ThanhTraSo.txt', 'text/plain;charset=utf-8');
    addLog('Xuất tệp Nhật ký hệ thống');
  };

  const hasFilter = roleFilter !== 'Tất cả' || query.trim() !== '';

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Kiểm soát hệ thống
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Nhật ký hệ thống
          </h1>
        </div>

        <Button variant="outlined" size="md" hasLeadingIcon onClick={handleExportLogs}>
          <Download className="w-4 h-4" aria-hidden="true" />
          Xuất nhật ký
        </Button>
      </div>

      {/* Bộ lọc */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedButtons
          ariaLabel="Lọc nhật ký theo vai trò"
          options={ROLE_FILTERS}
          value={roleFilter}
          onChange={setRoleFilter}
        />

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <label htmlFor="audit-search" className="sr-only">
              Tìm cán bộ hoặc hành động
            </label>
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="audit-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm cán bộ, hành động..."
              className="w-full h-9.5 pl-9 pr-3 text-xs bg-surface border border-line-strong rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter('Tất cả');
                setQuery('');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* Bảng timeline nhật ký */}
      <section className="card-elevated rounded-2xl overflow-hidden" aria-label="Danh sách nhật ký hệ thống">
        <div className="px-4 py-3.5 sm:px-5 border-b border-line-subtle flex flex-wrap items-center justify-between gap-3 bg-surface-subtle">
          <span className="text-xs font-semibold text-ink-secondary tabular-nums">
            {filteredLogs.length} bản ghi
          </span>
          <Badge tone="primary" icon={ShieldCheck}>
            Phân quyền Admin
          </Badge>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            Không có bản ghi nhật ký nào khớp bộ lọc.
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            <ol className="relative pl-5 space-y-3.5 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-line">
              {filteredLogs.map((log, idx) => (
                <li
                  key={`${log.time}-${idx}`}
                  className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs py-1.5"
                >
                  <span
                    className="absolute -left-[19px] top-2.5 w-2.5 h-2.5 rounded-full bg-surface border-2 border-brand-ink"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge tone={getActorTone(log.user)}>{log.user}</Badge>
                    <span className="text-ink">{log.action}</span>
                  </div>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums shrink-0">
                    {log.time}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
