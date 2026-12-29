import type { User, Workshop } from '../types/models';

export const DEFAULT_WORKSHOP_ID = 'ws_tamirino_001';

export const MOCK_WORKSHOP: Workshop = {
  id: DEFAULT_WORKSHOP_ID,
  name: 'مرکز تخصصی تعمیرات موبایل پردیس',
  city: 'تهران',
  address: 'خیابان جمهوری، پاساژ علاءالدین، طبقه سوم، واحد ۳۱۴',
  phone: '02166704218',
  created_at: '2025-03-21T08:00:00.000Z',
};

export const MOCK_DEMO_USER: User = {
  id: 'usr_tamirino_001',
  workshop_id: DEFAULT_WORKSHOP_ID,
  full_name: 'امیررضا تهرانی',
  email: 'admin@tamirino.ir',
  role: 'owner',
  created_at: '2025-03-21T08:00:00.000Z',
};
