import { act, renderHook } from '@testing-library/react';

import useStoryTimer from './useStoryTimer';

describe('useStoryTimer', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const setup = (props) => {
    const onEnd = jest.fn();
    const hook = renderHook((p) => useStoryTimer({ onEnd, ...p }), {
      initialProps: {
        duration: 1000, running: true, resetKey: 'a', ...props,
      },
    });
    return { onEnd, ...hook };
  };
  const tick = (ms) => act(() => { jest.advanceTimersByTime(ms); });

  it('ends after the duration of running time, keeping the time left across pauses', () => {
    const { onEnd, rerender, result } = setup();
    expect(result.current).toBe(true);
    tick(600);
    rerender({ duration: 1000, running: false, resetKey: 'a' });
    expect(result.current).toBe(true); // a paused countdown
    tick(5000);
    expect(onEnd).not.toHaveBeenCalled();
    rerender({ duration: 1000, running: true, resetKey: 'a' });
    tick(399);
    expect(onEnd).not.toHaveBeenCalled();
    tick(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('starts over on a new key', () => {
    const { onEnd, rerender } = setup();
    tick(900);
    rerender({ duration: 1000, running: true, resetKey: 'b' });
    tick(900);
    expect(onEnd).not.toHaveBeenCalled();
    tick(100);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('never ends with no duration, or when not running', () => {
    const { onEnd, result } = setup({ duration: 0 });
    tick(60000);
    expect(onEnd).not.toHaveBeenCalled();
    expect(result.current).toBe(false);
    const stopped = setup({ running: false });
    tick(60000);
    expect(stopped.onEnd).not.toHaveBeenCalled();
    expect(stopped.result.current).toBe(false);
  });
});
