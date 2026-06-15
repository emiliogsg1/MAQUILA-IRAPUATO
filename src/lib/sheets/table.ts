import { getSheetsClient, getSpreadsheetId } from './client';

export type Row = Record<string, string>;

export async function ensureTab(tab: string, headers: readonly string[]): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: id });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === tab);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: id,
      requestBody: { requests: [{ addSheet: { properties: { title: tab } } }] },
    });
    await sheets.spreadsheets.values.update({
      spreadsheetId: id,
      range: `${tab}!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: [headers.slice()] },
    });
  }
}

export async function readAll(tab: string): Promise<Row[]> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: id,
    range: `${tab}!A:Z`,
  });
  const values = res.data.values ?? [];
  if (values.length < 2) return [];
  const headers = values[0] as string[];
  return values.slice(1).map((row) => {
    const obj: Row = {};
    headers.forEach((h, i) => {
      obj[h] = (row[i] ?? '') as string;
    });
    return obj;
  });
}

export async function writeAll(tab: string, headers: readonly string[], rows: Row[]): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const values: string[][] = [headers.slice(), ...rows.map((r) => headers.map((h) => r[h] ?? ''))];
  await sheets.spreadsheets.values.clear({ spreadsheetId: id, range: `${tab}!A:Z` });
  await sheets.spreadsheets.values.update({
    spreadsheetId: id,
    range: `${tab}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values },
  });
}

export async function appendRow(tab: string, headers: readonly string[], row: Row): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  await sheets.spreadsheets.values.append({
    spreadsheetId: id,
    range: `${tab}!A:Z`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [[...headers.map((h) => row[h] ?? '')]] },
  });
}

export function parseJson<T>(s: string, fallback: T): T {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

export function bool(s: string): boolean {
  return s === 'true' || s === '1' || s === 'TRUE';
}

export function num(s: string): number {
  return Number(s) || 0;
}

export function now(): string {
  return new Date().toISOString();
}

export function uuid(): string {
  return crypto.randomUUID();
}
