import type { RepairOrder } from '../../types/models';

const finishes: [string, string][] = [
  ['مشکی', '#343944'],
  ['سفید', '#f3f0eb'],
  ['سبز', '#306052'],
  ['بنفش روشن', '#c0b6df'],
  ['بنفش', '#514763'],
  ['سرمه', '#344561'],
  ['زرد', '#efb63f'],
  ['نارنجی', '#d97532'],
  ['نعنا', '#88cbbb'],
  ['آبی', '#759bc0'],
  ['قرمز', '#bd3444'],
  ['تیتانیوم طبیعی', '#c0b9ad'],
];

export function Device({ order }: { order: RepairOrder }) {
  const finish = finishes.find(([label]) => order.device_color.includes(label))?.[1] ?? '#a3afbb';
  return (
    <span className="device">
      <i
        aria-hidden
        className="phone"
        style={{ backgroundColor: finish }}
        data-brand={order.device_brand}
      />
      <span>
        <bdi dir="auto">{order.device_model}</bdi>
        <small>
          <bdi>{order.device_brand}</bdi> · {order.device_color}
        </small>
      </span>
    </span>
  );
}
