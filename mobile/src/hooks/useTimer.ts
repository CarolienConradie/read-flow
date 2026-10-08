import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';

interface TimerState {
  elapsed: number;
  isRunning: boolean;
  isPaused: boolean;
}

interface UseTimerReturn extends TimerState {
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => number;
  reset: () => void;
  toggle: () => void;
}

const TICK_MS = 250;

/**
 * Reading timer, measured against the wall clock.
 *
 * This previously counted setInterval firings (`elapsed += 1` per tick).
 * Browsers throttle timers hard in background tabs — commonly to once a minute —
 * so a backgrounded reader's elapsed seconds were undercounted and
 * `wpm = words / (elapsed / 60)` came out INFLATED. That is the failure the
 * validity classifier exists to catch, arriving by a route it cannot see.
 *
 * Elapsed time is now derived from Date.now() deltas, so the interval only
 * decides how often the display refreshes, never what the number is. It also
 * ticks faster than once a second, because at 1000ms the displayed value could
 * sit a whole second behind the value a finished session is scored on.
 */
export function useTimer(): UseTimerReturn {
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Wall-clock ms at the start of the current running stretch, null when not running. */
  const segmentStartRef = useRef<number | null>(null);
  /** Milliseconds banked from previous running stretches. */
  const accumulatedMsRef = useRef(0);

  const elapsedMs = useCallback(() => {
    const open = segmentStartRef.current === null ? 0 : Date.now() - segmentStartRef.current;
    return accumulatedMsRef.current + open;
  }, []);

  const clearTick = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const startTick = useCallback(() => {
    clearTick();
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor(elapsedMs() / 1000));
    }, TICK_MS);
  }, [elapsedMs]);

  useEffect(() => {
    return () => clearTick();
  }, []);

  const start = useCallback(() => {
    accumulatedMsRef.current = 0;
    segmentStartRef.current = Date.now();
    setElapsed(0);
    setIsRunning(true);
    setIsPaused(false);
    startTick();
  }, [startTick]);

  /** Close the open stretch, banking its time. Safe to call more than once. */
  const bankSegment = useCallback(() => {
    if (segmentStartRef.current !== null) {
      accumulatedMsRef.current += Date.now() - segmentStartRef.current;
      segmentStartRef.current = null;
    }
  }, []);

  const pause = useCallback(() => {
    if (!isRunning || isPaused) return;
    clearTick();
    bankSegment();
    setElapsed(Math.floor(accumulatedMsRef.current / 1000));
    setIsPaused(true);
  }, [isRunning, isPaused, bankSegment]);

  const resume = useCallback(() => {
    if (!isRunning || !isPaused) return;
    segmentStartRef.current = Date.now();
    setIsPaused(false);
    startTick();
  }, [isRunning, isPaused, startTick]);

  const toggle = useCallback(() => {
    if (isPaused) resume();
    else pause();
  }, [isPaused, pause, resume]);

  const stop = useCallback((): number => {
    clearTick();
    bankSegment();
    const seconds = Math.floor(accumulatedMsRef.current / 1000);
    setElapsed(seconds);
    setIsRunning(false);
    setIsPaused(false);
    return seconds;
  }, [bankSegment]);

  const reset = useCallback(() => {
    clearTick();
    accumulatedMsRef.current = 0;
    segmentStartRef.current = null;
    setElapsed(0);
    setIsRunning(false);
    setIsPaused(false);
  }, []);

  // Leaving the app stops the clock. Without this, time spent in another tab or
  // another app counted as reading time — which deflates wpm on native, and on
  // web combined with throttling produced a number that was simply wrong.
  //
  // Returning does NOT auto-resume: the reader comes back to a paused session
  // and the "Tap to Resume" overlay, rather than to a clock that has been
  // running while they were not reading.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') pause();
    });
    return () => sub?.remove();
  }, [pause]);

  return { elapsed, isRunning, isPaused, start, pause, resume, stop, reset, toggle };
}
