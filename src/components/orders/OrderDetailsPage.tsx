import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { ORDER_STATUS_META } from '../../constants/orderStatus';
import { ORDER_STATUSES, type OrderStatus, type RepairOrder } from '../../types/models';
import {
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

export function OrderDetailsPage({
  order,
  onBack,
  onSaveStatus,
}: OrderDetailsPageProps) {
  const [draftStatus, setDraftStatus] = useState<OrderStatus>(order.status);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDraftStatus(order.status);
    setSaveMessage(null);
    setSaveError(null);
  }, [order.id, order.status]);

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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-sky-700 focus-visible:outline-none focus-visible:underline"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>بازگشت به فهرست سفارش‌ها</span>
          </button>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-bold text-slate-900 tabular-nums-fa sm:text-2xl">
              سفارش <bdi dir="ltr">{toPersianDigits(order.order_number)}</bdi>
            </h1>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <OrderStatusLabel status={order.status} size="md" />
          </div>

          <p className="mt-1 text-xs text-slate-500 tabular-nums-fa sm:text-sm">
            تاریخ پذیرش: {formatJalaliDateTime(order.registered_at)}
          </p>
        </div>
      </div>

      <OrderProgressTrack currentStatus={order.status} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Primary details column */}
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-8">
          <section className="p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">اطلاعات مشتری</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">نام و نام خانوادگی</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {order.customer_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">شماره تماس</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums-fa">
                  <bdi dir="ltr">{formatIranianPhone(order.customer_phone)}</bdi>
                </dd>
              </div>
            </dl>
          </section>

          <section className="p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">اطلاعات دستگاه</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">برند</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  <bdi dir="ltr">{order.device_brand}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">مدل دستگاه</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  <bdi dir="ltr">{order.device_model}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">رنگ</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {order.device_color}
                </dd>
              </div>
              {order.device_imei && (
                <div>
                  <dt className="text-xs text-slate-500">شناسه IMEI</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums-fa">
                    <bdi dir="ltr">{toPersianDigits(order.device_imei)}</bdi>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">ایراد گزارش‌شده</h2>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {order.reported_issue}
            </p>

            {order.technician_note && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-500">
                  یادداشت فنی کارگاه
                </h3>
                <p className="mt-1.5 text-sm leading-7 text-slate-600">
                  {order.technician_note}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar column: cost, timestamps, and status change */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">برآورد هزینه و زمان‌بندی</h2>

            <div className="mt-4 border-b border-slate-100 pb-4">
              <div className="text-xs text-slate-500">هزینه برآوردشده تعمیر</div>
              <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums-fa">
                {formatToman(order.estimated_cost_toman)}
              </div>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">تاریخ پذیرش</dt>
                <dd className="text-left font-medium text-slate-800 tabular-nums-fa">
                  {formatJalaliDateTime(order.registered_at)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">آخرین بروزرسانی</dt>
                <dd className="text-left font-medium text-slate-800 tabular-nums-fa">
                  {formatJalaliDateTime(order.updated_at)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">تغییر وضعیت سفارش</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              وضعیت فعلی سفارش را انتخاب کرده و برای ثبت نهایی، دکمه ذخیره را بزنید.
            </p>

            <form onSubmit={handleSubmitStatus} className="mt-4 space-y-4">
              <fieldset className="space-y-2">
                <legend className="sr-only">انتخاب وضعیت تعمیر</legend>
                {ORDER_STATUSES.map((status) => {
                  const meta = ORDER_STATUS_META[status];
                  const isSelected = draftStatus === status;

                  return (
                    <label
                      key={status}
                      className={`flex min-h-[44px] items-start gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                        isSaving ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                      } ${
                        isSelected
                          ? 'border-sky-700 bg-sky-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="order_status"
                        value={status}
                        checked={isSelected}
                        disabled={isSaving}
                        onChange={() => {
                          setDraftStatus(status);
                          setSaveMessage(null);
                          setSaveError(null);
                        }}
                        className="mt-1 h-4 w-4 shrink-0 accent-sky-700"
                      />
                      <span className="min-w-0">
                        <span className={`block text-xs font-semibold ${meta.textColorClass}`}>
                          {status}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">
                          {meta.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {saveMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>{saveMessage}</span>
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
                >
                  {saveError}
                </div>
              )}

              <button
                type="submit"
                disabled={!hasUnsavedChange || isSaving}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <span>ذخیره وضعیت</span>
                )}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
