import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { formatMoney } from '../lib/status';
import type { Client, PriceItem } from '../lib/types';

interface GarmentRow {
  priceItemId: string;
  tagNumber: string;
  quantity: number;
  estimatedReturnDate: string;
}

export function NewOrderPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [clientId, setClientId] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [promisedDate, setPromisedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<GarmentRow[]>([
    { priceItemId: '', tagNumber: '', quantity: 1, estimatedReturnDate: '' },
  ]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      api<Client[]>('/clients', {}, token),
      api<PriceItem[]>('/prices', {}, token),
    ]).then(([c, p]) => {
      setClients(c);
      setPrices(p);
    });
  }, [token]);

  function addRow() {
    setRows([...rows, { priceItemId: '', tagNumber: '', quantity: 1, estimatedReturnDate: '' }]);
  }

  function removeRow(i: number) {
    if (rows.length <= 1) return;
    setRows(rows.filter((_, idx) => idx !== i));
  }

  function updateRow(i: number, patch: Partial<GarmentRow>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  const selectedPrice = (id: string) => prices.find((p) => p.id === id);
  const lineTotal = rows.reduce((sum, r) => {
    const p = selectedPrice(r.priceItemId);
    return sum + (p ? Number(p.price) * r.quantity : 0);
  }, 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const order = await api<{ id: string }>(
        '/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            clientId,
            entryDate,
            promisedDeliveryDate: promisedDate,
            notes: notes || undefined,
            garments: rows.map((r) => ({
              priceItemId: r.priceItemId,
              tagNumber: r.tagNumber,
              quantity: r.quantity,
              estimatedReturnDate: r.estimatedReturnDate || undefined,
            })),
          }),
        },
        token,
      );
      navigate(`/ordenes/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Nueva entrada</h1>
        <p className="text-sm text-ink/50">Registro de recolección prenda por prenda</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Cliente</label>
            <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
              <option value="">Seleccionar…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Fecha de entrada</label>
            <input type="date" className="input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
          </div>
          <div>
            <label className="label">Fecha prometida de entrega</label>
            <input type="date" className="input" value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Notas</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Prendas</h2>
            <button type="button" onClick={addRow} className="btn-secondary text-xs">
              + Agregar prenda
            </button>
          </div>

          <div className="space-y-4">
            {rows.map((row, i) => {
              const price = selectedPrice(row.priceItemId);
              return (
                <div key={i} className="rounded-lg border border-black/[0.06] bg-canvas/50 p-4">
                  <div className="mb-2 flex justify-end">
                    {rows.length > 1 && (
                      <button type="button" onClick={() => removeRow(i)} className="text-xs text-ink/40 hover:text-status-overdue-text">
                        Eliminar
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="label">Tipo de prenda</label>
                      <select
                        className="input"
                        value={row.priceItemId}
                        onChange={(e) => updateRow(i, { priceItemId: e.target.value })}
                        required
                      >
                        <option value="">Seleccionar…</option>
                        {prices.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.specification ? ` — ${p.specification}` : ''} (${Number(p.price).toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Nº etiqueta</label>
                      <input
                        className="input font-mono"
                        value={row.tagNumber}
                        onChange={(e) => updateRow(i, { tagNumber: e.target.value })}
                        required
                        placeholder="ej. 1042"
                      />
                    </div>
                    <div>
                      <label className="label">Cantidad</label>
                      <input
                        type="number"
                        min={1}
                        className="input"
                        value={row.quantity}
                        onChange={(e) => updateRow(i, { quantity: Number(e.target.value) })}
                        required
                      />
                    </div>
                    {price?.requiresLeonPlant && (
                      <div className="sm:col-span-2">
                        <label className="label text-status-special-text">
                          Fecha est. regreso planta León *
                        </label>
                        <input
                          type="date"
                          className="input"
                          value={row.estimatedReturnDate}
                          onChange={(e) => updateRow(i, { estimatedReturnDate: e.target.value })}
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-black/[0.08] pt-4">
            <span className="font-medium text-ink/60">Total calculado</span>
            <span className="text-2xl font-bold text-brand">
              {formatMoney(lineTotal)}
            </span>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-status-overdue-bg px-4 py-2 text-sm text-status-overdue-text">{error}</p>
        )}

        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={loading}>
          {loading ? 'Guardando…' : 'Registrar entrada'}
        </button>
      </form>
    </div>
  );
}
