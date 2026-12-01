import '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View, Text, Pressable } = require('react-native');

  const createAnimatedComponent = (Component: React.ComponentType<any>) => {
    const Wrapped = React.forwardRef((props: any, ref: any) =>
      React.createElement(Component, { ...props, ref })
    );
    Wrapped.displayName = `Animated(${Component.displayName || Component.name || 'Component'})`;
    return Wrapped;
  };

  const chainable = {
    delay: () => chainable,
    springify: () => chainable,
    duration: () => chainable,
  };

  return {
    __esModule: true,
    default: {
      View: createAnimatedComponent(View),
      Text: createAnimatedComponent(Text),
      createAnimatedComponent,
    },
    View: createAnimatedComponent(View),
    Text: createAnimatedComponent(Text),
    Pressable: createAnimatedComponent(Pressable),
    createAnimatedComponent,
    useSharedValue: (init: number) => ({ value: init }),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withRepeat: (val: unknown) => val,
    withTiming: (val: unknown) => val,
    withSpring: (val: unknown) => val,
    cancelAnimation: jest.fn(),
    runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
    Easing: { linear: jest.fn() },
    FadeInDown: chainable,
    Layout: chainable,
  };
});

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const Ionicons = ({ name, ...props }: { name: string }) =>
    React.createElement(Text, { ...props, testID: `icon-${name}` }, name);
  Ionicons.displayName = 'Ionicons';
  return { Ionicons };
});

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  const LinearGradient = ({ children, ...props }: any) =>
    React.createElement(View, props, children);
  LinearGradient.displayName = 'LinearGradient';
  return { LinearGradient };
});

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  const WebView = (props: any) =>
    React.createElement(View, { testID: 'mock-webview', ...props });
  WebView.displayName = 'WebView';
  return { WebView };
});

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openBrowserAsync: jest.fn().mockResolvedValue({ type: 'opened' }),
}));

jest.mock('expo-auth-session/providers/google', () => ({
  useAuthRequest: jest.fn(() => [null, null, jest.fn()]),
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn().mockResolvedValue(true),
  hideAsync: jest.fn().mockResolvedValue(true),
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
  Redirect: ({ href }: { href: string }) => {
    const React = require('react');
    const { Text } = require('react-native');
    return React.createElement(Text, { testID: 'redirect' }, href);
  },
  Stack: Object.assign(
    ({ children }: any) => children,
    { Screen: () => null }
  ),
  useLocalSearchParams: jest.fn(() => ({})),
  useIsFocused: jest.fn(() => true),
  useFocusEffect: jest.fn(),
}));

if (typeof global.alert === 'undefined') {
  (global as any).alert = jest.fn();
}
