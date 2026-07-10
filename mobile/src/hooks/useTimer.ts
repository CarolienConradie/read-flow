import { useState, useEffect, useRef, useCallback } from 'react';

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

export function useTimer(): UseTimerReturn {
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);

  const clearTick = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const startTick = useCallback(() => {
    clearTick();
    intervalRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
  }, []);

  useEffect(() => {
    return () => clearTick();
  }, []);

  const start = useCallback(() => {
    elapsedRef.current = 0;
    setElapsed(0);
    setIsRunning(true);
    setIsPaused(false);
    startTick();
  }, [startTick]);

  const pause = useCallback(() => {
    if (!isRunning || isPaused) return;
    clearTick();
    setIsPaused(true);
  }, [isRunning, isPaused]);

  const resume = useCallback(() => {
    if (!isRunning || !isPaused) return;
    setIsPaused(false);
    startTick();
  }, [isRunning, isPaused, startTick]);

  const toggle = useCallback(() => {
    if (isPaused) resume();
    else pause();
  }, [isPaused, pause, resume]);

  const stop = useCallback((): number => {
    clearTick();
    setIsRunning(false);
    setIsPaused(false);
    return elapsedRef.current;
  }, []);

  const reset = useCallback(() => {
    clearTick();
    elapsedRef.current = 0;
    setElapsed(0);
    setIsRunning(false);
    setIsPaused(false);
  }, []);

  return { elapsed, isRunning, isPaused, start, pause, resume, stop, reset, toggle };
}
