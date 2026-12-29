import { Check } from 'lucide-react';
import { ORDER_STATUS_META } from '../../constants/orderStatus';
import { ORDER_STATUSES, type OrderStatus } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';

interface OrderProgressTrackProps {
  currentStatus: OrderStatus;
}

export function OrderProgressTrack({ currentStatus }: OrderProgressTrackProps) {
  const currentIndex = ORDER_STATUS_META[currentStatus].stepIndex;

  return (
    <section
      aria-label="مراحل پیشرفت تعمیر"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-2">
        {ORDER_STATUSES.map((status, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <div
              key={status}
              className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"
            >
              <div className="flex items-center gap-2 sm:w-full">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums-fa transition-colors ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                        ? 'bg-sky-700 text-white ring-4 ring-sky-100'
                        : 'border border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    toPersianDigits(index + 1)
                  )}
                </div>

                {index < ORDER_STATUSES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`hidden h-0.5 flex-1 sm:block ${
                      index < currentIndex ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>

              <div className="min-w-0">
                <div
                  className={`text-xs font-semibold ${
                    isCurrent
                      ? 'text-sky-700'
                      : isCompleted
                        ? 'text-slate-900'
                        : 'text-slate-400'
                  }`}
                >
                  {status}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
