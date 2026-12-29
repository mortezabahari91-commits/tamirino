import { ORDER_STATUSES, type OrderStatus } from '../../types/models';
import { ORDER_STATUS_META } from '../../constants/orderStatus';

interface Props {
  currentStatus: OrderStatus;
  draft: OrderStatus;
  disabled: boolean;
  onSelect: (value: OrderStatus) => void;
}

export function OrderProgressTrack({ currentStatus, draft, disabled, onSelect }: Props) {
  return (
    <fieldset disabled={disabled} className="choices">
      <legend>وضعیت تعمیر</legend>
      {ORDER_STATUSES.map((status, index) => (
        <label key={status} data-stage={index + 1} data-chosen={status === draft}>
          <input
            type="radio"
            name="repair-status"
            checked={status === draft}
            value={status}
            onChange={() => onSelect(status)}
          />
          <span>{status}</span>
          {status === currentStatus && <small>وضعیت فعلی</small>}
        </label>
      ))}
      <p>{ORDER_STATUS_META[draft].description}</p>
    </fieldset>
  );
}
