import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/auth';
import clientsRoutes from './routes/clients';
import pricesRoutes from './routes/prices';
import ordersRoutes from './routes/orders';
import deliveriesRoutes from './routes/deliveries';
import incidentsRoutes from './routes/incidents';
import paymentsRoutes from './routes/payments';
import accountRoutes from './routes/account';
import dashboardRoutes from './routes/dashboard';
import importRoutes from './routes/import';
import { isSheetsMode } from './db';
import { UI_COLORS } from './types';

export function createApp() {
  const app = express();

  const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (corsOrigins.includes(origin)) return callback(null, true);
        if (process.env.NODE_ENV === 'production' && /\.vercel\.app$/.test(origin)) {
          return callback(null, true);
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));

  const api = express.Router();

  api.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'one-price-maquila',
      version: '1.0.0',
      dataStore: isSheetsMode() ? 'google-sheets' : 'postgresql',
      design: UI_COLORS,
    });
  });

  api.use('/auth', authRoutes);
  api.use('/clients', clientsRoutes);
  api.use('/prices', pricesRoutes);
  api.use('/orders', ordersRoutes);
  api.use('/deliveries', deliveriesRoutes);
  api.use('/incidents', incidentsRoutes);
  api.use('/payments', paymentsRoutes);
  api.use('/account', accountRoutes);
  api.use('/dashboard', dashboardRoutes);
  api.use('/import', importRoutes);

  app.use('/api/v1', api);

  if (process.env.NODE_ENV === 'production') {
    const webDist = path.join(__dirname, '../web/dist');
    if (fs.existsSync(webDist)) {
      app.use(express.static(webDist, { index: false }));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) return next();
        res.sendFile(path.join(webDist, 'index.html'));
      });
    }
  }

  app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err.status ?? 500;
    res.status(status).json({
      message: err.message ?? 'Error interno del servidor',
      ...(process.env.NODE_ENV === 'development' && status === 500 ? { stack: err.stack } : {}),
    });
  });

  return app;
}
