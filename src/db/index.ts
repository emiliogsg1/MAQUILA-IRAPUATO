import * as sheetsDb from './sheets-db';
import * as postgresDb from './postgres-db';

function resolveDataStore(): 'sheets' | 'postgres' {
  if (process.env.DATA_STORE === 'sheets') {
    const hasGoogle =
      process.env.GOOGLE_SHEETS_ID && process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (hasGoogle) return 'sheets';
    if (process.env.DATABASE_URL) {
      console.warn(
        '⚠️  DATA_STORE=sheets pero faltan credenciales Google; usando PostgreSQL.',
      );
      return 'postgres';
    }
  }
  return 'postgres';
}

const dataStore = resolveDataStore();

export const isSheetsMode = () => dataStore === 'sheets';

export const db = dataStore === 'sheets' ? sheetsDb : postgresDb;
