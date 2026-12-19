import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Compass,
  FileText,
  CalendarRange,
  ClipboardCheck,
  BookOpen,
  Users,
  ArrowRight,
  CornerDownLeft,
} from 'lucide-react';
import { useApp } from '../../context/AuthContext';
import { OverlayPortal } from './OverlayPortal';

/**
 * Keyboard-first Command Palette (Ctrl+K / Cmd+K) searching across navigation,
 * tasks, plans, conclusions, library documents, and users.
 */
export default function CommandPalette({ open, onClose, navItems = [], onNavigate }) {
  const { bulletinTasks, plans, conclusions, petitions, libraryDocs, users } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allEntries = useMemo(() => {
    const list = [];
    navItems.forEach((n) => {
      list.push({
        id: `nav-${n.id}`,
        group: 'Điều hướng',
        title: n.label,
        subtitle: `Chuyển tới phân hệ ${n.group}`,
        targetTab: n.id,
        icon: Compass,
      });
    });
    bulletinTasks.forEach((t) => {
      list.push({
        id: `task-${t.id}`,
        group: 'Bảng tin Phòng 1',
        title: `${t.id} — ${t.title}`,
        subtitle: `${t.assignee} • ${t.document.code}`,
        targetTab: 'bulletin',
        targetId: t.id,
        icon: FileText,
      });
    });
    plans.forEach((p) => {
      list.push({
        id: `plan-${p.id}`,
        group: 'Kế hoạch',
        title: `${p.id} — ${p.targetUnit}`,
        subtitle: `${p.title} (${p.startDate} – ${p.endDate})`,
        targetTab: 'planning',
        targetId: p.id,
        icon: CalendarRange,
      });
    });
    conclusions.forEach((c) => {
      list.push({
        id: `cl-${c.id}`,
        group: 'Đôn đốc kết luận',
        title: `${c.id} — ${c.targetUnit}`,
        subtitle: `${c.status} • ${c.recommendation}`,
        targetTab: 'post-inspection',
        targetId: c.id,
        icon: ClipboardCheck,
      });
    });
    petitions.forEach((pt) => {
      list.push({
        id: `pt-${pt.id}`,
        group: 'Đơn thư KNTC',
        title: `${pt.id} — ${pt.targetUnit}`,
        subtitle: `${pt.type} • ${pt.summary}`,
        targetTab: 'petitions',
        targetId: pt.id,
        icon: FileText,
      });
    });
    libraryDocs.forEach((d) => {
      list.push({
        id: `lib-${d.id}`,
        group: 'Thư viện số',
        title: `${d.code} — ${d.title}`,
        subtitle: `${d.issuer} • ${d.fileType}`,
        targetTab: 'knowledge',
        targetId: d.id,
        icon: BookOpen,
      });
    });
    users.forEach((u) => {
      list.push({
        id: `usr-${u.id}`,
        group: 'Nhân sự',
        title: u.fullName,
        subtitle: `${u.title} (@${u.username})`,
        targetTab: navItems.some((n) => n.id === 'admin') ? 'admin' : 'dashboard',
        icon: Users,
      });
    });
    return list;
  }, [navItems, bulletinTasks, plans, conclusions, libraryDocs, users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 12);
    return allEntries
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [allEntries, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (entry) => {
    onClose();
    onNavigate?.(entry.targetTab, entry.targetId);
  };

  const handleKeyDown = (e) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) handleSelect(target);
    }
  };

  return (
    <OverlayPortal open={open} onClose={onClose} backdropClass="bg-obsidian-deep/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm nhanh toàn hệ thống"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-surface border border-line shadow-[0_24px_60px_-12px_rgba(8,18,16,0.35)] overflow-hidden animate-modal self-start mt-[10vh]"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
          <Search className="w-4 h-4 text-brand-ink shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm đầu việc, kế hoạch, kết luận, văn bản, cán bộ..."
            aria-label="Từ khóa tìm kiếm nhanh"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-surface-muted border border-line font-mono text-[10px] font-semibold text-ink-secondary">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto py-2" role="listbox" aria-label="Kết quả tìm kiếm">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-ink-muted">
              Không tìm thấy kết quả phù hợp cho &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((entry, idx) => {
              const Icon = entry.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(entry)}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                    active ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-surface-subtle'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-surface border-brand-border text-brand-ink'
                        : 'bg-surface-subtle border-line text-ink-secondary'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{entry.title}</span>
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-ink-muted shrink-0">
                        {entry.group}
                      </span>
                    </div>
                    <div className="text-[11px] text-ink-muted truncate mt-0.5">
                      {entry.subtitle}
                    </div>
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-surface-subtle border-t border-line-subtle flex items-center justify-between text-[11px] text-ink-muted">
          <span>Dùng phím ↑ ↓ để chọn nhanh</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" aria-hidden="true" />
            Enter để mở
          </span>
        </div>
      </div>
    </OverlayPortal>
  );
}
