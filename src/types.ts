export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  clientId: string | null;
}

export const RoleCode = {
  OWNER: 'OWNER',
  EMPLOYEE: 'EMPLOYEE',
  CLIENT: 'CLIENT',
} as const;

export const OrderStatus = {
  RECEIVED: 'RECEIVED',
  IN_PROCESS: 'IN_PROCESS',
  READY: 'READY',
  DELIVERED: 'DELIVERED',
  PARTIAL_DELIVERY: 'PARTIAL_DELIVERY',
} as const;

export const GarmentDeliveryStatus = {
  PENDING: 'PENDING',
  DELIVERED: 'DELIVERED',
  MISSING: 'MISSING',
} as const;

// Referencia visual aprobada (para el frontend)
export const UI_COLORS = {
  primary: '#5BBD2F',
  black: '#1A1A1A',
  background: '#f5f5f3',
  cardBorder: 'rgba(0,0,0,0.08)',
  status: {
    inProcess: { bg: '#FAEEDA', text: '#854F0B' },
    delivered: { bg: '#EAF3DE', text: '#3B6D11' },
    specialProcess: { bg: '#E6F1FB', text: '#185FA5' },
    partialDelivery: { bg: '#EEEDFE', text: '#3C3489' },
    overdue: { bg: '#FCEBEB', text: '#A32D2D' },
  },
} as const;
