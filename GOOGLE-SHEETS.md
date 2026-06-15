# Google Sheets como base de datos

La app puede usar **Google Sheets** en lugar de PostgreSQL. Las vistas (React) no cambian.

## Cómo funciona

```
App (mismas pantallas) → API Express → Google Spreadsheet (pestañas = tablas)
```

Pestañas en la hoja:
`roles`, `users`, `clients`, `schedules`, `prices`, `orders`, `garments`, `deliveries`, `checklist`, `incidents`, `payments`

El dueño puede abrir la hoja en Google y ver/editar datos directamente (con cuidado).

---

## Configuración (15 min)

### 1. Crear la hoja

1. [sheets.new](https://sheets.new) → nombre: **One Price Maquila DB**
2. Copia el ID de la URL:  
   `https://docs.google.com/spreadsheets/d/ESTE_ID/edit`

### 2. Google Cloud — Service Account

1. [console.cloud.google.com](https://console.cloud.google.com) → nuevo proyecto (ej. `one-price-maquila`)
2. **APIs & Services** → **Enable APIs** → busca **Google Sheets API** → Enable
3. **IAM & Admin** → **Service Accounts** → **Create**
4. Crear → **Keys** → **Add key** → JSON → descarga el archivo
5. Abre el JSON y copia el email `...@iam.gserviceaccount.com`

### 3. Compartir la hoja con el robot

En Google Sheets → **Share** → pega el email del service account → **Editor**

### 4. Variables de entorno

En `.env` (local) o Render:

```env
DATA_STORE=sheets
GOOGLE_SHEETS_ID=el_id_de_tu_hoja
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}   # todo el JSON en una línea
```

Sin `DATA_STORE=sheets` sigue usando PostgreSQL.

### 5. Inicializar datos

```bash
npm run sheets:seed
```

Crea pestañas, 133 precios y usuarios demo.

### 6. Arrancar

```bash
npm run dev
npm run dev:web
```

---

## Render (sin PostgreSQL)

1. Solo **Web Service** (no necesitas base de datos en Render)
2. Variables:
   - `DATA_STORE=sheets`
   - `GOOGLE_SHEETS_ID`
   - `GOOGLE_SERVICE_ACCOUNT_JSON`
   - `JWT_SECRET`, `NODE_ENV=production`, `HOST=0.0.0.0`
3. Build: `npm ci && npm run build:all`
4. Start: `node dist/server.js` (sin `prisma db push`)
5. Shell: `npm run sheets:seed`

---

## Límites

| Tema | Nota |
|------|------|
| Velocidad | Más lento que Postgres; ok para 2–5 clientes |
| Usuarios simultáneos | Pocos (maquila pequeña) bien |
| Editar hoja manual | Posible; no borres columnas de encabezado |
| Seguridad | No compartas la hoja públicamente; passwords hasheados en `users` |

---

## Volver a PostgreSQL

Quita `DATA_STORE` o pon `DATA_STORE=postgres` y configura `DATABASE_URL`.
