import { CalendarDays, ChevronLeft, RotateCcw } from 'lucide-react';
import { Device } from '../common/Device';
import type { SortKey } from './OrderFiltersBar';
import type { RepairOrder, Workshop } from '../../types/models';
import {
  formatIranianPhone,
  formatJalaliDateLong,
  formatToman,
  toPersianDigits,
} from '../../utils/formatters';
import { OrderStatusLabel } from '../common/OrderStatusLabel';
import { OrderFiltersBar, type StatusFilterValue } from './OrderFiltersBar';
import { OrderStatsStrip } from './OrderStatsStrip';

interface OrdersPageProps {
  sort: SortKey;
  onSort: (sort: SortKey) => void;
  workshop: Workshop;
  allOrders: RepairOrder[];
  filteredOrders: RepairOrder[];
  isLoading: boolean;
  errorMessage?: string | null;
  searchQuery: string;
  selectedStatus: StatusFilterValue;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: StatusFilterValue) => void;
  onResetFilters: () => void;
  onRetry?: () => void;
  onSelectOrder: (orderId: string) => void;
}

export function OrdersPage({
  sort,
  onSort,
  workshop,
  allOrders,
  filteredOrders,
  isLoading,
  errorMessage,
  searchQuery,
  selectedStatus,
  onSearchChange,
  onStatusChange,
  onResetFilters,
  onRetry,
  onSelectOrder,
}: OrdersPageProps) {
  const hasActiveFilters = searchQuery.trim() !== '' || selectedStatus !== 'همه';

  const rows =
    sort === 'new'
      ? filteredOrders
      : sort === 'old'
        ? [...filteredOrders].reverse()
        : [...filteredOrders].sort((a, b) => b.estimated_cost_toman - a.estimated_cost_toman);
  const parts = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(new Date());
  const part = (key: string) => parts.find((p) => p.type === key)?.value;
  const today = `${part('weekday')}، ${part('day')} ${part('month')} ${part('year')}`;

  return (
    <div className="frame workspace">
      <div className="page-title">
        <div>
          <h1>سفارش‌های تعمیر</h1>
          <p>
            {workshop.name} · {workshop.city}
          </p>
        </div>
        <span>
          <CalendarDays size={17} aria-hidden />
          {today}
        </span>
      </div>
      {!isLoading && !errorMessage && (
        <OrderStatsStrip orders={allOrders} selected={selectedStatus} onChange={onStatusChange} />
      )}
      <section aria-label="فهرست سفارش‌های تعمیرات" className="surface jobs">
        {!isLoading && !errorMessage && (
          <OrderFiltersBar
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            count={rows.length}
            sort={sort}
            onSort={onSort}
          />
        )}
        {isLoading ? (
          <div
            className="divide-y divide-slate-200"
            aria-busy="true"
            aria-label="در حال بارگذاری سفارش‌ها"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
                <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
                <div className="hidden h-4 w-40 animate-pulse rounded bg-slate-100 md:block" />
                <div className="hidden h-4 w-24 animate-pulse rounded bg-slate-100 md:block" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div role="alert" className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-red-700">خطا در دریافت سفارش‌ها</p>
            <p className="mt-1.5 text-sm text-slate-600">{errorMessage}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>تلاش مجدد</span>
              </button>
            )}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-slate-900">سفارشی با این مشخصات پیدا نشد</p>
            <p className="mt-1.5 text-sm text-slate-500">
              {hasActiveFilters
                ? 'عبارت جستجو یا فیلتر وضعیت انتخاب‌شده را تغییر دهید تا سفارش‌های دیگر نمایش داده شوند.'
                : 'هنوز سفارشی در این تعمیرگاه ثبت نشده است.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>پاک کردن فیلترها</span>
              </button>
            )}
          </div>
        ) : (
          <table className="repairs">
            <thead>
              <tr>
                {[
                  'شماره سفارش',
                  'مشتری',
                  'دستگاه',
                  'وضعیت',
                  'تاریخ پذیرش',
                  'هزینه تخمینی',
                  'جزئیات',
                ].map((h) => (
                  <th scope="col" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id} onClick={() => onSelectOrder(order.id)}>
                  <td className="serial">
                    <bdi dir="ltr">{toPersianDigits(order.order_number)}</bdi>
                  </td>
                  <td className="client">
                    {order.customer_name}
                    <small>
                      <bdi dir="ltr">{formatIranianPhone(order.customer_phone)}</bdi>
                    </small>
                  </td>
                  <td className="model">
                    <Device order={order} />
                  </td>
                  <td className="state">
                    <OrderStatusLabel status={order.status} />
                  </td>
                  <td className="date">{formatJalaliDateLong(order.registered_at)}</td>
                  <td className="price">{formatToman(order.estimated_cost_toman)}</td>
                  <td className="open">
                    <button
                      aria-label={`مشاهده سفارش ${order.order_number}، ${order.customer_name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectOrder(order.id);
                      }}
                    >
                      <span>مشاهده</span>
                      <ChevronLeft size={18} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
