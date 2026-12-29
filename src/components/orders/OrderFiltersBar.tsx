import { Search, X } from 'lucide-react';
import { ORDER_STATUSES, type OrderStatus, type RepairOrder } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';

export type StatusFilterValue = OrderStatus | 'همه';

interface OrderFiltersBarProps {
  searchQuery: string;
  selectedStatus: StatusFilterValue;
  allOrders: RepairOrder[];
  onSearchChange: (value: string) => void;
  onStatusChange: (status: StatusFilterValue) => void;
}

export function OrderFiltersBar({
  searchQuery,
  selectedStatus,
  allOrders,
  onSearchChange,
  onStatusChange,
}: OrderFiltersBarProps) {
  const statusOptions: StatusFilterValue[] = ['همه', ...ORDER_STATUSES];

  const getCountForStatus = (status: StatusFilterValue): number => {
    if (status === 'همه') return allOrders.length;
    return allOrders.filter((order) => order.status === status).length;
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="جستجو بر اساس نام مشتری، شماره تماس، مدل دستگاه یا شماره سفارش..."
          aria-label="جستجوی سفارش‌ها"
          className="block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-100"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="پاک کردن عبارت جستجو"
            className="absolute top-1/2 left-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        role="tablist"
        aria-label="فیلتر بر اساس وضعیت تعمیر"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {statusOptions.map((status) => {
          const isActive = selectedStatus === status;
          const count = getCountForStatus(status);

          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onStatusChange(status)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                isActive
                  ? 'bg-sky-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{status}</span>
              <span
                className={`tabular-nums-fa text-[11px] ${
                  isActive ? 'text-sky-100' : 'text-slate-400'
                }`}
              >
                {toPersianDigits(count)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
