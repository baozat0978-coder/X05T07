import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export const EXECUTIVE_EASE = 'power3.out';
export const CALM_EASE = 'power2.out';

/**
 * Coordinates restrained, editorial entrance animations scoped to `scopeRef`.
 * Honors `prefers-reduced-motion: reduce` via `gsap.matchMedia()` and animates
 * strictly GPU-composited transform (`y`, `scaleX`) and `opacity`.
 */
export function useExecutiveEntrance(scopeRef, deps = []) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const targets = scopeRef.current?.querySelectorAll('[data-gsap="reveal"]');
        if (targets && targets.length > 0) {
          gsap.from(targets, {
            y: 10,
            opacity: 0,
            duration: 0.36,
            ease: EXECUTIVE_EASE,
            stagger: 0.038,
            clearProps: 'transform,opacity',
          });
        }

        const bars = scopeRef.current?.querySelectorAll('[data-gsap="meter"]');
        if (bars && bars.length > 0) {
          gsap.from(bars, {
            scaleX: 0,
            transformOrigin: 'left center',
            duration: 0.55,
            ease: CALM_EASE,
            stagger: 0.04,
            clearProps: 'transform',
          });
        }
      });

      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: deps, revertOnUpdate: true }
  );
}

export { gsap, useGSAP };
