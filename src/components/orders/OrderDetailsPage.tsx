import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Phone,
  UserRound,
  ClipboardList,
  NotebookPen,
} from 'lucide-react';
import { Device } from '../common/Device';
import { type OrderStatus, type RepairOrder } from '../../types/models';
import {
  toEnglishDigits,
  formatIranianPhone,
  formatJalaliDateTime,
  formatToman,
  toPersianDigits,
} from '../../utils/formatters';
import { OrderStatusLabel } from '../common/OrderStatusLabel';
import { OrderProgressTrack } from './OrderProgressTrack';

interface OrderDetailsPageProps {
  order: RepairOrder;
  onBack: () => void;
  onSaveStatus: (orderId: string, newStatus: OrderStatus) => Promise<void>;
}

export function OrderDetailsPage({ order, onBack, onSaveStatus }: OrderDetailsPageProps) {
  const [draftStatus, setDraftStatus] = useState<OrderStatus>(order.status);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDraftStatus(order.status);
  }, [order.id, order.status]);

  useEffect(() => {
    setSaveMessage(null);
    setSaveError(null);
  }, [order.id]);

  const hasUnsavedChange = draftStatus !== order.status;

  const handleSubmitStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasUnsavedChange || isSaving) return;

    setIsSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      await onSaveStatus(order.id, draftStatus);
      setSaveMessage(`وضعیت سفارش با موفقیت به «${draftStatus}» تغییر یافت.`);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'ذخیره وضعیت با خطا مواجه شد. لطفاً دوباره تلاش کنید.';
      setDraftStatus(order.status);
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="frame workspace details">
      <button className="back" onClick={onBack} disabled={isSaving}>
        <ArrowRight size={17} />
        فهرست سفارش‌ها
      </button>
      <div className="detail-head">
        <h1>
          سفارش <bdi dir="ltr">{toPersianDigits(order.order_number)}</bdi>
        </h1>
        <OrderStatusLabel status={order.status} />
      </div>
      <div className="detail-layout">
        <div className="surface record">
          <div className="lead">
            <Device order={order} />
            <div>
              <small>هزینه تخمینی</small>
              <strong>{formatToman(order.estimated_cost_toman)}</strong>
            </div>
          </div>
          <div className="identity">
            <div>
              <small>شناسه دستگاه (IMEI)</small>
              <bdi dir="ltr">{order.device_imei ? toPersianDigits(order.device_imei) : '—'}</bdi>
            </div>
            <div>
              <small>تاریخ پذیرش</small>
              {formatJalaliDateTime(order.registered_at)}
            </div>
          </div>
          <section>
            <h2>
              <UserRound size={18} />
              اطلاعات مشتری
            </h2>
            <div className="customer">
              <strong>{order.customer_name}</strong>
              <a href={'tel:' + toEnglishDigits(order.customer_phone).replace(/[^0-9+]/g, '')}>
                <Phone size={16} />
                <bdi dir="ltr">{formatIranianPhone(order.customer_phone)}</bdi>
              </a>
            </div>
          </section>
          <section>
            <h2>
              <ClipboardList size={18} />
              ایراد گزارش‌شده
            </h2>
            <p>{order.reported_issue}</p>
          </section>
          <section>
            <h2>
              <NotebookPen size={18} />
              یادداشت فنی تعمیرگاه
            </h2>
            <p>{order.technician_note || 'یادداشتی ثبت نشده است.'}</p>
          </section>
        </div>
        <form className="surface edit-status" onSubmit={handleSubmitStatus}>
          <OrderProgressTrack
            currentStatus={order.status}
            draft={draftStatus}
            disabled={isSaving}
            onSelect={(status) => {
              setDraftStatus(status);
              setSaveMessage(null);
              setSaveError(null);
            }}
          />
          <button type="submit" className="save-status" disabled={!hasUnsavedChange || isSaving}>
            {isSaving && <Loader2 className="animate-spin" size={16} />}
            {isSaving ? 'در حال ذخیره…' : 'ذخیره وضعیت'}
          </button>
          {saveMessage && (
            <p className="saved" role="status">
              <CheckCircle2 size={17} />
              {saveMessage}
            </p>
          )}
          {saveError && <p role="alert">{saveError}</p>}
          <p className="updated">آخرین تغییر · {formatJalaliDateTime(order.updated_at)}</p>
        </form>
      </div>
    </div>
  );
}
