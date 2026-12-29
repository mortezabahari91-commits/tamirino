import { MOCK_DEMO_USER, MOCK_WORKSHOP } from '../data/mockWorkshop';
import type { AuthSession, LoginCredentials } from '../types/models';

const SESSION_STORAGE_KEY = 'tamirino_phase1_session';

export interface AuthRepository {
  signIn(credentials: LoginCredentials): Promise<AuthSession>;
  signOut(): Promise<void>;
  getStoredSession(): AuthSession | null;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

class MockAuthService implements AuthRepository {
  async signIn(credentials: LoginCredentials): Promise<AuthSession> {
    await delay(350);

    const normalizedEmail = credentials.email.trim().toLowerCase();

    const session: AuthSession = {
      user: {
        ...MOCK_DEMO_USER,
        email: normalizedEmail || MOCK_DEMO_USER.email,
      },
      workshop: MOCK_WORKSHOP,
      authenticated_at: new Date().toISOString(),
    };

    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage failures in restricted browser environments.
    }

    return session;
  }

  async signOut(): Promise<void> {
    await delay(150);
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }

  getStoredSession(): AuthSession | null {
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed?.user?.id || !parsed?.workshop?.id) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}

export const authService: AuthRepository = new MockAuthService();
