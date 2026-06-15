import * as sheetsDb from './sheets-db';
import * as postgresDb from './postgres-db';

export const isSheetsMode = () => process.env.DATA_STORE === 'sheets';

export const db = isSheetsMode() ? sheetsDb : postgresDb;
