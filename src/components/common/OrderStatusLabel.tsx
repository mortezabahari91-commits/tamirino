import { ORDER_STATUSES, type OrderStatus } from '../../types/models';

export function OrderStatusLabel({ status }: { status: OrderStatus; size?: 'sm' | 'md' }) {
  return (
    <span className="status-tag" data-stage={ORDER_STATUSES.indexOf(status) + 1}>
      {status}
    </span>
  );
}
