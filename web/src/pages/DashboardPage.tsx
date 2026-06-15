import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { formatDate, formatMoney } from '../lib/status';
import type { DashboardData } from '../lib/types';

export function DashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<DashboardData>('/dashboard', {}, token)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [token]);

  if (error) return <p className="text-status-overdue-text">{error}</p>;
  if (!data) return <p className="text-ink/50">Cargando dashboard…</p>;

  const revenueDelta = data.currentMonthRevenue - data.previousMonthRevenue;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
        <p className="text-sm text-ink/50">Resumen de operación hoy</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Órdenes activas" value={String(data.activeOrdersToday)} />
        <StatCard
          label="Vencidas"
          value={String(data.overdueCount)}
          alert={data.overdueCount > 0}
        />
        <StatCard label="Vencen pronto" value={String(data.dueSoonCount)} />
        <StatCard
          label="Por cobrar"
          value={formatMoney(data.totalReceivable)}
          highlight
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-semibold text-ink">Ingresos del mes</h2>
          <p className="text-3xl font-bold text-brand">{formatMoney(data.currentMonthRevenue)}</p>
          <p className={`mt-1 text-sm ${revenueDelta >= 0 ? 'text-status-delivered-text' : 'text-status-overdue-text'}`}>
            {revenueDelta >= 0 ? '+' : ''}
            {formatMoney(revenueDelta)} vs mes anterior
          </p>
        </div>
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-ink">Incidencias abiertas</h2>
            {data.openIncidents > 0 && (
              <Link to="/incidencias" className="text-xs font-medium text-brand hover:underline">
                Ver todas →
              </Link>
            )}
          </div>
          <p className="text-3xl font-bold text-ink">{data.openIncidents}</p>
        </div>
      </div>

      {data.overdueOrders.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-semibold text-status-overdue-text">Órdenes vencidas</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-canvas text-left text-ink/50">
              <tr>
                <th className="px-5 py-3 font-medium">Folio</th>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Prometida</th>
              </tr>
            </thead>
            <tbody>
              {data.overdueOrders.map((o) => (
                <tr key={o.id} className="border-t border-black/[0.06]">
                  <td className="px-5 py-3">
                    <Link to={`/ordenes/${o.id}`} className="font-medium text-brand hover:underline">
                      {o.folio}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{o.clientName}</td>
                  <td className="px-5 py-3">{formatDate(o.promisedDeliveryDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.leonTransit.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-semibold text-status-special-text">En tránsito planta León</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-canvas text-left text-ink/50">
              <tr>
                <th className="px-5 py-3 font-medium">Etiqueta</th>
                <th className="px-5 py-3 font-medium">Prenda</th>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Regreso est.</th>
              </tr>
            </thead>
            <tbody>
              {data.leonTransit.map((g, i) => (
                <tr key={i} className="border-t border-black/[0.06]">
                  <td className="px-5 py-3 font-mono">{g.tagNumber}</td>
                  <td className="px-5 py-3">{g.priceItem.name}</td>
                  <td className="px-5 py-3">{g.order.client.name}</td>
                  <td className="px-5 py-3">{formatDate(g.estimatedReturnDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  alert,
  highlight,
}: {
  label: string;
  value: string;
  alert?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="card p-5">
      <p className="text-sm text-ink/50">{label}</p>
      <p
        className={`mt-1 text-2xl font-bold ${
          alert ? 'text-status-overdue-text' : highlight ? 'text-brand' : 'text-ink'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
