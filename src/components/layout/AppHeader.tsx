import { LogOut } from 'lucide-react';
import type { AuthSession } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';

interface AppHeaderProps {
  session: AuthSession;
  activeOrderNumber?: string | null;
  isSigningOut?: boolean;
  onNavigateOrders: () => void;
  onLogout: () => void;
}

export function AppHeader({
  session,
  activeOrderNumber,
  isSigningOut = false,
  onNavigateOrders,
  onLogout,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onNavigateOrders}
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 rounded"
        >
          تعمیرینو
        </button>

        <nav
          aria-label="مسیر صفحه"
          className="flex min-w-0 items-center gap-2 text-sm text-slate-600"
        >
          <button
            type="button"
            onClick={onNavigateOrders}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:underline ${
              !activeOrderNumber ? 'font-semibold text-slate-900' : 'text-slate-500'
            }`}
          >
            سفارش‌های تعمیر
          </button>
          {activeOrderNumber && (
            <>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900 tabular-nums-fa">
                <bdi dir="ltr">{toPersianDigits(activeOrderNumber)}</bdi>
              </span>
            </>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden text-sm text-slate-600 md:inline whitespace-nowrap">
            {session.user.full_name}
          </span>
          <button
            type="button"
            onClick={onLogout}
            disabled={isSigningOut}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isSigningOut ? 'در حال خروج...' : 'خروج'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
