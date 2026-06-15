import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { dayLabel } from '../lib/status';
import type { Client } from '../lib/types';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const DEFAULT_SCHEDULES: Record<string, string> = {
  MONDAY: '14:30',
  TUESDAY: '14:30',
  WEDNESDAY: '14:30',
  THURSDAY: '14:30',
  FRIDAY: '14:30',
};

export function ClientsPage() {
  const { token } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [portalClientId, setPortalClientId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Semanal - viernes');
  const [schedules, setSchedules] = useState<Record<string, string>>({ ...DEFAULT_SCHEDULES });
  const [portalName, setPortalName] = useState('');
  const [portalEmail, setPortalEmail] = useState('');
  const [portalPassword, setPortalPassword] = useState('cambiar123');
  const [msg, setMsg] = useState('');

  function load() {
    api<Client[]>('/clients', {}, token).then(setClients);
  }

  useEffect(() => {
    load();
  }, [token]);

  function resetForm() {
    setName('');
    setContactName('');
    setPhone('');
    setEmail('');
    setPaymentMethod('Semanal - viernes');
    setSchedules({ ...DEFAULT_SCHEDULES });
    setEditingId(null);
    setShowForm(false);
  }

  function startEdit(c: Client) {
    setEditingId(c.id);
    setName(c.name);
    setContactName(c.contactName ?? '');
    setPhone(c.phone ?? '');
    setEmail(c.email ?? '');
    setPaymentMethod(c.paymentMethod ?? 'Semanal - viernes');
    const sch: Record<string, string> = {};
    c.deliverySchedules?.forEach((s) => { sch[s.dayOfWeek] = s.deliveryTime; });
    setSchedules(sch);
    setShowForm(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const body = {
      name,
      contactName: contactName || undefined,
      phone: phone || undefined,
      email: email || undefined,
      paymentMethod,
      deliverySchedules: Object.entries(schedules)
        .filter(([, time]) => time)
        .map(([dayOfWeek, deliveryTime]) => ({ dayOfWeek, deliveryTime })),
    };
    if (editingId) {
      await api(`/clients/${editingId}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
    } else {
      await api('/clients', { method: 'POST', body: JSON.stringify(body) }, token);
    }
    resetForm();
    load();
  }

  async function handlePortalUser(e: FormEvent) {
    e.preventDefault();
    if (!portalClientId) return;
    await api(
      `/clients/${portalClientId}/portal-user`,
      {
        method: 'POST',
        body: JSON.stringify({ name: portalName, email: portalEmail, password: portalPassword }),
      },
      token,
    );
    setPortalClientId(null);
    setMsg('Usuario portal creado');
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Clientes maquiladores</h1>
          <p className="text-sm text-ink/50">{clients.length} clientes registrados</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
        >
          {showForm ? 'Cancelar' : '+ Nuevo cliente'}
        </button>
      </div>

      {msg && (
        <p className="rounded-lg bg-status-delivered-bg px-4 py-2 text-sm text-status-delivered-text">{msg}</p>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="card space-y-4 p-6">
          <h2 className="font-semibold">{editingId ? 'Editar cliente' : 'Nuevo cliente'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Nombre</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="label">Contacto</label>
              <input className="input" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Forma de pago</label>
              <input className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} />
            </div>
          </div>
          <div>
            <p className="label mb-2">Horario de entrega</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {DAYS.map((day) => (
                <div key={day} className="flex items-center gap-2">
                  <span className="w-24 text-sm text-ink/60">{dayLabel(day)}</span>
                  <input
                    className="input"
                    type="time"
                    value={schedules[day] ?? ''}
                    onChange={(e) => setSchedules({ ...schedules, [day]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>
          <button type="submit" className="btn-primary">
            {editingId ? 'Actualizar' : 'Guardar cliente'}
          </button>
        </form>
      )}

      {portalClientId && (
        <form onSubmit={handlePortalUser} className="card space-y-4 p-6">
          <h2 className="font-semibold">Crear usuario portal</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Nombre</label>
              <input className="input" value={portalName} onChange={(e) => setPortalName(e.target.value)} required />
            </div>
            <div>
              <label className="label">Email login</label>
              <input type="email" className="input" value={portalEmail} onChange={(e) => setPortalEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label">Contraseña</label>
              <input className="input" value={portalPassword} onChange={(e) => setPortalPassword(e.target.value)} required />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Crear usuario</button>
            <button type="button" className="btn-secondary" onClick={() => setPortalClientId(null)}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {clients.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-ink">{c.name}</h3>
              {c._count && (
                <span className="rounded bg-canvas px-2 py-0.5 text-xs text-ink/50">
                  {c._count.orders} órdenes
                </span>
              )}
            </div>
            {c.contactName && <p className="mt-1 text-sm text-ink/60">{c.contactName}</p>}
            {c.phone && <p className="text-sm text-ink/50">{c.phone}</p>}
            {c.paymentMethod && (
              <p className="mt-2 text-xs text-ink/40">Cobro: {c.paymentMethod}</p>
            )}
            {c.deliverySchedules && c.deliverySchedules.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.deliverySchedules.map((s) => (
                  <span key={s.dayOfWeek} className="rounded-md bg-canvas px-2 py-0.5 text-xs text-ink/60">
                    {dayLabel(s.dayOfWeek)} {s.deliveryTime}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-3 border-t border-black/[0.06] pt-3">
              {c.portalUser ? (
                <p className="text-xs text-status-delivered-text">
                  Portal: {c.portalUser.email} {c.portalUser.active ? '' : '(inactivo)'}
                </p>
              ) : (
                <button
                  className="text-xs font-medium text-brand hover:underline"
                  onClick={() => {
                    setPortalClientId(c.id);
                    setPortalName(c.contactName ?? c.name);
                    setPortalEmail(c.email ?? `cliente@${c.name.toLowerCase().replace(/\s+/g, '')}.local`);
                  }}
                >
                  + Crear usuario portal
                </button>
              )}
            </div>
            <button
              className="mt-2 text-xs font-medium text-ink/50 hover:text-ink"
              onClick={() => startEdit(c)}
            >
              Editar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
