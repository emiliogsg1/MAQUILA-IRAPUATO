import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate, formatMoney } from '../lib/status';
import type { Order } from '../lib/types';

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'RECEIVED', label: 'Recibido' },
  { value: 'IN_PROCESS', label: 'En proceso' },
  { value: 'READY', label: 'Listo' },
  { value: 'PARTIAL_DELIVERY', label: 'Entrega parcial' },
  { value: 'DELIVERED', label: 'Entregada' },
];

export function OrdersPage() {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const q = status ? `?status=${status}` : '';
    api<Order[]>(`/orders${q}`, {}, token).then(setOrders);
  }, [token, status]);

  const basePath = user?.role === 'CLIENT' ? '/mis-ordenes' : '/ordenes';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {user?.role === 'CLIENT' ? 'Mis órdenes' : 'Órdenes'}
          </h1>
          <p className="text-sm text-ink/50">{orders.length} órdenes</p>
        </div>
        {user?.role !== 'CLIENT' && (
          <Link to="/ordenes/nueva" className="btn-primary">
            + Nueva entrada
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatus(f.value)}
            className={`rounded-full px-3 py-1 text-sm font-medium transition ${
              status === f.value
                ? 'bg-brand text-white'
                : 'border border-black/10 bg-white text-ink/60 hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {orders.map((order) => (
          <Link
            key={order.id}
            to={`${basePath}/${order.id}`}
            className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-ink">{order.folio}</span>
                <StatusBadge status={order.status} alerts={order.alerts} />
              </div>
              <p className="mt-1 text-sm text-ink/50">
                {order.client.name} · Entrada {formatDate(order.entryDate)} · Prometida{' '}
                {formatDate(order.promisedDeliveryDate)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-ink">{formatMoney(order.total)}</p>
              <p className="text-xs text-ink/40">{order.garments.length} prendas</p>
            </div>
          </Link>
        ))}
        {orders.length === 0 && (
          <p className="py-12 text-center text-ink/40">No hay órdenes con este filtro</p>
        )}
      </div>
    </div>
  );
}
