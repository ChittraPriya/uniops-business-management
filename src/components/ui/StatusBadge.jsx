const STATUS_STYLES = {
  'In Progress': 'bg-[#DDF2EC] text-[#175B4B]',
  Scheduled: 'bg-[#DCEEF7] text-[#1B587A]',
  Delivered: 'bg-[#E2F4EA] text-[#1B6B41]',
  Paid: 'bg-[#E2F4EA] text-[#1B6B41]',
  Active: 'bg-[#E2F4EA] text-[#1B6B41]',
  'In Stock': 'bg-[#E2F4EA] text-[#1B6B41]',
  Sent: 'bg-[#DCEEF7] text-[#1B587A]',
  New: 'bg-[#DCEEF7] text-[#1B587A]',
  Invited: 'bg-[#FDF0E2] text-[#9E4C0E]',
  Pending: 'bg-[#FDF0E2] text-[#9E4C0E]',
  Draft: 'bg-[#EDF1F0] text-[#4C5D6B]',
  'Low Stock': 'bg-[#FDF0E2] text-[#9E4C0E]',
  'Credit Hold': 'bg-[#FCEAEA] text-[#9C2F25]',
  'Out of Stock': 'bg-[#FCEAEA] text-[#9C2F25]',
  Overdue: 'bg-[#FCEAEA] text-[#9C2F25]',
  High: 'bg-[#FDF0E2] text-[#9E4C0E]',
  Normal: 'bg-[#E2F4EA] text-[#1B6B41]',
  Low: 'bg-[#EDF1F0] text-[#4C5D6B]',
  // backend enums
  CONFIRMED: 'bg-[#DCEEF7] text-[#1B587A]',
  PROCESSING: 'bg-[#DDF2EC] text-[#175B4B]',
  PACKED: 'bg-[#DDF2EC] text-[#175B4B]',
  SHIPPED: 'bg-[#E8E1F7] text-[#5B3FA8]',
  DELIVERED: 'bg-[#E2F4EA] text-[#1B6B41]',
  CANCELLED: 'bg-[#FCEAEA] text-[#9C2F25]',
  PENDING: 'bg-[#FDF0E2] text-[#9E4C0E]',
  DRAFT: 'bg-[#EDF1F0] text-[#4C5D6B]',
  UNPAID: 'bg-[#FDF0E2] text-[#9E4C0E]',
  PARTIALLY_PAID: 'bg-[#DCEEF7] text-[#1B587A]',
  PAID: 'bg-[#E2F4EA] text-[#1B6B41]',
  VOID: 'bg-[#EDF1F0] text-[#4C5D6B]',
  DISPATCHED: 'bg-[#DCEEF7] text-[#1B587A]',
  IN_TRANSIT: 'bg-[#DDF2EC] text-[#175B4B]',
  OUT_FOR_DELIVERY: 'bg-[#DDF2EC] text-[#175B4B]',
};

export default function StatusBadge({ status }) {
  const label = String(status || '').replace(/_/g, ' ');
  const style = STATUS_STYLES[status] || STATUS_STYLES[label] || 'bg-[#EDF1F0] text-[#4C5D6B]';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md px-2.5 py-1 text-[12px] leading-none font-semibold whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
