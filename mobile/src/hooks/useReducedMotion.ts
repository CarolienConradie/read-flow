import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { logger } from '../utils/logger';

/**
 * Whether the user has asked for reduced motion (iOS "Reduce Motion", Android
 * "Remove animations", the `prefers-reduced-motion` media query on web).
 *
 * Nothing in the app consulted this, so every fade, slide and spring ran
 * regardless — a vestibular-disorder trigger, and WCAG 2.1 SC 2.3.3 asks that
 * non-essential motion can be turned off. Callers should use
 * `durationFor`/`SKIP` to collapse an animation to an instant state change
 * rather than removing the end state.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => { if (active) setReduced(enabled); })
      .catch((err) => logger.debug('[a11y] reduce-motion query failed', err));

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduced(enabled);
    });

    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  return reduced;
}

/**
 * An animation duration that collapses to 0 when motion is reduced, so the
 * final state is still reached — just immediately.
 */
export function durationFor(reduced: boolean, ms: number): number {
  return reduced ? 0 : ms;
}
