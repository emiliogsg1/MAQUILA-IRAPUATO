import { FormEvent, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api, ApiError } from '../lib/api';

export function ProfilePage() {
  const { token, user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('La nueva contraseña y la confirmación no coinciden');
      return;
    }

    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      await api(
        '/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        token,
      );
      setSuccess('Contraseña actualizada correctamente');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar la contraseña');
    } finally {
      setLoading(false);
    }
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Mi perfil</h1>
        <p className="text-sm text-ink/50">Actualiza tu contraseña de acceso</p>
      </div>

      <div className="card p-6">
        <p className="text-sm font-medium text-ink">{user.name}</p>
        <p className="text-sm text-ink/50">{user.email}</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <h2 className="font-semibold text-ink">Cambiar contraseña</h2>

        {error && (
          <p className="rounded-lg bg-status-overdue-bg px-4 py-2 text-sm text-status-overdue-text">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-lg bg-status-delivered-bg px-4 py-2 text-sm text-status-delivered-text">
            {success}
          </p>
        )}

        <div>
          <label className="label" htmlFor="currentPassword">Contraseña actual</label>
          <input
            id="currentPassword"
            type="password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        <div>
          <label className="label" htmlFor="newPassword">Nueva contraseña</label>
          <input
            id="newPassword"
            type="password"
            className="input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="label" htmlFor="confirmPassword">Confirmar nueva contraseña</label>
          <input
            id="confirmPassword"
            type="password"
            className="input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </div>
  );
}
