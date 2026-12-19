import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

let scrollLockCount = 0;
let prevRootOverflow = '';
let prevRootPaddingRight = '';

/**
 * Reference-counted viewport scroll lock applied to `document.documentElement`
 * (avoiding `document.body.style.overflow = 'hidden'`, which turns `body` into a
 * scroll container when `html` uses `overflow-x: clip` and breaks sticky/layout).
 */
export function lockViewportScroll() {
  if (scrollLockCount === 0) {
    const root = document.documentElement;
    prevRootOverflow = root.style.overflow;
    prevRootPaddingRight = root.style.paddingRight;
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      root.style.paddingRight = `${scrollbarWidth}px`;
    }
  }
  scrollLockCount += 1;

  return () => {
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      const root = document.documentElement;
      root.style.overflow = prevRootOverflow;
      root.style.paddingRight = prevRootPaddingRight;
    }
  };
}

/**
 * Renders modals and slide-over drawers at document.body level so fixed positioning,
 * viewport centering, backdrop blur, and z-index are never trapped by parent transforms.
 */
export function OverlayPortal({
  open,
  onClose,
  align = 'center',
  backdropClass = 'bg-obsidian-deep/65',
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const releaseScroll = lockViewportScroll();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      releaseScroll();
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const layoutClass =
    align === 'right'
      ? 'flex justify-end'
      : 'flex items-center justify-center p-2.5 sm:p-4';

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] ${layoutClass} ${backdropClass} backdrop-blur-[3px] animate-backdrop`}
      onClick={onClose}
    >
      {children}
    </div>,
    document.body
  );
}
