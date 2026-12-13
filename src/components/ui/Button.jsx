import React from 'react';

const VARIANT_CLASSES = {
  primary: 'g-btn-elevated bg-[#0F2942] text-white focus-visible:ring-[#0F2942]/40',
  danger: 'g-btn-elevated bg-red-600 text-white focus-visible:ring-red-600/40',
  success: 'g-btn-elevated bg-emerald-600 text-white focus-visible:ring-emerald-600/40',
  dark: 'g-btn-elevated bg-slate-900 text-white focus-visible:ring-slate-900/40',
  outlined:
    'bg-white border border-[#dadce0] text-[#0F2942] hover:border-[#c6c9ce] focus-visible:ring-[#0F2942]/35',
  'warning-outlined':
    'bg-amber-50 border border-amber-300 text-amber-900 hover:border-amber-400 focus-visible:ring-amber-500/40',
  'banner-outlined':
    'bg-white/10 border border-white/30 text-white hover:border-white/50 focus-visible:ring-white/40',
};

const SIZE_CLASSES = {
  sm: 'h-9 text-sm gap-1.5',
  md: 'h-10 text-sm gap-2',
  lg: 'h-11 text-[0.9375rem] gap-2',
};

const PADDING_CLASSES = {
  sm: { default: 'px-3', leadingIcon: 'pl-2.5 pr-3' },
  md: { default: 'px-4', leadingIcon: 'pl-3 pr-4' },
  lg: { default: 'px-5', leadingIcon: 'pl-4 pr-5' },
};

/**
 * Reusable Google Workspace / Material 2 styled button preserving the agency color palette.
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
  // Material 2 uses slightly tighter left padding when a leading icon is present.
  const padClass = hasLeadingIcon ? padSet.leadingIcon : padSet.default;

  return (
    <button
      type={type}
      className={`g-btn inline-flex items-center justify-center whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none ${variantClass} ${sizeClass} ${padClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Circular Material 2 icon-only button with a 40px touch target.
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
      className={`inline-flex items-center justify-center w-10 h-10 rounded-full cursor-pointer transition-colors hover:bg-slate-900/[0.06] active:bg-slate-900/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942]/40 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Google Workspace / Material 2 segmented toggle button group for filters.
 */
export function SegmentedButtons({ options, value, onChange, className = '' }) {
  return (
    <div
      role="group"
      className={`inline-flex flex-wrap rounded-[4px] border border-[#dadce0] bg-white overflow-hidden divide-x divide-[#dadce0] shadow-[0_1px_1px_rgba(60,64,67,0.06)] ${className}`}
    >
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={`relative h-9 px-3.5 text-sm font-medium tracking-[0.005em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2942]/40 ${
              active
                ? 'bg-[#0F2942] text-white'
                : 'bg-white text-slate-700 hover:bg-slate-900/[0.04] active:bg-slate-900/[0.08]'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
