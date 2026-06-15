import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { INCIDENT_TYPE_LABELS, formatDate } from '../lib/status';
import type { Incident } from '../lib/types';

export function IncidentsPage() {
  const { token } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [filter, setFilter] = useState<'OPEN' | 'RESOLVED' | 'ALL'>('OPEN');
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  function load() {
    api<Incident[]>('/incidents', {}, token).then(setIncidents);
  }

  useEffect(() => {
    load();
  }, [token]);

  const filtered =
    filter === 'ALL' ? incidents : incidents.filter((i) => i.status === filter);

  async function handleResolve(e: FormEvent, id: string) {
    e.preventDefault();
    await api(`/incidents/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolutionNotes }),
    }, token);
    setResolving(null);
    setResolutionNotes('');
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Incidencias</h1>
        <p className="text-sm text-ink/50">
          {incidents.filter((i) => i.status === 'OPEN').length} abiertas
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['OPEN', 'RESOLVED', 'ALL'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              filter === f ? 'bg-brand text-white' : 'bg-white text-ink/60 border border-black/10'
            }`}
          >
            {f === 'OPEN' ? 'Abiertas' : f === 'RESOLVED' ? 'Resueltas' : 'Todas'}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="text-sm text-ink/50">No hay incidencias con este filtro</p>
        )}
        {filtered.map((inc) => (
          <div key={inc.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      inc.status === 'OPEN'
                        ? 'bg-status-overdue-bg text-status-overdue-text'
                        : 'bg-status-delivered-bg text-status-delivered-text'
                    }`}
                  >
                    {inc.status === 'OPEN' ? 'Abierta' : 'Resuelta'}
                  </span>
                  <span className="text-sm font-medium text-ink/60">
                    {INCIDENT_TYPE_LABELS[inc.type]}
                  </span>
                </div>
                <p className="mt-2 font-mono text-sm">Etiqueta #{inc.tagNumber}</p>
                <p className="mt-1 text-sm text-ink">{inc.description}</p>
                <p className="mt-2 text-xs text-ink/40">
                  {inc.order?.folio && (
                    <Link to={`/ordenes/${inc.orderId}`} className="text-brand hover:underline">
                      {inc.order.folio}
                    </Link>
                  )}
                  {inc.reportedBy && ` · ${inc.reportedBy.name}`}
                  {' · '}
                  {formatDate(inc.createdAt)}
                </p>
                {inc.resolutionNotes && (
                  <p className="mt-2 text-sm text-status-delivered-text">
                    Resolución: {inc.resolutionNotes}
                  </p>
                )}
              </div>
              {inc.status === 'OPEN' && (
                <button
                  className="btn-secondary text-xs"
                  onClick={() => setResolving(resolving === inc.id ? null : inc.id)}
                >
                  Resolver
                </button>
              )}
            </div>
            {resolving === inc.id && (
              <form onSubmit={(e) => handleResolve(e, inc.id)} className="mt-4 space-y-3 border-t border-black/[0.06] pt-4">
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Notas de resolución…"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                />
                <button type="submit" className="btn-primary text-xs">Confirmar resolución</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
