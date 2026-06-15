import 'dotenv/config';
import { createApp } from './app';
import { prisma } from './lib/prisma';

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

  await prisma.$connect();

  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`🚀 API Express en http://${HOST}:${PORT}/api/v1`);
    console.log(`   Health: http://${HOST}:${PORT}/api/v1/health`);
  });
}

main().catch((err) => {
  console.error('Error al iniciar:', err);
  process.exit(1);
});
