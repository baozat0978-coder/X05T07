import React from 'react';

const TONE_CLASSES = {
  neutral: 'bg-canvas text-ink-secondary border-line',
  primary: 'bg-brand-soft text-brand-ink border-brand-border',
  success: 'bg-success-soft text-success-ink border-success-border',
  warning: 'bg-warning-soft text-warning-ink border-warning-border',
  danger: 'bg-danger-soft text-danger-strong border-danger-border',
  gold: 'bg-gold-soft text-gold-dark border-gold-border',
  command: 'bg-white/[0.08] text-gold-light border-gold-light/30',
};

const DOT_CLASSES = {
  neutral: 'bg-ink-muted',
  primary: 'bg-brand',
  success: 'bg-success-dot',
  warning: 'bg-warning-dot',
  danger: 'bg-danger',
  gold: 'bg-gold',
  command: 'bg-gold-light',
};

/**
 * Semantic status badge aligned strictly with Thanh tra so design tokens.
 * Always pairs color with legible text (and optional icon/dot).
 */
export function Badge({
  tone = 'neutral',
  dot = false,
  icon: Icon,
  className = '',
  children,
}) {
  const toneClass = TONE_CLASSES[tone] ?? TONE_CLASSES.neutral;
  const dotClass = DOT_CLASSES[tone] ?? DOT_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${toneClass} ${className}`}
    >
      {Icon ? (
        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : dot ? (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
