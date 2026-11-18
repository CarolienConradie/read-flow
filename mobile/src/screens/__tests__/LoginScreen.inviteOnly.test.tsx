import React from 'react';
import { render } from '@testing-library/react-native';

/**
 * Production (EXPO_PUBLIC_DEMO unset) is for the owner and invited readers
 * only. Sign-up is also turned off in the Firebase console; these check the
 * app no longer offers it.
 */

// Native Google sign-in needs client IDs this test has no reason to provide.
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-auth-session/providers/google', () => ({
  useAuthRequest: () => [null, null, jest.fn()],
}));

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../../store', () => ({
  useAuthStore: () => ({
    login: jest.fn(),
    loginWithGoogleCredential: jest.fn(),
    loginAsDemo: jest.fn(),
    isSubmitting: false,
    error: null,
    clearError: jest.fn(),
  }),
}));

// Capture the route names the auth stack registers, without a real navigator.
const mockRouteNames: string[] = [];
jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => children,
    Screen: ({ name }: { name: string }) => {
      mockRouteNames.push(name);
      return null;
    },
  }),
}));
jest.mock('../ForgotPasswordScreen', () => () => null);

import LoginScreen from '../LoginScreen';
import AuthNavigator from '../../navigation/AuthNavigator';
import { INVITE_ONLY_MESSAGE } from '../../config/appMode';

describe('production sign-in is invite-only', () => {
  it('says the app is invite-only where it used to offer sign-up', async () => {
    const { getByTestId, queryByText } = await render(<LoginScreen />);
    expect(getByTestId('invite-only-message')).toHaveTextContent(INVITE_ONLY_MESSAGE);
    expect(queryByText(/create one/i)).toBeNull();
    expect(queryByText(/don't have an account/i)).toBeNull();
  });

  it('still offers sign-in', async () => {
    const { getByText } = await render(<LoginScreen />);
    expect(getByText('Sign In')).toBeTruthy();
  });

  it('registers no sign-up route', async () => {
    mockRouteNames.length = 0;
    await render(<AuthNavigator />);
    expect(mockRouteNames).toEqual(['Login', 'ForgotPassword']);
  });
});
