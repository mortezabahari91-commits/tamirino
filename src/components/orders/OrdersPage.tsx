import { ChevronLeft, RotateCcw } from 'lucide-react';
import type { RepairOrder, Workshop } from '../../types/models';
import {
  formatIranianPhone,
  formatJalaliDate,
  toPersianDigits,
} from '../../utils/formatters';
import { OrderStatusLabel } from '../common/OrderStatusLabel';
import { OrderFiltersBar, type StatusFilterValue } from './OrderFiltersBar';
import { OrderStatsStrip } from './OrderStatsStrip';

interface OrdersPageProps {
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            سفارش‌های تعمیر
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {workshop.name} · {workshop.city}
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums-fa">
          نمایش {toPersianDigits(filteredOrders.length)} از {toPersianDigits(allOrders.length)} سفارش
        </div>
      </div>

      <OrderStatsStrip orders={allOrders} />

      <OrderFiltersBar
        searchQuery={searchQuery}
        selectedStatus={selectedStatus}
        allOrders={allOrders}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
      />

      <section
        aria-label="فهرست سفارش‌های تعمیرات"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        {isLoading ? (
          <div className="divide-y divide-slate-200" aria-busy="true" aria-label="در حال بارگذاری سفارش‌ها">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6"
              >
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
            <p className="text-base font-semibold text-red-700">
              خطا در دریافت سفارش‌ها
            </p>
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
            <p className="text-base font-semibold text-slate-900">
              سفارشی با این مشخصات پیدا نشد
            </p>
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
          <>
            {/* Desktop high-density table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                      شماره سفارش
                    </th>
                    <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                      مشتری
                    </th>
                    <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                      مدل دستگاه
                    </th>
                    <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                      تاریخ پذیرش
                    </th>
                    <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                      وضعیت
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-left whitespace-nowrap">
                      جزئیات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onSelectOrder(order.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`مشاهده جزئیات سفارش ${order.order_number} متعلق به ${order.customer_name}`}
                      className="group cursor-pointer transition-colors hover:bg-slate-50 focus-visible:bg-sky-50/60 focus-visible:outline-none"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap font-semibold text-slate-900 tabular-nums-fa">
                        <bdi dir="ltr">{toPersianDigits(order.order_number)}</bdi>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{order.customer_name}</div>
                        <div className="mt-0.5 text-xs text-slate-500 tabular-nums-fa">
                          <bdi dir="ltr">{formatIranianPhone(order.customer_phone)}</bdi>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          <bdi dir="ltr">{order.device_model}</bdi>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          <bdi dir="ltr">{order.device_brand}</bdi>
                          <span className="mx-1.5 text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span>{order.device_color}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 tabular-nums-fa">
                        {formatJalaliDate(order.registered_at)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <OrderStatusLabel status={order.status} />
                      </td>
                      <td className="px-5 py-3.5 text-left whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 transition-transform group-hover:-translate-x-0.5">
                          <span>مشاهده</span>
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked list */}
            <div className="divide-y divide-slate-200 md:hidden">
              {filteredOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className="block w-full px-4 py-4 text-right transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:bg-sky-50/60 focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums-fa">
                      <bdi dir="ltr">{toPersianDigits(order.order_number)}</bdi>
                    </span>
                    <OrderStatusLabel status={order.status} />
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-slate-900">
                      {order.customer_name}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums-fa">
                      <bdi dir="ltr">{formatIranianPhone(order.customer_phone)}</bdi>
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span className="truncate font-medium text-slate-700">
                      <bdi dir="ltr">{order.device_model}</bdi>
                    </span>
                    <span className="shrink-0 tabular-nums-fa">
                      {formatJalaliDate(order.registered_at)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
