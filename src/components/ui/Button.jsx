import React from 'react';

const VARIANT_CLASSES = {
  primary:
    'bg-brand text-white border border-transparent shadow-[0_1px_2px_rgba(6,40,20,0.14)] hover:bg-brand-hover focus-visible:ring-brand/40',
  gold:
    'bg-gold-light text-obsidian-deep border border-transparent shadow-[0_1px_2px_rgba(6,40,20,0.12)] hover:brightness-95 focus-visible:ring-gold-light/60 font-semibold',
  danger:
    'bg-danger-soft text-danger-strong border border-danger-border hover:bg-danger-strong hover:text-white hover:border-danger-strong focus-visible:ring-danger-strong/35',
  success:
    'bg-brand text-white border border-transparent shadow-[0_1px_2px_rgba(6,40,20,0.14)] hover:bg-brand-hover focus-visible:ring-brand/35',
  dark:
    'bg-obsidian text-white border border-white/10 shadow-[0_1px_2px_rgba(6,40,20,0.14)] hover:bg-obsidian-soft focus-visible:ring-obsidian/40',
  outlined:
    'bg-surface border border-line text-ink hover:bg-surface-subtle hover:border-line-strong focus-visible:ring-brand/30',
  'warning-outlined':
    'bg-warning-soft border border-warning-border text-warning-ink hover:brightness-95 focus-visible:ring-warning/35',
  'banner-outlined':
    'bg-white/[0.08] border border-white/20 text-white hover:bg-white/[0.16] hover:border-gold-light/55 focus-visible:ring-gold-light/50',
  ghost:
    'bg-transparent border border-transparent text-ink-secondary hover:bg-ink/[0.05] hover:text-ink focus-visible:ring-ink-muted/35',
};

const SIZE_CLASSES = {
  sm: 'h-8.5 text-xs gap-1.5 rounded-[7px]',
  md: 'h-9.5 text-[13px] gap-1.5 rounded-[8px]',
  lg: 'h-11 text-sm gap-2 rounded-[8px]',
};

const PADDING_CLASSES = {
  sm: { default: 'px-3', leadingIcon: 'pl-2.5 pr-3' },
  md: { default: 'px-4', leadingIcon: 'pl-3 pr-4' },
  lg: { default: 'pl-4.5 pr-5', leadingIcon: 'pl-4 pr-5' },
};

/**
 * Tactile, accessible button powered strictly by Thanh tra so design tokens.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  hasLeadingIcon = false,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;
  const padSet = PADDING_CLASSES[size] ?? PADDING_CLASSES.md;
  const padClass = hasLeadingIcon ? padSet.leadingIcon : padSet.default;

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium tracking-[-0.005em] whitespace-nowrap select-none cursor-pointer transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-45 disabled:pointer-events-none ${variantClass} ${sizeClass} ${padClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Clean square-rounded icon button (≥36px hit area) for headers and modal dismiss controls.
 */
export function IconButton({
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer transition-colors hover:bg-ink/[0.06] active:bg-ink/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Accessible segmented filter tabs with elevated active pill and clear contrast.
 */
export function SegmentedButtons({ options, value, onChange, ariaLabel = 'Bộ lọc', className = '' }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-0.5 max-w-full rounded-xl bg-surface-muted p-1 border border-line ${className}`}
    >
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={`h-7.5 px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
              active
                ? 'bg-surface text-brand-ink shadow-[0_1px_2px_rgba(18,23,22,0.14)] font-semibold ring-1 ring-brand-border'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
