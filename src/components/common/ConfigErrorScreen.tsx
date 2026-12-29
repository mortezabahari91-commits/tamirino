import { AlertTriangle, Wrench } from 'lucide-react';
import type { SupabaseConfigValidation } from '../../lib/supabaseClient';

interface ConfigErrorScreenProps {
  validation: SupabaseConfigValidation;
}

export function ConfigErrorScreen({ validation }: ConfigErrorScreenProps) {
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

        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-right"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-red-900">
                خطا در پیکربندی سامانه
              </h2>
              <p className="mt-1.5 text-xs leading-6 text-red-800">
                {validation.errorMessage ??
                  'تنظیمات اتصال به پایگاه‌داده یافت نشد.'}
              </p>

              {validation.missingVars.length > 0 && (
                <div className="mt-3 border-t border-red-200/80 pt-3">
                  <p className="text-xs font-semibold text-red-900">
                    متغیرهای محیطی مورد نیاز:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-left" dir="ltr">
                    {validation.missingVars.map((envName) => (
                      <li
                        key={envName}
                        className="font-mono text-xs text-red-800"
                      >
                        {envName}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
