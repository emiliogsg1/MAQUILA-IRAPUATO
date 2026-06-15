# Despliegue en Render (opción unificada)

Un solo servicio: **API Express + frontend React** en la misma URL.  
Sin Vercel, sin CORS entre dominios, un solo panel.

```
https://one-price-maquila.onrender.com
├── /           → app React
├── /dashboard  → app React (SPA)
└── /api/v1/*   → API Express
```

---

## Opción 1 — Blueprint (más rápido)

1. Sube el repo a **GitHub** (ver pasos abajo si aún no lo tienes).
2. Entra en [dashboard.render.com/blueprints](https://dashboard.render.com/blueprints).
3. **New Blueprint Instance** → conecta GitHub → selecciona `one-price-maquila`.
4. Render lee `render.yaml` y crea:
   - Base de datos PostgreSQL (`one-price-db`)
   - Web Service (`one-price-maquila`)
5. Confirma y espera el deploy (5–10 min en plan free).
6. Abre la URL que Render asigna (ej. `https://one-price-maquila.onrender.com`).

### Seed (datos demo)

Render → servicio **one-price-maquila** → **Shell**:

```bash
npm run db:seed
```

Login: `owner@oneprice.local` / `cambiar123`

---

## Opción 2 — Manual en el dashboard

### 1. Base de datos

1. **New +** → **PostgreSQL**
2. Name: `one-price-db`
3. Plan: Free
4. Create

Anota **Internal Database URL** (para el Web Service).

### 2. Web Service

1. **New +** → **Web Service**
2. Conecta el repo GitHub `one-price-maquila`
3. Configuración:

| Campo | Valor |
|-------|--------|
| Name | `one-price-maquila` |
| Region | Oregon (o el más cercano) |
| Branch | `main` |
| Root Directory | *(vacío — raíz del repo)* |
| Runtime | Node |
| Build Command | `npm ci && npm run build:all` |
| Start Command | `npm run start:prod` |

### 3. Variables de entorno

| Variable | Valor |
|----------|--------|
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `JWT_EXPIRES_IN` | `7d` |
| `VITE_API_URL` | `/api/v1` |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `DATABASE_URL` | Internal URL de Postgres (pegar) |

### 4. Deploy

- **Create Web Service**
- Health check: `/api/v1/health`
- Shell → `npm run db:seed`

---

## Subir código a GitHub (si falta)

```bash
cd ~/one-price-maquila
git add .
git status   # confirma que .env NO aparece
git commit -m "Deploy Render: API + frontend unificado"
```

Crea repo vacío en [github.com/new](https://github.com/new) y:

```bash
git remote add origin https://github.com/TU-USUARIO/one-price-maquila.git
git branch -M main
git push -u origin main
```

---

## Verificación

| URL | Esperado |
|-----|----------|
| `https://TU-APP.onrender.com/api/v1/health` | `{"status":"ok",...}` |
| `https://TU-APP.onrender.com/` | Pantalla de login |
| Login dueño | Dashboard con datos (tras seed) |

---

## Plan Free — cosas a saber

- El servicio **se duerme** tras ~15 min sin uso; el primer acceso tarda ~30–60 s.
- Postgres free expira tras 90 días (Render avisa); exporta datos antes.
- Para producción real en la tienda, considera plan **Starter** (~7 USD/mes).

---

## Desarrollo local (sin cambios)

```bash
docker compose up -d postgres
npm run dev          # API :3001
npm run dev:web      # Web :3000 (proxy /api)
```

Probar build unificado local:

```bash
npm run build:all
NODE_ENV=production npm run start:prod
# Abre http://localhost:3001
```

---

## Troubleshooting

| Problema | Solución |
|----------|----------|
| Build falla en `web` | Revisa logs; suele ser `npm ci --prefix web` |
| 502 al abrir la app | Espera cold start; revisa logs y `DATABASE_URL` |
| Login no funciona | `VITE_API_URL` debe ser `/api/v1` (relativo) |
| Sin datos | `npm run db:seed` en Shell |
| JWT error al arrancar | `JWT_SECRET` no puede ser el valor de ejemplo |
