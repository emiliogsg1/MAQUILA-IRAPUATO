import 'dotenv/config';
import { createApp } from './app';
import { isSheetsMode } from './db';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';

async function main() {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change_this_in_production_please')
  ) {
    console.error('❌ JWT_SECRET debe configurarse en producción');
    process.exit(1);
  }

  if (isSheetsMode()) {
    console.log('📊 Modo Google Sheets');
  } else {
    if (!process.env.DATABASE_URL) {
      console.error('❌ Configura DATABASE_URL para PostgreSQL');
      process.exit(1);
    }
    const { prisma } = await import('./lib/prisma');
    await prisma.$connect();
    console.log('🗄️  Modo PostgreSQL');
  }

  const app = createApp();
  const webDist = (await import('./lib/web-dist')).resolveWebDist();
  if (webDist) {
    console.log(`🖥️  Frontend: ${webDist}`);
  } else if (process.env.NODE_ENV === 'production') {
    console.warn('⚠️  Frontend no compilado — ejecuta npm run build:all');
  }

  app.listen(PORT, HOST, () => {
    console.log(`🚀 API en http://${HOST}:${PORT}/api/v1`);
    console.log(`   Health: http://${HOST}:${PORT}/api/v1/health`);
  });
}

main().catch((err) => {
  console.error('Error al iniciar:', err);
  process.exit(1);
});
