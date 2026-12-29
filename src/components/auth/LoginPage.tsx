import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Wrench } from 'lucide-react';
import type { LoginCredentials } from '../../types/models';

interface LoginPageProps {
  onLogin: (credentials: LoginCredentials) => Promise<void>;
}

interface ValidationErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): ValidationErrors => {
    const nextErrors: ValidationErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'وارد کردن ایمیل الزامی است.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'لطفاً یک نشانی ایمیل معتبر وارد کنید.';
    }

    if (!password) {
      nextErrors.password = 'وارد کردن رمز عبور الزامی است.';
    } else if (password.length < 6) {
      nextErrors.password = 'رمز عبور باید حداقل ۶ کاراکتر باشد.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await onLogin({ email: email.trim(), password });
    } catch {
      setSubmitError('ورود با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@tamirino.ir');
    setPassword('123456');
    setErrors({});
    setSubmitError(null);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-700 text-white">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">تعمیرینو</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              سامانه مدیریت سفارش‌های تعمیرگاه موبایل
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              ایمیل
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="admin@tamirino.ir"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className={`block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-slate-300 focus:border-sky-700 focus:ring-sky-100'
              }`}
            />
            {errors.email && (
              <p id="login-email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              رمز عبور
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                placeholder="••••••"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                className={`block min-h-[44px] w-full rounded-lg border bg-white py-2.5 pr-3.5 pl-11 text-left text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                  errors.password
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 focus:border-sky-700 focus:ring-sky-100'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                className="absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:text-sky-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p
                id="login-password-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {errors.password}
              </p>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>در حال ورود...</span>
              </>
            ) : (
              <span>ورود به پنل تعمیرگاه</span>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="text-xs leading-6 text-slate-500">
            ورود در این مرحله شبیه‌سازی شده است. می‌توانید با هر ایمیل معتبر و رمز عبور حداقل ۶
            کاراکتر وارد شوید.
          </p>
          <button
            type="button"
            onClick={handleFillDemo}
            className="mt-2.5 text-xs font-semibold text-sky-700 transition-colors hover:text-sky-800 hover:underline focus-visible:outline-none focus-visible:underline"
          >
            تکمیل خودکار اطلاعات ورود نمونه
          </button>
        </div>
      </div>
    </main>
  );
}
