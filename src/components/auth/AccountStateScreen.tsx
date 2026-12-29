import { AlertCircle, Loader2, LogOut, RotateCcw, ShieldAlert, Wrench } from 'lucide-react';

interface AccountStateScreenProps {
  mode: 'loading' | 'unassigned' | 'error';
  userEmail?: string;
  message?: string;
  isSigningOut?: boolean;
  onRetry?: () => void;
  onLogout?: () => void;
}

export function AccountStateScreen({
  mode,
  userEmail,
  message,
  isSigningOut = false,
  onRetry,
  onLogout,
}: AccountStateScreenProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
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

        {mode === 'loading' && (
          <div className="flex flex-col items-center py-6 text-center" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-sky-700" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              {message ?? 'در حال بارگذاری اطلاعات حساب کاربری...'}
            </p>
          </div>
        )}

        {mode === 'unassigned' && (
          <div className="space-y-5">
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50/80 p-4"
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-amber-950">
                    حساب کاربری به تعمیرگاهی متصل نیست
                  </h2>
                  <p className="mt-1.5 text-xs leading-6 text-amber-900">
                    برای این حساب کاربری هنوز پروفایل تعمیرگاه ثبت نشده است؛ بنابراین
                    امکان دسترسی به پنل سفارش‌ها وجود ندارد. لطفاً با مدیر سامانه تماس
                    بگیرید.
                  </p>
                  {userEmail && (
                    <p className="mt-2.5 text-xs text-amber-900">
                      حساب فعلی:{' '}
                      <bdi dir="ltr" className="font-semibold">
                        {userEmail}
                      </bdi>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                disabled={isSigningOut}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{isSigningOut ? 'در حال خروج...' : 'خروج از حساب کاربری'}</span>
              </button>
            )}
          </div>
        )}

        {mode === 'error' && (
          <div className="space-y-4">
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-red-900">
                    خطا در دریافت اطلاعات کارگاه
                  </h2>
                  <p className="mt-1.5 text-xs leading-6 text-red-800">
                    {message ??
                      'دریافت اطلاعات پروفایل یا تعمیرگاه با خطا مواجه شد. لطفاً دوباره تلاش کنید.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>تلاش مجدد</span>
                </button>
              )}

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  disabled={isSigningOut}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isSigningOut ? 'در حال خروج...' : 'خروج'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
