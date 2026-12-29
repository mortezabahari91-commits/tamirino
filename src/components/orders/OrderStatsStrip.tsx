import type { RepairOrder } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';

interface OrderStatsStripProps {
  orders: RepairOrder[];
}

export function OrderStatsStrip({ orders }: OrderStatsStripProps) {
  const totalCount = orders.length;
  const inProgressCount = orders.filter(
    (order) =>
      order.status === 'پذیرش شده' ||
      order.status === 'در حال بررسی' ||
      order.status === 'در حال تعمیر'
  ).length;
  const readyCount = orders.filter((order) => order.status === 'آماده تحویل').length;
  const deliveredCount = orders.filter((order) => order.status === 'تحویل شده').length;

  const stats = [
    { label: 'کل سفارش‌ها', value: totalCount, valueClass: 'text-slate-900' },
    { label: 'در جریان تعمیر', value: inProgressCount, valueClass: 'text-amber-700' },
    { label: 'آماده تحویل', value: readyCount, valueClass: 'text-emerald-700' },
    { label: 'تحویل شده', value: deliveredCount, valueClass: 'text-slate-600' },
  ];

  return (
    <section
      aria-label="خلاصه وضعیت سفارش‌ها"
      className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 sm:divide-x-reverse"
    >
      {stats.map((item) => (
        <div key={item.label} className="px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="text-xs text-slate-500">{item.label}</div>
          <div className={`mt-1 text-2xl font-bold tabular-nums-fa ${item.valueClass}`}>
            {toPersianDigits(item.value)}
          </div>
        </div>
      ))}
    </section>
  );
}
