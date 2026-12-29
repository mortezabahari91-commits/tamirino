export const ORDER_STATUSES = [
  'پذیرش شده',
  'در حال بررسی',
  'در حال تعمیر',
  'آماده تحویل',
  'تحویل شده',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Workshop {
  id: string;
  name: string;
  city: string;
  address?: string | null;
  phone?: string | null;
  created_at: string;
}

export interface ProfileRecord {
  id: string;
  full_name: string;
  workshop_id: string;
  created_at: string;
}

export interface User {
  id: string;
  workshop_id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface RepairOrder {
  id: string;
  workshop_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  device_brand: string;
  device_model: string;
  device_color: string;
  device_imei?: string | null;
  reported_issue: string;
  technician_note?: string | null;
  estimated_cost_toman: number;
  status: OrderStatus;
  registered_at: string;
  updated_at: string;
}

export interface OrderFilterParams {
  searchQuery?: string;
  status?: OrderStatus | 'همه';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthSession {
  user: User;
  workshop: Workshop;
}
