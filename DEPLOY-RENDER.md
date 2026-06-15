# Despliegue en Render (opción unificada)

> **⚠️ La URL NO es `maquila-irapuato.onrender.com`** (ese dominio no tiene servicio → dice "Not Found").
> La URL correcta está en Render → tu **Web Service** → arriba, algo como:
> `https://one-price-maquila-xxxx.onrender.com`

Un solo servicio: **API Express + frontend React** en la misma URL.  
Sin Vercel, sin CORS entre dominios, un solo panel.

```
https://one-price-maquila.onrender.com
├── /           → app React
├── /dashboard  → app React (SPA)
└── /api/v1/*   → API Express
```

**Base de datos recomendada:** Google Sheets (`DATA_STORE=sheets`). No necesitas Postgres en Render.  
Ver [GOOGLE-SHEETS.md](./GOOGLE-SHEETS.md) para crear la hoja y el service account.

---

## Opción 1 — Blueprint (Google Sheets)

1. Sube el repo a **GitHub** (`MAQUILA-IRAPUATO`).
2. [dashboard.render.com/blueprints](https://dashboard.render.com/blueprints) → **New Blueprint Instance**.
3. Render lee `render.yaml` y crea solo el **Web Service** (sin base de datos Postgres).
4. En el servicio, agrega las variables que el blueprint no puede generar:
   - `GOOGLE_SHEETS_ID` — ID de tu spreadsheet
   - `GOOGLE_SERVICE_ACCOUNT_JSON` — JSON completo del service account en una línea
5. Deploy → Shell:

```bash
npm run sheets:seed
```

Login: `owner@oneprice.local` / `cambiar123`

---

## Opción 2 — Web Service manual (Google Sheets)

### 1. Web Service

1. **New +** → **Web Service** → conecta el repo
2. Configuración:

| Campo | Valor |
|-------|--------|
| Name | `one-price-maquila` |
| Build Command | `npm ci && npm run build:all` |
| Start Command | `node dist/server.js` |

### 2. Variables de entorno

| Variable | Valor |
|----------|--------|
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `DATA_STORE` | `sheets` |
| `JWT_EXPIRES_IN` | `7d` |
| `VITE_API_URL` | `/api/v1` |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `GOOGLE_SHEETS_ID` | ID de la hoja |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | JSON del service account (una línea) |

### 3. Seed

Shell → `npm run sheets:seed`

---

## Opción 3 — PostgreSQL (alternativa)

Si prefieres Postgres en Render, usa `render-postgres.yaml` o crea manualmente:

| Variable | Valor |
|----------|--------|
| `DATA_STORE` | `postgres` (o vacío) |
| `DATABASE_URL` | Internal URL de Postgres |
| Start Command | `npm run start:prod:postgres` |

Seed: `npm run db:seed`

**Nota:** plan free solo permite **una** base Postgres activa por cuenta. Si ya tienes `one-price-db`, reutilízala o elimina la antigua.

---

## Subir código a GitHub

```bash
cd ~/one-price-maquila
git add .
git status   # confirma que .env NO aparece
git commit -m "Migración Google Sheets + deploy Render"
```

Push con GitHub Desktop o:

```bash
git push origin main
```

Repo: `https://github.com/emiliogarcia/MAQUILA-IRAPUATO`

---

## Verificación

| URL | Esperado |
|-----|----------|
| `https://TU-APP.onrender.com/api/v1/health` | `{"status":"ok","dataStore":"google-sheets",...}` |
| `https://TU-APP.onrender.com/` | Pantalla de login |
| Login dueño | Dashboard con datos (tras seed) |

---

## Plan Free — cosas a saber

- El servicio **se duerme** tras ~15 min sin uso; el primer acceso tarda ~30–60 s.
- Con Sheets no hay DB que expire en Render.
- Para producción real en la tienda, considera plan **Starter** (~7 USD/mes).

---

## Desarrollo local

**Google Sheets:**

```bash
# .env con DATA_STORE=sheets, GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_JSON
npm run sheets:seed
npm run dev
npm run dev:web
```

**PostgreSQL:**

```bash
docker compose up -d postgres
npm run db:seed
npm run dev
npm run dev:web
```

---

## Troubleshooting

| Problema | Solución |
|----------|----------|
| Build falla en `web` | Revisa logs; suele ser `npm ci --prefix web` |
| 502 al abrir la app | Espera cold start; revisa logs y credenciales Google |
| Login no funciona | `VITE_API_URL` debe ser `/api/v1` (relativo) |
| Sin datos | `npm run sheets:seed` (Sheets) o `npm run db:seed` (Postgres) |
| `GOOGLE_SHEETS_ID` error | Variable faltante o hoja no compartida con el service account |
| Blueprint DB duplicada | Usa blueprint sin `databases` (actual `render.yaml`) o solo Web Service manual |
