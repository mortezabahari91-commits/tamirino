import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfigValidation {
  isValid: boolean;
  missingVars: string[];
  errorMessage: string | null;
}

const PLACEHOLDER_URL = 'https://your-project-ref.supabase.co';
const PLACEHOLDER_KEY = 'your-supabase-publishable-key';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateSupabaseEnv(): {
  url: string | null;
  publishableKey: string | null;
  validation: SupabaseConfigValidation;
} {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  const missingVars: string[] = [];

  if (!rawUrl || rawUrl === PLACEHOLDER_URL) {
    missingVars.push('VITE_SUPABASE_URL');
  }

  if (!rawKey || rawKey === PLACEHOLDER_KEY) {
    missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  if (missingVars.length > 0) {
    return {
      url: null,
      publishableKey: null,
      validation: {
        isValid: false,
        missingVars,
        errorMessage:
          'تنظیمات اتصال به پایگاه‌داده ناقص است. مقادیر متغیرهای محیطی الزامی سامانه به‌درستی تنظیم نشده‌اند.',
      },
    };
  }

  if (!isValidHttpUrl(rawUrl)) {
    return {
      url: null,
      publishableKey: null,
      validation: {
        isValid: false,
        missingVars: ['VITE_SUPABASE_URL'],
        errorMessage:
          'نشانی پایگاه‌داده (VITE_SUPABASE_URL) معتبر نیست. لطفاً نشانی کامل و معتبر پروژه Supabase را بررسی کنید.',
      },
    };
  }

  return {
    url: rawUrl,
    publishableKey: rawKey,
    validation: {
      isValid: true,
      missingVars: [],
      errorMessage: null,
    },
  };
}

const envCheck = validateSupabaseEnv();

export const supabaseConfigValidation: SupabaseConfigValidation = envCheck.validation;

export const supabase: SupabaseClient | null =
  envCheck.validation.isValid && envCheck.url && envCheck.publishableKey
    ? createClient(envCheck.url, envCheck.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigValidation.errorMessage ??
        'اتصال به سامانه پایگاه‌داده پیکربندی نشده است.'
    );
  }
  return supabase;
}
