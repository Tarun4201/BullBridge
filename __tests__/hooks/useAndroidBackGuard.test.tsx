import { renderHook, act } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { useAndroidBackGuard } from '../../hooks/useAndroidBackGuard';

// Spy on the real BackHandler instead of mocking the whole 'react-native'
// module: spreading jest.requireActual('react-native') breaks the suite
// with a TurboModuleRegistry DevMenu error.
const addEventListenerMock = jest.spyOn(
  BackHandler,
  'addEventListener',
) as jest.Mock;  

describe('useAndroidBackGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('subscribes to hardwareBackPress while enabled', async () => {
    const onBack = jest.fn(() => true);
    const { unmount } = await renderHook(() => useAndroidBackGuard(true, onBack));

    expect(addEventListenerMock).toHaveBeenCalledTimes(1);
    expect(addEventListenerMock).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));

    unmount();
  });

  it('consumes the back press when onBack returns true', async () => {
    const onBack = jest.fn(() => true);
    await renderHook(() => useAndroidBackGuard(true, onBack));

    const handler = addEventListenerMock.mock.calls[0][1] as () => boolean;
    expect(handler()).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('lets the default behaviour happen when onBack returns false', async () => {
    const onBack = jest.fn(() => false);
    await renderHook(() => useAndroidBackGuard(true, onBack));

    const handler = addEventListenerMock.mock.calls[0][1] as () => boolean;
    expect(handler()).toBe(false);
  });

  it('does not subscribe while disabled', async () => {
    const onBack = jest.fn(() => true);
    await renderHook(() => useAndroidBackGuard(false, onBack));

    expect(addEventListenerMock).not.toHaveBeenCalled();
  });

  it('removes the subscription on unmount', async () => {
    const removeMock = jest.fn();
    addEventListenerMock.mockReturnValueOnce({ remove: removeMock });
    const onBack = jest.fn(() => true);
    const { unmount } = await renderHook(() => useAndroidBackGuard(true, onBack));

    expect(removeMock).not.toHaveBeenCalled();
      await act(async () => {
            unmount();
      });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('calls the latest onBack after rerender without re-subscribing', async () => {
    const first = jest.fn(() => false);
    const second = jest.fn(() => true);
    const { rerender } = await renderHook(({ onBack }: { onBack: () => boolean }) => useAndroidBackGuard(true, onBack), {
      initialProps: { onBack: first },
    });

    await act(async () => {
      rerender({ onBack: second });
    });

    expect(addEventListenerMock).toHaveBeenCalledTimes(1);
    const handler = addEventListenerMock.mock.calls[0][1] as () => boolean;
    expect(handler()).toBe(true);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
