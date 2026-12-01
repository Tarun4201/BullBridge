import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../../stores/authStore';

describe('useAuthStore', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      hasAcknowledgedDisclaimer: false,
      hasCompletedOnboarding: false,
      registeredUsers: [],
    });
  });

  it('signs up a new user and prevents duplicate registration', async () => {
    const first = await useAuthStore
      .getState()
      .signUp('Aarav Sharma', 'aarav@example.com', 'Secret123');

    expect(first).toBe(true);
    expect(useAuthStore.getState().registeredUsers).toHaveLength(1);
    expect(useAuthStore.getState().registeredUsers[0].email).toBe('aarav@example.com');
    expect(global.alert).toHaveBeenCalledWith('Account created successfully! Please sign in.');

    const duplicate = await useAuthStore
      .getState()
      .signUp('Aarav Sharma', 'aarav@example.com', 'Secret123');

    expect(duplicate).toBe(false);
    expect(useAuthStore.getState().registeredUsers).toHaveLength(1);
    expect(global.alert).toHaveBeenCalledWith('Email already registered! Please sign in.');
  });

  it('logs in registered user and rejects invalid credentials', async () => {
    await useAuthStore.getState().signUp('Priya Patel', 'priya@example.com', 'Pass1234');

    const badLogin = await useAuthStore.getState().login('priya@example.com', 'WrongPass');
    expect(badLogin).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();

    const goodLogin = await useAuthStore.getState().login('priya@example.com', 'Pass1234');
    expect(goodLogin).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe('priya@example.com');
    expect(useAuthStore.getState().user?.experienceLevel).toBe('Beginner');
  });

  it('handles googleLogin for new and returning users', async () => {
    const created = await useAuthStore
      .getState()
      .googleLogin('Rohan Mehta', 'rohan@gmail.com', 'https://example.com/p1.png');

    expect(created).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.id).toMatch(/^google-/);

    const updated = await useAuthStore
      .getState()
      .googleLogin('Rohan M.', 'rohan@gmail.com', 'https://example.com/p2.png');

    expect(updated).toBe(true);
    expect(useAuthStore.getState().registeredUsers).toHaveLength(1);
    expect(useAuthStore.getState().user?.name).toBe('Rohan M.');
    expect(useAuthStore.getState().user?.avatar).toBe('https://example.com/p2.png');
  });

  it('updates profile, acknowledges disclaimer, completes onboarding, and logs out cleanly', async () => {
    await useAuthStore.getState().signUp('Kiran Rao', 'kiran@example.com', 'Pass1234');
    await useAuthStore.getState().login('kiran@example.com', 'Pass1234');

    useAuthStore.getState().acknowledgeDisclaimer();
    useAuthStore.getState().completeOnboarding();
    useAuthStore.getState().updateProfile({
      experienceLevel: 'Advanced',
      sectors: ['Banking', 'IT & Tech'],
    });

    const state = useAuthStore.getState();
    expect(state.hasAcknowledgedDisclaimer).toBe(true);
    expect(state.hasCompletedOnboarding).toBe(true);
    expect(state.user?.hasAcknowledgedDisclaimer).toBe(true);
    expect(state.user?.experienceLevel).toBe('Advanced');
    expect(state.user?.sectors).toEqual(['Banking', 'IT & Tech']);

    state.logout();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().hasCompletedOnboarding).toBe(true);
  });

  it('ignores updateProfile safely when no user is logged in', () => {
    useAuthStore.getState().updateProfile({ name: 'Ghost' });
    expect(useAuthStore.getState().user).toBeNull();
  });
});
