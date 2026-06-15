import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { PAYMENT_METHOD_LABELS, formatDate, formatMoney, fridayOfWeek } from '../lib/status';
import type { WeeklyAccount } from '../lib/types';

export function ClientAccountPage() {
  const { token, user } = useAuth();
  const [account, setAccount] = useState<WeeklyAccount | null>(null);
  const [weekEnding, setWeekEnding] = useState(fridayOfWeek());

  useEffect(() => {
    if (!user?.clientId) return;
    const q = `?clientId=${user.clientId}&weekEnding=${weekEnding}`;
    api<WeeklyAccount>(`/account/weekly${q}`, {}, token).then(setAccount);
  }, [token, user, weekEnding]);

  if (!account) return <p className="text-ink/50">Cargando cuenta…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Mi cuenta</h1>
          <p className="text-sm text-ink/50">
            Corte semana al {formatDate(account.weekEndingDate)}
          </p>
        </div>
        <input
          type="date"
          className="input w-auto"
          value={weekEnding}
          onChange={(e) => setWeekEnding(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card p-5">
          <p className="text-sm text-ink/50">Entregado esta semana</p>
          <p className="text-2xl font-bold text-ink">{formatMoney(account.totalDelivered)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-ink/50">Pagado esta semana</p>
          <p className="text-2xl font-bold text-status-delivered-text">{formatMoney(account.totalPaid)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-ink/50">Saldo semana</p>
          <p className="text-2xl font-bold text-ink">{formatMoney(account.weekBalance)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-ink/50">Saldo pendiente total</p>
          <p className="text-2xl font-bold text-status-overdue-text">
            {formatMoney(account.lifetimeBalance)}
          </p>
        </div>
      </div>

      {account.deliveredOrders.map((o) => (
        <div key={o.folio} className="card p-5">
          <div className="mb-3 flex justify-between">
            <span className="font-semibold">{o.folio}</span>
            <span className="font-bold">{formatMoney(o.total)}</span>
          </div>
          <ul className="space-y-1 text-sm text-ink/60">
            {o.garments.map((g, i) => (
              <li key={i} className="flex justify-between">
                <span>
                  #{g.tagNumber} {g.name}
                </span>
                <span>{formatMoney(g.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {account.payments.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Pagos registrados</h2>
          {account.payments.map((p, i) => (
            <div key={i} className="flex justify-between border-t border-black/[0.06] py-2 text-sm first:border-0">
              <span>
                {formatDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
                {p.reference && ` · ${p.reference}`}
              </span>
              <span className="font-medium text-status-delivered-text">{formatMoney(p.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
