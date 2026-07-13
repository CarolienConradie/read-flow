import { renderHook, act } from '@testing-library/react-hooks';
import { useTimer } from '../useTimer';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useTimer', () => {
  it('initializes with elapsed=0, not running, not paused', () => {
    const { result } = renderHook(() => useTimer());
    expect(result.current.elapsed).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.isPaused).toBe(false);
  });

  it('start sets isRunning and resets elapsed', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    expect(result.current.isRunning).toBe(true);
    expect(result.current.isPaused).toBe(false);
    expect(result.current.elapsed).toBe(0);
  });

  it('increments elapsed every second', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(3000); });
    expect(result.current.elapsed).toBe(3);
  });

  it('pause stops the timer', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(2000); });
    act(() => result.current.pause());
    const elapsedAtPause = result.current.elapsed;
    act(() => { jest.advanceTimersByTime(5000); });
    expect(result.current.elapsed).toBe(elapsedAtPause);
    expect(result.current.isPaused).toBe(true);
  });

  it('resume continues incrementing', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(2000); });
    act(() => result.current.pause());
    act(() => result.current.resume());
    act(() => { jest.advanceTimersByTime(3000); });
    expect(result.current.elapsed).toBe(5);
  });

  it('stop returns elapsed and stops the timer', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(4000); });
    let returned: number;
    act(() => { returned = result.current.stop(); });
    expect(returned!).toBe(4);
    expect(result.current.isRunning).toBe(false);
  });

  it('reset sets everything to initial state', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => { jest.advanceTimersByTime(3000); });
    act(() => result.current.reset());
    expect(result.current.elapsed).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.isPaused).toBe(false);
  });

  it('toggle pauses when running', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => result.current.toggle());
    expect(result.current.isPaused).toBe(true);
  });

  it('toggle resumes when paused', () => {
    const { result } = renderHook(() => useTimer());
    act(() => result.current.start());
    act(() => result.current.pause());
    act(() => result.current.toggle());
    expect(result.current.isPaused).toBe(false);
  });
});
