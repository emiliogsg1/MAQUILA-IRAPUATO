import 'dotenv/config';
import { createApp } from './app';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const useSheets = process.env.DATA_STORE === 'sheets';

async function main() {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change_this_in_production_please')
  ) {
    console.error('❌ JWT_SECRET debe configurarse en producción');
    process.exit(1);
  }

  if (useSheets) {
    console.log('📊 Modo Google Sheets');
    if (!process.env.GOOGLE_SHEETS_ID || !process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      console.error('❌ Configura GOOGLE_SHEETS_ID y GOOGLE_SERVICE_ACCOUNT_JSON');
      process.exit(1);
    }
  } else {
    const { prisma } = await import('./lib/prisma');
    await prisma.$connect();
    console.log('🗄️  Modo PostgreSQL');
  }

  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`🚀 API en http://${HOST}:${PORT}/api/v1`);
    console.log(`   Health: http://${HOST}:${PORT}/api/v1/health`);
  });
}

main().catch((err) => {
  console.error('Error al iniciar:', err);
  process.exit(1);
});
