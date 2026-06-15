import type { OrderStatus } from './types';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: 'Recibido',
  IN_PROCESS: 'En proceso',
  READY: 'Listo',
  DELIVERED: 'Entregada',
  PARTIAL_DELIVERY: 'Entrega parcial',
};

export type StatusVariant =
  | 'received'
  | 'process'
  | 'ready'
  | 'delivered'
  | 'partial'
  | 'special'
  | 'overdue';

export function getOrderStatusVariant(
  status: OrderStatus,
  alerts?: { overdue?: boolean; leonTransit?: boolean },
): StatusVariant {
  if (alerts?.overdue) return 'overdue';
  if (alerts?.leonTransit) return 'special';
  switch (status) {
    case 'IN_PROCESS':
      return 'process';
    case 'DELIVERED':
      return 'delivered';
    case 'PARTIAL_DELIVERY':
      return 'partial';
    case 'READY':
      return 'ready';
    default:
      return 'received';
  }
}

export const STATUS_STYLES: Record<StatusVariant, { bg: string; text: string }> = {
  received: { bg: '#f0f0ee', text: '#555555' },
  process: { bg: '#FAEEDA', text: '#854F0B' },
  ready: { bg: '#EAF3DE', text: '#3B6D11' },
  delivered: { bg: '#EAF3DE', text: '#3B6D11' },
  partial: { bg: '#EEEDFE', text: '#3C3489' },
  special: { bg: '#E6F1FB', text: '#185FA5' },
  overdue: { bg: '#FCEBEB', text: '#A32D2D' },
};

export function formatMoney(n: number | string) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(n));
}

export function formatDate(d: string) {
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function dayLabel(day: string) {
  const map: Record<string, string> = {
    MONDAY: 'Lunes',
    TUESDAY: 'Martes',
    WEDNESDAY: 'Miércoles',
    THURSDAY: 'Jueves',
    FRIDAY: 'Viernes',
    SATURDAY: 'Sábado',
    SUNDAY: 'Domingo',
  };
  return map[day] ?? day;
}

export function categoryLabel(cat: string) {
  const map: Record<string, string> = {
    TINTORERIA: 'Tintorería',
    ROPA_CAMA: 'Ropa de cama',
    CORTINAS: 'Cortinas',
    ACCESORIOS: 'Accesorios',
  };
  return map[cat] ?? cat;
}

export const INCIDENT_TYPE_LABELS: Record<string, string> = {
  DAMAGE: 'Daño',
  LOSS: 'Pérdida',
  STAIN: 'Mancha',
  PROCESS_ERROR: 'Error de proceso',
  OTHER: 'Otro',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  SPEI: 'SPEI',
  CARD: 'Tarjeta',
  OTHER: 'Otro',
};

export function fridayOfWeek(d = new Date()): string {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day <= 5 ? 5 - day : 5 - day + 7;
  date.setDate(date.getDate() + diff);
  return date.toISOString().slice(0, 10);
}
