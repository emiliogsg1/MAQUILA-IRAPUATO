import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import type { ImportResult } from '../lib/types';

const SAMPLE_CSV = `client_name,entry_date,promised_delivery_date,price_code,tag_number,quantity,notes
Lavandería El Fresco,2026-06-10,2026-06-14,TIN_CAMISA,2001,1,
Lavandería El Fresco,2026-06-10,2026-06-14,TIN_BLUSA,2002,1,`;

export function ImportPage() {
  const { token } = useAuth();
  const [csvContent, setCsvContent] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await api<ImportResult>(
        '/import/orders/csv',
        { method: 'POST', body: JSON.stringify({ csvContent }) },
        token,
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al importar');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Importar órdenes CSV</h1>
        <p className="text-sm text-ink/50">
          Carga masiva de entradas · agrupa por cliente y fecha
        </p>
      </div>

      <div className="card p-5 text-sm text-ink/60">
        <p className="font-medium text-ink">Columnas requeridas</p>
        <p className="mt-1 font-mono text-xs">
          client_name, entry_date, promised_delivery_date, price_code, tag_number, quantity
        </p>
        <p className="mt-2">Opcional: estimated_return_date, notes</p>
        <button
          type="button"
          className="mt-3 text-xs font-medium text-brand hover:underline"
          onClick={() => setCsvContent(SAMPLE_CSV)}
        >
          Usar plantilla de ejemplo
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="card p-5">
          <label className="label">Contenido CSV</label>
          <textarea
            className="input font-mono text-xs"
            rows={12}
            value={csvContent}
            onChange={(e) => setCsvContent(e.target.value)}
            placeholder="Pega aquí el CSV o usa la plantilla…"
            required
          />
        </div>

        {error && (
          <p className="rounded-lg bg-status-overdue-bg px-4 py-2 text-sm text-status-overdue-text">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Importando…' : 'Importar órdenes'}
        </button>
      </form>

      {result && (
        <div className="card p-5">
          <p className="font-semibold text-status-delivered-text">
            ✓ {result.importedOrders} orden(es) importada(s)
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {result.orders.map((o) => (
              <li key={o.folio} className="flex justify-between">
                <span className="font-mono">{o.folio}</span>
                <span className="text-ink/50">{o.garmentCount} prendas</span>
              </li>
            ))}
          </ul>
          <Link to="/ordenes" className="mt-4 inline-block text-sm font-medium text-brand hover:underline">
            Ver órdenes →
          </Link>
        </div>
      )}
    </div>
  );
}
