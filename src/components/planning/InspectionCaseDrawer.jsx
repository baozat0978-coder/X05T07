import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  UserPlus,
  Trash2,
  ClipboardList,
  ArrowRight,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { formatDateTime } from '../../utils/date';
import { Button, IconButton } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { OverlayPortal } from '../ui/OverlayPortal';

export const LIFECYCLE_STAGES = [
  'Quyết định TT',
  'Kế hoạch tiến hành',
  'Thành lập đoàn',
  'Kiểm tra thực tế',
  'Biên bản làm việc',
  'Ban hành kết luận',
  'Hậu kiểm',
];

const DEFAULT_MEMBERS = [
  { id: 'M-1', name: 'Thượng tá Hoàng Văn Hải', role: 'Trưởng đoàn' },
  { id: 'M-2', name: 'Thiếu tá Nguyễn Văn An', role: 'Thư ký đoàn' },
];

/**
 * 7-stage lifecycle drawer for an inspection plan/case with team roster,
 * field activity logs, and one-click handoff to Post-Inspection Conclusions.
 */
export default function InspectionCaseDrawer({
  plan,
  onClose,
  onUpdatePlan,
  onHandoff,
  currentUser,
}) {
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Thành viên');
  const [logText, setLogText] = useState('');

  useEffect(() => {
    setMemberName('');
    setMemberRole('Thành viên');
    setLogText('');
  }, [plan?.id]);

  if (!plan) return null;

  const stageIndex = Math.min(6, Math.max(0, Number(plan.stageIndex ?? 1)));
  const members = Array.isArray(plan.teamMembers) && plan.teamMembers.length > 0 ? plan.teamMembers : DEFAULT_MEMBERS;
  const fieldLogs = Array.isArray(plan.fieldLogs) ? plan.fieldLogs : [];

  const handleSetStage = (idx) => {
    const entry = {
      id: `FL-${Date.now()}`,
      time: formatDateTime(),
      actor: currentUser?.fullName || 'Cán bộ Phòng 1',
      action: `Chuyển giai đoạn hồ sơ sang: ${LIFECYCLE_STAGES[idx]}`,
    };
    onUpdatePlan(plan.id, {
      stageIndex: idx,
      fieldLogs: [entry, ...fieldLogs],
    });
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const nextMembers = [
      ...members,
      { id: `M-${Date.now()}`, name: memberName.trim(), role: memberRole },
    ];
    onUpdatePlan(plan.id, { teamMembers: nextMembers });
    setMemberName('');
  };

  const handleRemoveMember = (id) => {
    onUpdatePlan(plan.id, { teamMembers: members.filter((m) => m.id !== id) });
  };

  const handleAddLog = (e) => {
    e.preventDefault();
    if (!logText.trim()) return;
    const entry = {
      id: `FL-${Date.now()}`,
      time: formatDateTime(),
      actor: currentUser?.fullName || 'Cán bộ Phòng 1',
      action: logText.trim(),
    };
    onUpdatePlan(plan.id, { fieldLogs: [entry, ...fieldLogs] });
    setLogText('');
  };

  return (
    <OverlayPortal open={Boolean(plan)} onClose={onClose} align="right">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-surface h-[100dvh] shadow-2xl border-l border-line flex flex-col animate-drawer overflow-hidden"
      >
        <div className="command-surface text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-gold-light font-semibold">{plan.id}</span>
              <Badge tone="command">{plan.status}</Badge>
            </div>
            <h3 id="case-drawer-title" className="text-base font-bold text-white leading-snug">
              {plan.targetUnit}
            </h3>
            <p className="text-xs text-slate-300 font-mono">
              {plan.startDate} – {plan.endDate} • {plan.leadUnit}
            </p>
          </div>
          <IconButton
            onClick={onClose}
            aria-label="Đóng hồ sơ đoàn thanh tra"
            className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          <div className="rounded-xl bg-surface-subtle border border-line p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Nội dung cuộc thanh tra
            </div>
            <p className="text-sm font-semibold text-ink leading-relaxed">{plan.title}</p>
          </div>

          {/* 7-Stage Stepper */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-ink">Tiến trình vòng đời đoàn (7 mốc)</span>
              <span className="font-mono text-[11px] font-semibold text-brand-ink">
                Bước {stageIndex + 1}/7
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {LIFECYCLE_STAGES.map((label, idx) => {
                const done = idx < stageIndex;
                const current = idx === stageIndex;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-current={current ? 'step' : undefined}
                    onClick={() => handleSetStage(idx)}
                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      current
                        ? 'bg-brand-soft border-brand text-brand-ink font-semibold'
                        : done
                        ? 'bg-surface border-line text-ink-secondary hover:border-brand/40'
                        : 'bg-surface-subtle border-line-subtle text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          done
                            ? 'bg-brand text-white'
                            : current
                            ? 'bg-brand text-white ring-2 ring-brand/25'
                            : 'bg-surface-muted text-ink-muted'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" aria-hidden="true" /> : idx + 1}
                      </span>
                      <span>{label}</span>
                    </span>
                    {current && <span className="text-[10.5px] uppercase tracking-wider">Đang thực hiện</span>}
                  </button>
                );
              })}
            </div>

            {/* One-click Handoff to Post-Inspection */}
            {plan.handedOffToPostInspection ? (
              <div className="rounded-xl bg-brand-soft border border-brand-border p-3 flex items-center gap-2 text-brand-ink font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Đã chuyển sang Đôn đốc kết luận ({plan.handedOffToPostInspection})</span>
              </div>
            ) : stageIndex >= 5 ? (
              <Button
                variant="gold"
                size="md"
                onClick={() => onHandoff(plan)}
                className="w-full"
              >
                Chuyển giao sang Đôn đốc Kết luận
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          {/* Thành viên đoàn */}
          <div className="pt-4 border-t border-line-subtle space-y-3">
            <div className="font-bold text-ink">Thành viên đoàn thanh tra ({members.length})</div>
            <ul className="space-y-1.5">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="rounded-lg bg-surface-subtle border border-line px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink">{m.name}</span>
                    <span className="text-ink-muted"> • {m.role}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Xóa ${m.name}`}
                    onClick={() => handleRemoveMember(m.id)}
                    className="text-ink-muted hover:text-danger-strong cursor-pointer p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-2">
              <input
                type="text"
                aria-label="Họ tên thành viên mới"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Thêm họ tên & cấp bậc..."
                className="h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink"
              />
              <select
                aria-label="Vai trò trong đoàn"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                className="h-9 px-2 bg-surface border border-line-strong rounded-lg text-ink"
              >
                <option value="Trưởng đoàn">Trưởng đoàn</option>
                <option value="Phó đoàn">Phó đoàn</option>
                <option value="Thành viên">Thành viên</option>
                <option value="Thư ký đoàn">Thư ký đoàn</option>
              </select>
              <Button type="submit" size="sm" variant="outlined" hasLeadingIcon>
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Thêm
              </Button>
            </form>
          </div>

          {/* Nhật ký hoạt động đoàn */}
          <div className="pt-4 border-t border-line-subtle space-y-3">
            <div className="font-bold text-ink flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
              Nhật ký hoạt động đoàn ({fieldLogs.length})
            </div>
            <form onSubmit={handleAddLog} className="flex gap-2">
              <input
                type="text"
                aria-label="Nội dung nhật ký đoàn"
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                placeholder="Ghi biên bản làm việc, kiểm tra thực địa..."
                className="flex-1 h-9 px-3 bg-surface border border-line-strong rounded-lg text-ink"
              />
              <Button type="submit" size="sm" variant="primary" hasLeadingIcon disabled={!logText.trim()}>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Ghi
              </Button>
            </form>
            {fieldLogs.length > 0 && (
              <ol className="relative pl-4 space-y-2.5 before:content-[''] before:absolute before:left-[4px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-line">
                {fieldLogs.map((l) => (
                  <li key={l.id} className="relative">
                    <span className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-surface border-2 border-brand" aria-hidden="true" />
                    <div className="text-ink font-medium">{l.action}</div>
                    <div className="text-[11px] font-mono text-ink-muted">{l.actor} • {l.time}</div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-surface-subtle border-t border-line flex justify-end">
          <Button variant="primary" size="md" onClick={onClose}>
            Đóng hồ sơ
          </Button>
        </div>
      </div>
    </OverlayPortal>
  );
}
