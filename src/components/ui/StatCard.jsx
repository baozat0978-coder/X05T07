import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const SURFACE_CLASSES = {
  indigo: 'kpi-surface-indigo',
  emerald: 'kpi-surface-emerald',
  steel: 'kpi-surface-steel',
  warning: 'kpi-surface-warning',
  danger: 'kpi-surface-danger',
  neutral: 'card-elevated',
};

const ICON_BADGE_TONES = {
  indigo: 'bg-surface kpi-ink-indigo border border-line shadow-2xs',
  emerald: 'bg-surface text-brand-ink border border-brand-border shadow-2xs',
  steel: 'bg-surface text-ink-secondary border border-line shadow-2xs',
  warning: 'bg-surface text-warning-ink border border-warning-border shadow-2xs',
  danger: 'bg-surface text-danger-strong border border-danger-border shadow-2xs',
  neutral: 'bg-surface-muted text-ink-secondary border border-line',
};

const BAR_CLASSES = {
  indigo: 'kpi-bar-indigo',
  emerald: 'bg-brand',
  steel: 'bg-ink-secondary',
  warning: 'bg-warning-dot',
  danger: 'bg-danger',
  neutral: 'bg-brand',
};

const DELTA_ACCENT = {
  indigo: 'kpi-ink-indigo font-medium',
  emerald: 'text-ink-secondary',
  steel: 'text-ink-secondary',
  warning: 'text-warning-ink font-medium',
  danger: 'text-danger-strong font-medium',
  neutral: 'text-ink-muted',
};

/**
 * Standalone executive KPI card with 4 distinct surface palettes
 * (indigo, emerald, amber-warning, crimson-danger) calibrated for Light & Dark modes.
 */
export function StatCard({
  theme = 'neutral',
  label,
  value,
  delta,
  icon: Icon,
  progressPct = null,
  statusPill = null,
  onClick,
  ariaLabel,
  showStatusDot = false,
}) {
  const surfaceClass = SURFACE_CLASSES[theme] ?? SURFACE_CLASSES.neutral;
  const iconTone = ICON_BADGE_TONES[theme] ?? ICON_BADGE_TONES.neutral;
  const barClass = BAR_CLASSES[theme] ?? BAR_CLASSES.neutral;
  const deltaClass = DELTA_ACCENT[theme] ?? DELTA_ACCENT.neutral;
  const clampedPct =
    typeof progressPct === 'number' ? Math.max(0, Math.min(100, progressPct)) : null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || `${label}: ${value}. ${delta}`}
      className={`group relative rounded-2xl p-5 flex flex-col justify-between min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 card-elevated-hover ${surfaceClass}`}
    >
      {/* Top Row: Clean circular icon glyph + Label + Hover Arrow */}
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconTone}`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.85} aria-hidden="true" />
            </span>
          )}
          <span className="text-[12.5px] font-semibold leading-snug truncate text-ink-secondary">
            {label}
          </span>
        </div>

        <ArrowUpRight
          className="w-4 h-4 shrink-0 mt-1 text-ink-muted/65 group-hover:text-ink transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </div>

      {/* Hero Number + Optional Inline Pill */}
      <div className="mt-4 flex items-baseline justify-between gap-2 w-full">
        <span className="font-sans text-[30px] sm:text-[34px] font-bold tracking-[-0.03em] tabular-nums leading-none text-ink">
          {value}
        </span>

        {(statusPill || showStatusDot) && (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0 border bg-surface ${
              theme === 'danger'
                ? 'text-danger-strong border-danger-border'
                : theme === 'warning'
                ? 'text-warning-ink border-warning-border'
                : theme === 'emerald'
                ? 'text-brand-ink border-brand-border'
                : theme === 'indigo'
                ? 'kpi-ink-indigo border-line'
                : 'text-ink-secondary border-line'
            }`}
          >
            {showStatusDot && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  theme === 'danger' ? 'bg-danger animate-pulse' : 'bg-brand'
                }`}
                aria-hidden="true"
              />
            )}
            {statusPill || 'Cần xử lý'}
          </span>
        )}
      </div>

      {/* Optional Micro Progress Bar + Footer Delta */}
      <div className="mt-3.5 space-y-2 w-full">
        {clampedPct !== null && (
          <div
            className="w-full h-1.5 rounded-full overflow-hidden bg-surface"
            aria-hidden="true"
          >
            <div
              data-gsap="meter"
              style={{ width: `${clampedPct}%` }}
              className={`h-full rounded-full transition-all duration-500 ${barClass}`}
            />
          </div>
        )}
        <div className={`text-xs truncate w-full ${deltaClass}`}>{delta}</div>
      </div>
    </button>
  );
}
