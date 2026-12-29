import { getSupabaseClient } from '../lib/supabaseClient';
import {
  ORDER_STATUSES,
  type OrderFilterParams,
  type OrderStatus,
  type RepairOrder,
} from '../types/models';
import { normalizeSearchText, toEnglishDigits } from '../utils/formatters';

const ORDER_SELECT_COLUMNS =
  'id, workshop_id, order_number, customer_name, customer_phone, device_brand, device_model, device_color, device_imei, reported_issue, technician_note, estimated_cost_toman, status, registered_at, updated_at';

export interface OrderRepository {
  listOrders(): Promise<RepairOrder[]>;
  getOrderById(orderId: string): Promise<RepairOrder | null>;
  updateOrderStatus(orderId: string, newStatus: OrderStatus): Promise<RepairOrder>;
}

export function filterOrders(
  orders: RepairOrder[],
  filters?: OrderFilterParams
): RepairOrder[] {
  let results = orders;

  if (filters?.status && filters.status !== 'همه') {
    results = results.filter((order) => order.status === filters.status);
  }

  if (filters?.searchQuery && filters.searchQuery.trim() !== '') {
    const normalizedQuery = normalizeSearchText(filters.searchQuery);
    const compactDigitsQuery = toEnglishDigits(filters.searchQuery).replace(/[\s-]/g, '');

    results = results.filter((order) => {
      const customerName = normalizeSearchText(order.customer_name);
      const customerPhone = toEnglishDigits(order.customer_phone).replace(/\D/g, '');
      const deviceFull = normalizeSearchText(`${order.device_brand} ${order.device_model}`);
      const orderNumber = normalizeSearchText(order.order_number);
      const orderNumberCompact = orderNumber.replace(/-/g, '');

      return (
        customerName.includes(normalizedQuery) ||
        deviceFull.includes(normalizedQuery) ||
        orderNumber.includes(normalizedQuery) ||
        (compactDigitsQuery.length > 0 &&
          (customerPhone.includes(compactDigitsQuery) ||
            orderNumberCompact.includes(compactDigitsQuery.toLowerCase())))
      );
    });
  }

  return results;
}

class SupabaseOrderService implements OrderRepository {
  async listOrders(): Promise<RepairOrder[]> {
    const supabase = getSupabaseClient();

    // Authorization is enforced exclusively by PostgreSQL RLS on public.orders.
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_SELECT_COLUMNS)
      .order('registered_at', { ascending: false });

    if (error) {
      throw new Error('دریافت فهرست سفارش‌ها با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    }

    return (data ?? []) as RepairOrder[];
  }

  async getOrderById(orderId: string): Promise<RepairOrder | null> {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_SELECT_COLUMNS)
      .eq('id', orderId)
      .maybeSingle();

    if (error) {
      throw new Error('دریافت جزئیات سفارش با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    }

    return (data as RepairOrder | null) ?? null;
  }

  async updateOrderStatus(orderId: string, newStatus: OrderStatus): Promise<RepairOrder> {
    if (!ORDER_STATUSES.includes(newStatus)) {
      throw new Error('وضعیت انتخاب‌شده معتبر نیست.');
    }

    const supabase = getSupabaseClient();

    // Update ONLY the status column to comply with column-level GRANT UPDATE (status)
    // and return the updated row to verify exactly one authorized record changed.
    const { data, error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)
      .select(ORDER_SELECT_COLUMNS);

    if (error) {
      if (error.code === '23514') {
        throw new Error('وضعیت انتخاب‌شده توسط سامانه معتبر تشخیص داده نشد.');
      }
      if (error.code === '42501') {
        throw new Error('شما مجوز تغییر وضعیت این سفارش را ندارید.');
      }
      throw new Error('ذخیره وضعیت سفارش با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    }

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('سفارش مورد نظر یافت نشد یا دسترسی تغییر وضعیت آن وجود ندارد.');
    }

    if (data.length !== 1) {
      throw new Error('خطای غیرمنتظره هنگام بروزرسانی وضعیت سفارش رخ داد.');
    }

    return data[0] as RepairOrder;
  }
}

export const orderService: OrderRepository = new SupabaseOrderService();
