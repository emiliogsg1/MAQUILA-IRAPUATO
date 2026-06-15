import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import {
  INCIDENT_TYPE_LABELS,
  STATUS_LABELS,
  formatDate,
  formatMoney,
} from '../lib/status';
import type { IncidentType, Order, OrderStatus } from '../lib/types';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [checklist, setChecklist] = useState<Record<string, 'DELIVERED' | 'MISSING'>>({});
  const [onTime, setOnTime] = useState(true);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incTag, setIncTag] = useState('');
  const [incGarmentId, setIncGarmentId] = useState('');
  const [incType, setIncType] = useState<IncidentType>('DAMAGE');
  const [incDesc, setIncDesc] = useState('');

  function load() {
    api<Order>(`/orders/${id}`, {}, token).then((o) => {
      setOrder(o);
      const init: Record<string, 'DELIVERED' | 'MISSING'> = {};
      o.garments.forEach((g) => {
        if (g.deliveryStatus === 'DELIVERED') init[g.id] = 'DELIVERED';
        else if (g.deliveryStatus === 'MISSING') init[g.id] = 'MISSING';
      });
      setChecklist(init);
    });
  }

  useEffect(() => {
    load();
  }, [id, token]);

  async function updateStatus(status: OrderStatus) {
    await api(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
    load();
  }

  async function submitDelivery() {
    if (!order) return;
    const items = order.garments.map((g) => ({
      garmentId: g.id,
      status: checklist[g.id] as 'DELIVERED' | 'MISSING',
    }));
    if (items.some((i) => !i.status)) {
      setMsg('Marca cada prenda como entregada o faltante');
      return;
    }
    await api(
      '/deliveries',
      {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.id,
          checklist: items,
          onTime,
          notes: deliveryNotes || undefined,
        }),
      },
      token,
    );
    setMsg('Entrega registrada');
    load();
  }

  async function submitIncident(e: FormEvent) {
    e.preventDefault();
    if (!order) return;
    await api(
      '/incidents',
      {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.id,
          garmentId: incGarmentId || undefined,
          tagNumber: incTag,
          type: incType,
          description: incDesc,
        }),
      },
      token,
    );
    setShowIncidentForm(false);
    setIncDesc('');
    setMsg('Incidencia reportada');
    load();
  }

  if (!order) return <p className="text-ink/50">Cargando…</p>;

  const canOperate = user?.role === 'OWNER' || user?.role === 'EMPLOYEE';
  const backTo = user?.role === 'CLIENT' ? '/mis-ordenes' : '/ordenes';
  const canDeliver = order.status !== 'DELIVERED';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to={backTo} className="text-sm text-ink/50 hover:text-brand">
        ← Volver
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold">{order.folio}</h1>
              <StatusBadge status={order.status} alerts={order.alerts} />
            </div>
            <p className="mt-2 text-sm text-ink/50">{order.client.name}</p>
            <p className="text-sm text-ink/50">
              Entrada {formatDate(order.entryDate)} · Prometida {formatDate(order.promisedDeliveryDate)}
            </p>
            {order.notes && (
              <p className="mt-2 text-sm text-ink/60">Notas: {order.notes}</p>
            )}
          </div>
          <p className="text-2xl font-bold text-brand">{formatMoney(order.total)}</p>
        </div>

        {canOperate && canDeliver && (
          <div className="mt-4 flex flex-wrap gap-2">
            {(['RECEIVED', 'IN_PROCESS', 'READY'] as OrderStatus[]).map((s) => (
              <button key={s} onClick={() => updateStatus(s)} className="btn-secondary text-xs">
                → {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-black/[0.08] px-5 py-4">
          <h2 className="font-semibold">Prendas ({order.garments.length})</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-canvas text-left text-ink/50">
            <tr>
              <th className="px-5 py-3 font-medium">Etiqueta</th>
              <th className="px-5 py-3 font-medium">Prenda</th>
              <th className="px-5 py-3 font-medium text-right">Precio</th>
              {canOperate && canDeliver && (
                <th className="px-5 py-3 font-medium">Entrega</th>
              )}
            </tr>
          </thead>
          <tbody>
            {order.garments.map((g) => (
              <tr key={g.id} className="border-t border-black/[0.06]">
                <td className="px-5 py-3 font-mono font-medium">{g.tagNumber}</td>
                <td className="px-5 py-3">
                  {g.priceItem.name}
                  {g.priceItem.specification && (
                    <span className="text-ink/40"> · {g.priceItem.specification}</span>
                  )}
                  {g.requiresLeonPlant && g.estimatedReturnDate && (
                    <p className="text-xs text-status-special-text">
                      León: {formatDate(g.estimatedReturnDate)}
                    </p>
                  )}
                </td>
                <td className="px-5 py-3 text-right">{formatMoney(g.lineTotal)}</td>
                {canOperate && canDeliver && (
                  <td className="px-5 py-3">
                    {g.deliveryStatus === 'DELIVERED' ? (
                      <span className="text-xs text-status-delivered-text">✓ Entregada</span>
                    ) : g.deliveryStatus === 'MISSING' ? (
                      <span className="text-xs text-status-overdue-text">Faltante</span>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setChecklist({ ...checklist, [g.id]: 'DELIVERED' })}
                          className={`rounded px-2 py-0.5 text-xs ${checklist[g.id] === 'DELIVERED' ? 'bg-status-delivered-bg text-status-delivered-text' : 'bg-canvas'}`}
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => setChecklist({ ...checklist, [g.id]: 'MISSING' })}
                          className={`rounded px-2 py-0.5 text-xs ${checklist[g.id] === 'MISSING' ? 'bg-status-overdue-bg text-status-overdue-text' : 'bg-canvas'}`}
                        >
                          Falta
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canOperate && canDeliver && (
        <div className="card space-y-4 p-6">
          <h2 className="font-semibold">Checklist de entrega</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onTime} onChange={(e) => setOnTime(e.target.checked)} />
            Entrega a tiempo según horario del cliente
          </label>
          <div>
            <label className="label">Notas de entrega</label>
            <input className="input" value={deliveryNotes} onChange={(e) => setDeliveryNotes(e.target.value)} />
          </div>
          <button onClick={submitDelivery} className="btn-primary">
            Confirmar entrega
          </button>
        </div>
      )}

      {canOperate && (
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Incidencias</h2>
            <button className="btn-secondary text-xs" onClick={() => setShowIncidentForm(!showIncidentForm)}>
              {showIncidentForm ? 'Cancelar' : '+ Reportar'}
            </button>
          </div>
          {showIncidentForm && (
            <form onSubmit={submitIncident} className="mt-4 space-y-3 border-t border-black/[0.06] pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Prenda</label>
                  <select
                    className="input"
                    value={incGarmentId}
                    onChange={(e) => {
                      const g = order.garments.find((x) => x.id === e.target.value);
                      setIncGarmentId(e.target.value);
                      if (g) setIncTag(g.tagNumber);
                    }}
                    required
                  >
                    <option value="">Seleccionar…</option>
                    {order.garments.map((g) => (
                      <option key={g.id} value={g.id}>
                        #{g.tagNumber} — {g.priceItem.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Tipo</label>
                  <select className="input" value={incType} onChange={(e) => setIncType(e.target.value as IncidentType)}>
                    {Object.entries(INCIDENT_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea className="input" rows={2} value={incDesc} onChange={(e) => setIncDesc(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary text-xs">Reportar incidencia</button>
            </form>
          )}
          {order.incidents && order.incidents.length > 0 && (
            <ul className="mt-4 space-y-2">
              {order.incidents.map((inc) => (
                <li key={inc.id} className="rounded-lg bg-canvas p-3 text-sm">
                  <span className={`rounded px-1.5 py-0.5 text-xs ${inc.status === 'OPEN' ? 'bg-status-overdue-bg text-status-overdue-text' : 'bg-status-delivered-bg text-status-delivered-text'}`}>
                    {inc.status === 'OPEN' ? 'Abierta' : 'Resuelta'}
                  </span>
                  <span className="ml-2 font-mono">#{inc.tagNumber}</span>
                  <span className="ml-2 text-ink/50">{INCIDENT_TYPE_LABELS[inc.type]}</span>
                  <p className="mt-1 text-ink/70">{inc.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {order.deliveries && order.deliveries.length > 0 && (
        <div className="card p-6">
          <h2 className="mb-3 font-semibold">Historial de entregas</h2>
          <ul className="space-y-2 text-sm">
            {order.deliveries.map((d) => (
              <li key={d.id} className="flex justify-between border-b border-black/[0.06] py-2 last:border-0">
                <span>
                  {formatDate(d.deliveredAt)}
                  {d.deliveredBy && ` · ${d.deliveredBy.name}`}
                  {d.onTime ? ' · A tiempo' : ' · Tarde'}
                  {d.notes && ` · ${d.notes}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {msg && <p className="text-sm text-ink/60">{msg}</p>}
    </div>
  );
}
