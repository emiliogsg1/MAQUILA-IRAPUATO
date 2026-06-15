import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('owner@oneprice.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    const dest =
      user.role === 'CLIENT' ? '/mis-ordenes' : user.role === 'EMPLOYEE' ? '/ordenes' : '/dashboard';
    return <Navigate to={dest} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedIn = await login(email, password);
      const dest =
        loggedIn.role === 'CLIENT'
          ? '/mis-ordenes'
          : loggedIn.role === 'EMPLOYEE'
            ? '/ordenes'
            : '/dashboard';
      navigate(dest);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="card w-full max-w-md p-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
            OP
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink">One Price Cleaners</h1>
            <p className="text-sm text-ink/50">Maquilador · Irapuato</p>
          </div>
        </div>

        <h2 className="mb-1 text-lg font-semibold">Iniciar sesión</h2>
        <p className="mb-6 text-sm text-ink/50">Ingresa tus credenciales para continuar</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">
              Correo
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="rounded-lg bg-status-overdue-bg px-3 py-2 text-sm text-status-overdue-text">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink/40">
          Demo: owner@oneprice.local / cambiar123
        </p>
      </div>
    </div>
  );
}
