import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { PAYMENT_METHOD_LABELS, formatDate, formatMoney, fridayOfWeek } from '../lib/status';
import type { Payment, PaymentMethod, WeeklyAccount } from '../lib/types';

interface Balance {
  clientId: string;
  clientName: string;
  totalDelivered: number;
  totalPaid: number;
  balance: number;
}

export function AccountPage() {
  const { token, user } = useAuth();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [total, setTotal] = useState(0);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [weekly, setWeekly] = useState<WeeklyAccount | null>(null);
  const [weekEnding, setWeekEnding] = useState(fridayOfWeek());
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payClientId, setPayClientId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('TRANSFER');
  const [payReference, setPayReference] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [msg, setMsg] = useState('');

  function loadBalances() {
    api<{ clients: Balance[]; totalReceivable: number }>('/account/balances', {}, token).then(
      (d) => {
        setBalances(d.clients);
        setTotal(d.totalReceivable);
      },
    );
  }

  function loadPayments() {
    api<Payment[]>('/payments', {}, token).then(setPayments);
  }

  useEffect(() => {
    if (user?.role === 'OWNER') {
      loadBalances();
      loadPayments();
    }
  }, [token, user]);

  useEffect(() => {
    if (!selectedClient) {
      setWeekly(null);
      return;
    }
    api<WeeklyAccount>(
      `/account/weekly?clientId=${selectedClient}&weekEnding=${weekEnding}`,
      {},
      token,
    ).then(setWeekly);
  }, [selectedClient, weekEnding, token]);

  async function handlePayment(e: FormEvent) {
    e.preventDefault();
    setMsg('');
    await api(
      '/payments',
      {
        method: 'POST',
        body: JSON.stringify({
          clientId: payClientId,
          amount: Number(payAmount),
          method: payMethod,
          reference: payReference || undefined,
          weekEndingDate: weekEnding,
          notes: payNotes || undefined,
        }),
      },
      token,
    );
    setShowPaymentForm(false);
    setPayAmount('');
    setPayReference('');
    setPayNotes('');
    setMsg('Pago registrado');
    loadBalances();
    loadPayments();
    if (selectedClient) {
      api<WeeklyAccount>(
        `/account/weekly?clientId=${selectedClient}&weekEnding=${weekEnding}`,
        {},
        token,
      ).then(setWeekly);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Cobros</h1>
          <p className="text-sm text-ink/50">Cortes semanales · cierran los viernes</p>
        </div>
        <button className="btn-primary" onClick={() => setShowPaymentForm(!showPaymentForm)}>
          {showPaymentForm ? 'Cancelar' : '+ Registrar pago'}
        </button>
      </div>

      {msg && (
        <p className="rounded-lg bg-status-delivered-bg px-4 py-2 text-sm text-status-delivered-text">
          {msg}
        </p>
      )}

      {showPaymentForm && (
        <form onSubmit={handlePayment} className="card space-y-4 p-6">
          <h2 className="font-semibold">Nuevo pago</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Cliente</label>
              <select
                className="input"
                value={payClientId}
                onChange={(e) => setPayClientId(e.target.value)}
                required
              >
                <option value="">Seleccionar…</option>
                {balances.map((b) => (
                  <option key={b.clientId} value={b.clientId}>
                    {b.clientName} (saldo {formatMoney(b.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Monto</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className="input"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Método</label>
              <select
                className="input"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Referencia</label>
              <input className="input" value={payReference} onChange={(e) => setPayReference(e.target.value)} />
            </div>
            <div>
              <label className="label">Notas</label>
              <input className="input" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn-primary">Guardar pago</button>
        </form>
      )}

      <div className="card p-6">
        <p className="text-sm text-ink/50">Total por cobrar</p>
        <p className="text-3xl font-bold text-brand">{formatMoney(total)}</p>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-left text-ink/50">
            <tr>
              <th className="px-5 py-3 font-medium">Cliente</th>
              <th className="px-5 py-3 font-medium text-right">Entregado</th>
              <th className="px-5 py-3 font-medium text-right">Pagado</th>
              <th className="px-5 py-3 font-medium text-right">Saldo</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {balances.map((b) => (
              <tr key={b.clientId} className="border-t border-black/[0.06]">
                <td className="px-5 py-3 font-medium">{b.clientName}</td>
                <td className="px-5 py-3 text-right">{formatMoney(b.totalDelivered)}</td>
                <td className="px-5 py-3 text-right">{formatMoney(b.totalPaid)}</td>
                <td
                  className={`px-5 py-3 text-right font-semibold ${b.balance > 0 ? 'text-status-overdue-text' : 'text-status-delivered-text'}`}
                >
                  {formatMoney(b.balance)}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    className="text-xs font-medium text-brand hover:underline"
                    onClick={() => setSelectedClient(selectedClient === b.clientId ? null : b.clientId)}
                  >
                    {selectedClient === b.clientId ? 'Ocultar' : 'Ver corte'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedClient && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Corte semanal — {weekly?.clientName}</h2>
            <input
              type="date"
              className="input w-auto"
              value={weekEnding}
              onChange={(e) => setWeekEnding(e.target.value)}
            />
          </div>
          {weekly && (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-ink/50">Entregado</p>
                  <p className="font-bold">{formatMoney(weekly.totalDelivered)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink/50">Pagado</p>
                  <p className="font-bold text-status-delivered-text">{formatMoney(weekly.totalPaid)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink/50">Saldo semana</p>
                  <p className="font-bold">{formatMoney(weekly.weekBalance)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink/50">Saldo total</p>
                  <p className="font-bold text-status-overdue-text">{formatMoney(weekly.lifetimeBalance)}</p>
                </div>
              </div>
              {weekly.deliveredOrders.map((o) => (
                <div key={o.folio} className="rounded-lg border border-black/[0.06] p-4">
                  <div className="flex justify-between font-medium">
                    <span>{o.folio}</span>
                    <span>{formatMoney(o.total)}</span>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm text-ink/60">
                    {o.garments.map((g, i) => (
                      <li key={i} className="flex justify-between">
                        <span>#{g.tagNumber} {g.name}</span>
                        <span>{formatMoney(g.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {payments.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-semibold">Pagos recientes</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-canvas text-left text-ink/50">
              <tr>
                <th className="px-5 py-3 font-medium">Fecha</th>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Método</th>
                <th className="px-5 py-3 font-medium text-right">Monto</th>
              </tr>
            </thead>
            <tbody>
              {payments.slice(0, 20).map((p) => (
                <tr key={p.id} className="border-t border-black/[0.06]">
                  <td className="px-5 py-3">{formatDate(p.paidAt)}</td>
                  <td className="px-5 py-3">{p.client?.name}</td>
                  <td className="px-5 py-3">{PAYMENT_METHOD_LABELS[p.method] ?? p.method}</td>
                  <td className="px-5 py-3 text-right font-medium text-status-delivered-text">
                    {formatMoney(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
