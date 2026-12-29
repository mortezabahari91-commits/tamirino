import type { AuthChangeEvent, AuthError, Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabaseClient';
import type {
  AuthSession,
  LoginCredentials,
  ProfileRecord,
  Workshop,
} from '../types/models';

export interface AuthIdentity {
  id: string;
  email: string;
}

export type WorkshopSessionResolution =
  | { status: 'ready'; session: AuthSession }
  | { status: 'unassigned' }
  | { status: 'error'; errorMessage: string };

export interface AuthRepository {
  signIn(credentials: LoginCredentials): Promise<AuthIdentity>;
  signOut(): Promise<void>;
  getCurrentAuthIdentity(): Promise<AuthIdentity | null>;
  onAuthStateChange(
    callback: (event: AuthChangeEvent, identity: AuthIdentity | null) => void
  ): () => void;
  resolveWorkshopSession(identity: AuthIdentity): Promise<WorkshopSessionResolution>;
}

function extractIdentity(session: Session | null): AuthIdentity | null {
  if (!session?.user?.id) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? '',
  };
}

function mapAuthErrorToPersian(error: AuthError): string {
  const message = (error.message ?? '').toLowerCase();
  const code = (error.code ?? '').toLowerCase();

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials') ||
    message.includes('invalid_credentials')
  ) {
    return 'ایمیل یا رمز عبور نادرست است.';
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'حساب کاربری شما هنوز تایید نشده است. لطفاً با مدیر سامانه تماس بگیرید.';
  }

  if (
    error.status === 429 ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً چند لحظه دیگر دوباره تلاش کنید.';
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('load failed')
  ) {
    return 'برقراری ارتباط با سرور احراز هویت ممکن نشد. اتصال اینترنت خود را بررسی کنید.';
  }

  return 'ورود به حساب کاربری با خطا مواجه شد. لطفاً دوباره تلاش کنید.';
}

class SupabaseAuthService implements AuthRepository {
  async signIn(credentials: LoginCredentials): Promise<AuthIdentity> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    });

    if (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }

    const identity = extractIdentity(data.session);
    if (!identity) {
      throw new Error('نشست کاربری ایجاد نشد. لطفاً دوباره تلاش کنید.');
    }

    return identity;
  }

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      throw new Error('خروج از حساب کاربری با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    }
  }

  async getCurrentAuthIdentity(): Promise<AuthIdentity | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      return null;
    }

    return extractIdentity(data.session);
  }

  onAuthStateChange(
    callback: (event: AuthChangeEvent, identity: AuthIdentity | null) => void
  ): () => void {
    const supabase = getSupabaseClient();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Keep Supabase auth callback strictly synchronous; async profile loading
      // runs separately in React effects.
      callback(event, extractIdentity(session));
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }

  async resolveWorkshopSession(
    identity: AuthIdentity
  ): Promise<WorkshopSessionResolution> {
    const supabase = getSupabaseClient();

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, workshop_id, created_at')
      .eq('id', identity.id)
      .maybeSingle<ProfileRecord>();

    if (profileError) {
      return {
        status: 'error',
        errorMessage: 'دریافت اطلاعات پروفایل کاربری با خطا مواجه شد. لطفاً دوباره تلاش کنید.',
      };
    }

    if (!profile) {
      return { status: 'unassigned' };
    }

    const { data: workshop, error: workshopError } = await supabase
      .from('workshops')
      .select('id, name, city, address, phone, created_at')
      .eq('id', profile.workshop_id)
      .maybeSingle<Workshop>();

    if (workshopError) {
      return {
        status: 'error',
        errorMessage: 'دریافت اطلاعات تعمیرگاه با خطا مواجه شد. لطفاً دوباره تلاش کنید.',
      };
    }

    if (!workshop) {
      return { status: 'unassigned' };
    }

    return {
      status: 'ready',
      session: {
        user: {
          id: profile.id,
          workshop_id: profile.workshop_id,
          full_name: profile.full_name,
          email: identity.email,
          created_at: profile.created_at,
        },
        workshop,
      },
    };
  }
}

export const authService: AuthRepository = new SupabaseAuthService();
