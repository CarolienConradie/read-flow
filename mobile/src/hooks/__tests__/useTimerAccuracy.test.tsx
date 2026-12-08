import { renderHook, act } from '@testing-library/react-hooks';
import { useTimer } from '../useTimer';

// React Native's test mock for AppState does not deliver emitted events, so
// capture the listener the hook registers and drive it directly.
let mockAppStateListener: ((s: string) => void) | null = null;
const mockRemove = jest.fn();
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, cb: (s: string) => void) => {
      mockAppStateListener = cb;
      return { remove: mockRemove };
    },
  },
}));

const sendAppState = (state: string) => {
  if (!mockAppStateListener) throw new Error('useTimer registered no AppState listener');
  mockAppStateListener(state);
};

// RF-06: elapsed time was a count of setInterval firings, not a measurement.
// Browsers throttle timers hard in background tabs — commonly to once a minute —
// so a backgrounded reader's elapsed seconds were undercounted and
// wpm = words / (elapsed/60) came out correspondingly INFLATED. That is exactly
// the failure the validity classifier exists to catch, arriving by a route it
// cannot see, and it corrupts the one number the whole app is about.

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** Advance the wall clock WITHOUT letting the interval fire proportionally. */
function throttledBackground(ms: number) {
  jest.setSystemTime(Date.now() + ms);
}

describe('useTimer measures wall-clock time', () => {
  it('counts real seconds when the interval is throttled', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());

    // A minute passes with the tab backgrounded; the 1s interval is starved.
    act(() => {
      throttledBackground(60_000);
      jest.advanceTimersByTime(1000);
    });

    // Tick-counting would report ~1-2 seconds here.
    expect(result.current.elapsed).toBeGreaterThanOrEqual(60);
  });

  it('stop() reports wall-clock seconds, not firings', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => {
      throttledBackground(30_000);
      jest.advanceTimersByTime(1000);
    });

    let returned = 0;
    act(() => { returned = result.current.stop(); });
    expect(returned).toBeGreaterThanOrEqual(30);
  });

  it('does not count time spent paused, even across a throttled stretch', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(5000); });
    act(() => result.current.pause());

    act(() => {
      throttledBackground(60_000);
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.elapsed).toBe(5);
  });

  it('resumes from where it paused rather than restarting', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(4000); });
    act(() => result.current.pause());
    act(() => { throttledBackground(60_000); });
    act(() => result.current.resume());
    act(() => { jest.advanceTimersByTime(3000); });

    expect(result.current.elapsed).toBe(7);
  });
});

describe('useTimer pauses itself when the app goes to the background', () => {
  it('pauses on backgrounding so away-time is never counted as reading', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(3000); });

    act(() => { sendAppState('background'); });

    expect(result.current.isPaused).toBe(true);

    act(() => {
      throttledBackground(120_000);
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.elapsed).toBe(3);
  });

  it('stays paused on return, so the reader resumes deliberately', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { sendAppState('background'); });
    act(() => { sendAppState('active'); });
    expect(result.current.isPaused).toBe(true);
  });

  it('ignores backgrounding when the timer was never started', () => {
    const { result } = renderHook(() => useTimer());
    act(() => { sendAppState('background'); });
    expect(result.current.isPaused).toBe(false);
    expect(result.current.isRunning).toBe(false);
  });

  it('removes its listener on unmount', () => {
    mockRemove.mockClear();
    const { unmount } = renderHook(() => useTimer());
    unmount();
    expect(mockRemove).toHaveBeenCalled();
  });
});
