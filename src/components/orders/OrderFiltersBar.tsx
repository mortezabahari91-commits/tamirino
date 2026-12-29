import { ArrowDownUp, ChevronDown, Search, X } from 'lucide-react';
import type { OrderStatus } from '../../types/models';
import { toPersianDigits } from '../../utils/formatters';

export type StatusFilterValue = OrderStatus | 'همه';
export type SortKey = 'new' | 'old' | 'cost';

interface Props {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  count: number;
  sort: SortKey;
  onSort: (value: SortKey) => void;
}

export function OrderFiltersBar({ searchQuery, onSearchChange, count, sort, onSort }: Props) {
  return (
    <div className="tools">
      <div className="lookup">
        <Search aria-hidden size={19} />
        <input
          dir="auto"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="جستجو با نام مشتری، تلفن، مدل یا شماره سفارش"
          placeholder="جستجوی مشتری، تلفن، مدل یا شماره سفارش"
        />
        {searchQuery && (
          <button aria-label="پاک کردن جستجو" onClick={() => onSearchChange('')}>
            <X size={16} />
          </button>
        )}
      </div>
      <span role="status">{toPersianDigits(count)} سفارش</span>
      <label className="sorting">
        <ArrowDownUp size={16} aria-hidden />
        <select
          aria-label="مرتب‌سازی سفارش‌ها"
          value={sort}
          onChange={(e) => onSort(e.target.value as SortKey)}
        >
          <option value="new">جدیدترین</option>
          <option value="old">قدیمی‌ترین</option>
          <option value="cost">بیشترین هزینه</option>
        </select>
        <ChevronDown size={16} aria-hidden />
      </label>
    </div>
  );
}
