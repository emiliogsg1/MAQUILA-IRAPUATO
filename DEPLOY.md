# Despliegue — One Price Maquila

App en **Vercel** (frontend) + **Railway** (API + PostgreSQL).

## Arquitectura

```
Vercel (React)  ──HTTPS──►  Railway API (Express)  ──►  Railway Postgres
https://xxx.vercel.app      https://xxx.up.railway.app
```

---

## 1. Railway — API + base de datos

### Crear proyecto

1. Entra en [railway.app](https://railway.app) y crea un proyecto nuevo.
2. **Add service → Database → PostgreSQL**.
3. **Add service → GitHub Repo** (o Empty Service + deploy desde CLI) apuntando a este repositorio.

### Configurar el servicio API

En el servicio de la API (no en Postgres):

| Variable | Valor |
|----------|-------|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (referencia al plugin Postgres) |
| `JWT_SECRET` | Genera uno: `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | `7d` |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `CORS_ORIGIN` | `https://tu-dominio.vercel.app` (actualizar tras Vercel) |

Railway asigna `PORT` automáticamente — no lo configures manualmente.

### Dominio público

1. En el servicio API → **Settings → Networking → Generate Domain**.
2. Anota la URL, por ejemplo: `https://one-price-api-production.up.railway.app`
3. Health check: `https://TU-URL/api/v1/health`

### Build y arranque (automático vía `railway.toml`)

- **Build:** `npm ci && npm run build`
- **Start:** `prisma db push` + `node dist/server.js`

### Poblar datos demo (solo la primera vez)

En Railway → servicio API → **Shell** o con CLI:

```bash
npm run db:seed
```

Credenciales demo: `owner@oneprice.local` / `cambiar123`

---

## 2. Vercel — Frontend

### Crear proyecto

1. Entra en [vercel.com](https://vercel.com) → **Add New → Project**.
2. Importa el mismo repositorio.
3. **Root Directory:** `web`
4. Framework: **Vite** (detectado automáticamente).

### Variable de entorno

| Variable | Valor |
|----------|-------|
| `VITE_API_URL` | `https://TU-URL-RAILWAY/api/v1` |

Sin barra final. Ejemplo: `https://one-price-api-production.up.railway.app/api/v1`

### Deploy

Vercel ejecuta `npm run build` y publica `dist/`. Las rutas SPA están en `web/vercel.json`.

### Actualizar CORS en Railway

Copia la URL de producción de Vercel (ej. `https://one-price-maquila.vercel.app`) y ponla en Railway:

```
CORS_ORIGIN=https://one-price-maquila.vercel.app
```

Los previews `*.vercel.app` ya están permitidos en producción.

---

## 3. Verificación

1. **API:** `curl https://TU-API/api/v1/health` → `{"status":"ok",...}`
2. **Web:** abre la URL de Vercel → login con `owner@oneprice.local`
3. Dashboard con datos si ejecutaste el seed

---

## 4. Deploy desde CLI (opcional)

### Railway

```bash
npm i -g @railway/cli
railway login
railway link
railway up
railway run npm run db:seed
```

### Vercel

```bash
npm i -g vercel
cd web
vercel
# Producción:
vercel --prod
```

---

## 5. Variables de referencia

### Railway (API)

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<openssl rand -hex 32>
JWT_EXPIRES_IN=7d
NODE_ENV=production
HOST=0.0.0.0
CORS_ORIGIN=https://tu-app.vercel.app
```

### Vercel (web)

```env
VITE_API_URL=https://tu-api.up.railway.app/api/v1
```

---

## 6. Troubleshooting

| Problema | Solución |
|----------|----------|
| Login falla / CORS | Revisa `CORS_ORIGIN` y que `VITE_API_URL` apunte a la API correcta |
| API no arranca | Revisa logs Railway; suele ser `DATABASE_URL` o `JWT_SECRET` |
| Pantalla vacía en Vercel | Root directory debe ser `web`, no la raíz del repo |
| DB vacía | Ejecuta `npm run db:seed` en Railway |
| `JWT_SECRET` error al arrancar | Configura un secret distinto al valor de ejemplo |

---

## Desarrollo local

```bash
docker compose up -d postgres
cp .env.example .env
npm install
npm run db:push && npm run db:seed
npm run dev          # API :3001
npm run dev:web      # Web :3000
```
