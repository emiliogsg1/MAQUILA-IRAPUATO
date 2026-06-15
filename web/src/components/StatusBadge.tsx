import { STATUS_LABELS, STATUS_STYLES, getOrderStatusVariant } from '../lib/status';
import type { OrderStatus } from '../lib/types';

interface Props {
  status: OrderStatus;
  alerts?: { overdue?: boolean; leonTransit?: boolean };
}

export function StatusBadge({ status, alerts }: Props) {
  const variant = getOrderStatusVariant(status, alerts);
  const style = STATUS_STYLES[variant];
  const label =
    alerts?.overdue && status !== 'DELIVERED'
      ? 'Retrasada'
      : alerts?.leonTransit
        ? 'Proceso especial'
        : STATUS_LABELS[status];

  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {label}
    </span>
  );
}
