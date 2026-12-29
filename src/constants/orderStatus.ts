import type { OrderStatus } from '../types/models';

export interface OrderStatusMeta {
  value: OrderStatus;
  stepIndex: number;
  textColorClass: string;
  dotColorClass: string;
  borderColorClass: string;
  subtleSurfaceClass: string;
  description: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  'پذیرش شده': {
    value: 'پذیرش شده',
    stepIndex: 0,
    textColorClass: 'text-slate-700',
    dotColorClass: 'bg-slate-500',
    borderColorClass: 'border-slate-300',
    subtleSurfaceClass: 'bg-slate-50',
    description: 'دستگاه تحویل گرفته شده و در صف عیب‌یابی اولیه قرار دارد.',
  },
  'در حال بررسی': {
    value: 'در حال بررسی',
    stepIndex: 1,
    textColorClass: 'text-sky-700',
    dotColorClass: 'bg-sky-600',
    borderColorClass: 'border-sky-300',
    subtleSurfaceClass: 'bg-sky-50/70',
    description: 'تکنسین مشغول بررسی سخت‌افزاری یا نرم‌افزاری دستگاه است.',
  },
  'در حال تعمیر': {
    value: 'در حال تعمیر',
    stepIndex: 2,
    textColorClass: 'text-amber-700',
    dotColorClass: 'bg-amber-600',
    borderColorClass: 'border-amber-300',
    subtleSurfaceClass: 'bg-amber-50/70',
    description: 'فرآیند تعمیر یا تعویض قطعه در میز کار در حال انجام است.',
  },
  'آماده تحویل': {
    value: 'آماده تحویل',
    stepIndex: 3,
    textColorClass: 'text-emerald-700',
    dotColorClass: 'bg-emerald-600',
    borderColorClass: 'border-emerald-300',
    subtleSurfaceClass: 'bg-emerald-50/70',
    description: 'تعمیر و تست نهایی انجام شده و دستگاه آماده تحویل به مشتری است.',
  },
  'تحویل شده': {
    value: 'تحویل شده',
    stepIndex: 4,
    textColorClass: 'text-zinc-500',
    dotColorClass: 'bg-zinc-400',
    borderColorClass: 'border-zinc-300',
    subtleSurfaceClass: 'bg-zinc-50',
    description: 'دستگاه به مشتری تحویل داده شده و پرونده سفارش بسته شده است.',
  },
};
