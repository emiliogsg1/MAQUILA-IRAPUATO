import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/types';

const NAV: Record<Role, Array<{ to: string; label: string }>> = {
  OWNER: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/clientes', label: 'Clientes' },
    { to: '/ordenes', label: 'Órdenes' },
    { to: '/ordenes/nueva', label: 'Nueva entrada' },
    { to: '/precios', label: 'Precios' },
    { to: '/incidencias', label: 'Incidencias' },
    { to: '/cuenta', label: 'Cobros' },
    { to: '/importar', label: 'Importar' },
  ],
  EMPLOYEE: [
    { to: '/ordenes', label: 'Órdenes' },
    { to: '/ordenes/nueva', label: 'Nueva entrada' },
    { to: '/precios', label: 'Precios' },
    { to: '/incidencias', label: 'Incidencias' },
  ],
  CLIENT: [
    { to: '/mis-ordenes', label: 'Mis órdenes' },
    { to: '/mi-cuenta', label: 'Mi cuenta' },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  OWNER: 'Dueño',
  EMPLOYEE: 'Operador',
  CLIENT: 'Cliente',
};

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = NAV[user.role];

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r border-black/[0.08] bg-white">
        <div className="border-b border-black/[0.08] px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
              OP
            </div>
            <div>
              <p className="text-sm font-bold text-ink">One Price</p>
              <p className="text-xs text-ink/50">Maquilador Irapuato</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/ordenes' || link.to === '/mis-ordenes'}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand/10 text-brand-dark'
                    : 'text-ink/70 hover:bg-black/[0.04] hover:text-ink'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-black/[0.08] p-4">
          <p className="truncate text-sm font-medium text-ink">{user.name}</p>
          <p className="text-xs text-ink/50">{ROLE_LABEL[user.role]}</p>
          <button
            onClick={() => navigate('/perfil')}
            className="mt-2 text-xs font-medium text-brand hover:underline"
          >
            Cambiar contraseña
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="mt-2 text-xs font-medium text-ink/50 hover:text-ink"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
