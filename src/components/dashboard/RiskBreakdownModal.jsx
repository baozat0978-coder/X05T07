import React from 'react';
import { X, Calculator, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Button, IconButton } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { OverlayPortal } from '../ui/OverlayPortal';

/**
 * Audit-grade dialog explaining the exact rule-engine breakdown behind a unit's risk score.
 */
export default function RiskBreakdownModal({ unit, highThreshold, onClose }) {
  if (!unit) return null;

  const tone =
    unit.level === 'Cao' ? 'danger' : unit.level === 'Trung bình' ? 'warning' : 'success';

  return (
    <OverlayPortal open={Boolean(unit)} onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="risk-breakdown-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-surface border border-line shadow-2xl overflow-hidden animate-modal"
      >
        <div className="command-surface px-5 py-4 text-white flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-gold-light font-semibold">
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              Giải trình công thức rủi ro
            </div>
            <h3 id="risk-breakdown-title" className="text-base font-bold text-white leading-snug">
              {unit.unit}
            </h3>
            <p className="text-xs text-slate-300">{unit.domain}</p>
          </div>
          <IconButton
            onClick={onClose}
            aria-label="Đóng giải trình điểm rủi ro"
            className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-surface-subtle border border-line p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Điểm rủi ro hiện tại
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-3xl font-bold text-ink tabular-nums">
                  {unit.riskScore}
                  <span className="text-base font-normal text-ink-muted">/100</span>
                </span>
                <Badge tone={tone}>{unit.level}</Badge>
              </div>
            </div>
            <div className="text-right text-[11px] text-ink-muted leading-relaxed">
              Ngưỡng Cao: <strong className="font-mono text-ink">≥ {highThreshold}</strong>
              <br />
              Nền giám sát: <strong className="font-mono text-ink">+{unit.baseline}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-ink">Các yếu tố cấu thành điểm</div>
            {unit.breakdown.length === 0 ? (
              <div className="rounded-xl border border-brand-border bg-brand-soft p-3.5 flex items-center gap-2.5 text-xs text-brand-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Không phát sinh yếu tố rủi ro nào ngoài điểm nền theo dõi.</span>
              </div>
            ) : (
              <div className="border border-line rounded-xl divide-y divide-line-subtle overflow-hidden">
                <div className="px-3.5 py-2.5 bg-surface-subtle flex items-center justify-between text-xs text-ink-secondary">
                  <span>Điểm nền giám sát định kỳ</span>
                  <span className="font-mono font-semibold text-ink">+{unit.baseline}</span>
                </div>
                {unit.breakdown.map((f) => (
                  <div key={f.key} className="px-3.5 py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-warning shrink-0" aria-hidden="true" />
                        {f.label}
                      </div>
                      <div className="text-[11px] text-ink-muted mt-0.5">
                        {f.detail} (+{f.perItem}/mục, trần {f.max})
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-danger-strong shrink-0">
                      +{f.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] text-ink-muted leading-relaxed">
            Điểm được tính tự động từ dữ liệu thật trong <strong>Đôn đốc kết luận</strong>, <strong>Kế hoạch</strong>, <strong>Đơn thư KNTC</strong> và <strong>Báo cáo tuần</strong>. Thay đổi trạng thái ở bất kỳ phân hệ nào sẽ cập nhật ngay trên Risk Radar.
          </p>
        </div>

        <div className="px-5 py-3.5 bg-surface-subtle border-t border-line flex justify-end">
          <Button variant="primary" size="md" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </OverlayPortal>
  );
}
