// Express-compatible helpers (throw objects caught by error handler)
export function forbidden(message: string): never {
  const err = new Error(message) as Error & { status: number };
  err.status = 403;
  throw err;
}

export function notFound(message = 'No encontrado'): never {
  const err = new Error(message) as Error & { status: number };
  err.status = 404;
  throw err;
}

export function badRequest(message: string): never {
  const err = new Error(message) as Error & { status: number };
  err.status = 400;
  throw err;
}

export function assertOwner(role: string) {
  if (role !== 'OWNER') forbidden('Solo el dueño puede realizar esta acción');
}

export function resolveClientScope(
  role: string,
  clientId: string | null,
  requested?: string,
): string | undefined {
  if (role === 'CLIENT') {
    if (!clientId) forbidden('Usuario cliente sin asignación');
    return clientId;
  }
  return requested;
}

export function assertClientAccess(role: string, userClientId: string | null, targetClientId: string) {
  if (role === 'CLIENT' && userClientId !== targetClientId) notFound();
}

export function getFridayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day <= 5 ? 5 - day : 5 + 7 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekRange(weekEndingFriday: Date) {
  const end = new Date(weekEndingFriday);
  end.setHours(23, 59, 59, 999);
  const start = new Date(weekEndingFriday);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

export function isOrderOverdue(promisedDate: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const promised = new Date(promisedDate);
  promised.setHours(0, 0, 0, 0);
  return promised < today;
}

export function isOrderDueSoon(promisedDate: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const promised = new Date(promisedDate);
  promised.setHours(0, 0, 0, 0);
  return (
    promised.getTime() === today.getTime() ||
    promised.getTime() === tomorrow.getTime()
  );
}
