import { MOCK_ORDERS } from '../data/mockOrders';
import type { OrderFilterParams, OrderStatus, RepairOrder } from '../types/models';
import { normalizeSearchText, toEnglishDigits } from '../utils/formatters';

const ORDERS_STORAGE_KEY = 'tamirino_phase1_orders_v1';

export interface OrderRepository {
  listOrders(workshopId: string, filters?: OrderFilterParams): Promise<RepairOrder[]>;
  getOrderById(workshopId: string, orderId: string): Promise<RepairOrder | null>;
  updateOrderStatus(
    workshopId: string,
    orderId: string,
    newStatus: OrderStatus
  ): Promise<RepairOrder>;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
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

class MockOrderService implements OrderRepository {
  private orders: RepairOrder[];

  constructor() {
    this.orders = this.loadInitialOrders();
  }

  private loadInitialOrders(): RepairOrder[] {
    try {
      const raw = window.sessionStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RepairOrder[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fall back to static mock dataset.
    }
    return MOCK_ORDERS.map((order) => ({ ...order }));
  }

  private persistOrders(): void {
    try {
      window.sessionStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(this.orders));
    } catch {
      // Ignore storage errors and keep in-memory state.
    }
  }

  async listOrders(workshopId: string, filters?: OrderFilterParams): Promise<RepairOrder[]> {
    await delay(180);

    const workshopOrders = this.orders.filter((order) => order.workshop_id === workshopId);
    const results = filterOrders(workshopOrders, filters);

    return results
      .map((order) => ({ ...order }))
      .sort((a, b) => new Date(b.registered_at).getTime() - new Date(a.registered_at).getTime());
  }

  async getOrderById(workshopId: string, orderId: string): Promise<RepairOrder | null> {
    await delay(120);
    const found = this.orders.find(
      (order) => order.workshop_id === workshopId && order.id === orderId
    );
    return found ? { ...found } : null;
  }

  async updateOrderStatus(
    workshopId: string,
    orderId: string,
    newStatus: OrderStatus
  ): Promise<RepairOrder> {
    await delay(260);

    const index = this.orders.findIndex(
      (order) => order.workshop_id === workshopId && order.id === orderId
    );

    if (index === -1) {
      throw new Error('سفارش مورد نظر یافت نشد.');
    }

    const updatedOrder: RepairOrder = {
      ...this.orders[index],
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    this.orders[index] = updatedOrder;
    this.persistOrders();

    return { ...updatedOrder };
  }
}

export const orderService: OrderRepository = new MockOrderService();
