# One Price Cleaners — Maquilador Irapuato

Backend **Express + PostgreSQL + Prisma**. Sin frontend (pendiente).

## Diseño aprobado (referencia para frontend)

| Token | Valor |
|-------|-------|
| Verde principal | `#5BBD2F` |
| Negro | `#1A1A1A` |
| Fondo | `#f5f5f3` |
| Cards | blanco, border `0.5px rgba(0,0,0,0.08)` |

**Estados de órdenes:**
- En proceso → `#FAEEDA` / `#854F0B`
- Entregada → `#EAF3DE` / `#3B6D11`
- Proceso especial → `#E6F1FB` / `#185FA5`
- Entrega parcial → `#EEEDFE` / `#3C3489`
- Retrasada → `#FCEBEB` / `#A32D2D`

## Inicio rápido

```bash
cd ~/one-price-maquila
npm install
docker compose up -d postgres
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

API: `http://localhost:3001/api/v1/health`

**Login:** `POST /api/v1/auth/login`
```json
{ "email": "owner@oneprice.local", "password": "cambiar123" }
```

## Tablas

- `roles`, `users` — autenticación JWT (OWNER, EMPLOYEE, CLIENT)
- `clients`, `client_delivery_schedules` — maquiladores B2B
- `price_items` — 133 prendas (lista oficial)
- `orders`, `order_garments` — órdenes con etiquetas
- `deliveries`, `delivery_checklist_items` — checklist de entrega
- `incidents` — incidencias por etiqueta
- `payments`, `weekly_statements` — cobros semanales
- `audit_logs`

## Endpoints

| Módulo | Rutas |
|--------|-------|
| Auth | `POST /auth/login`, `GET /auth/me` |
| Clientes | `GET/POST/PATCH /clients`, `POST /clients/:id/portal-user` |
| Precios | `GET /prices` |
| Órdenes | `GET/POST /orders`, `PATCH /orders/:id/status` |
| Entregas | `POST /deliveries` |
| Incidencias | `GET/POST /incidents`, `PATCH /incidents/:id/resolve` |
| Pagos | `GET/POST /payments` |
| Cuenta | `GET /account/weekly`, `GET /account/balances` |
| Dashboard | `GET /dashboard` |
| Import | `POST /import/orders/csv` |

## Stack

- **Runtime:** Node.js + Express + TypeScript
- **DB:** PostgreSQL (Docker puerto 5433)
- **ORM:** Prisma
- **Auth:** JWT + bcrypt
