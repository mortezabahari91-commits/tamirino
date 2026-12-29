import { ClipboardList, Inbox, ScanSearch, Wrench, PackageCheck, CircleCheck } from 'lucide-react';
import { ORDER_STATUSES, type RepairOrder } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';
import type { StatusFilterValue } from './OrderFiltersBar';

const icons = [ClipboardList, Inbox, ScanSearch, Wrench, PackageCheck, CircleCheck];
const options: StatusFilterValue[] = ['همه', ...ORDER_STATUSES];

export function OrderStatsStrip({
  orders,
  selected,
  onChange,
}: {
  orders: RepairOrder[];
  selected: StatusFilterValue;
  onChange: (value: StatusFilterValue) => void;
}) {
  return (
    <div role="group" aria-label="فیلتر بر اساس وضعیت" className="stages">
      {options.map((status, index) => {
        const Icon = icons[index];
        const count = index ? orders.filter((o) => o.status === status).length : orders.length;
        return (
          <button
            key={status}
            className="surface"
            data-stage={index}
            aria-pressed={selected === status}
            onClick={() => onChange(status)}
          >
            <span>{index ? status : 'همه سفارش‌ها'}</span>
            <strong>{toPersianDigits(count)}</strong>
            <i>
              <Icon aria-hidden size={21} />
            </i>
          </button>
        );
      })}
    </div>
  );
}
