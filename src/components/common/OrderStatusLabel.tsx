import { ORDER_STATUS_META } from '../../constants/orderStatus';
import type { OrderStatus } from '../../types/models';

interface OrderStatusLabelProps {
  status: OrderStatus;
  size?: 'sm' | 'md';
}

export function OrderStatusLabel({ status, size = 'sm' }: OrderStatusLabelProps) {
  const meta = ORDER_STATUS_META[status];
  const sizeClass = size === 'md' ? 'text-sm' : 'text-xs';

  return (
    <span className={`inline-block whitespace-nowrap font-semibold ${sizeClass} ${meta.textColorClass}`}>
      {meta.value}
    </span>
  );
}
