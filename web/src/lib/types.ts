export type Role = 'OWNER' | 'EMPLOYEE' | 'CLIENT';

export type OrderStatus =
  | 'RECEIVED'
  | 'IN_PROCESS'
  | 'READY'
  | 'DELIVERED'
  | 'PARTIAL_DELIVERY';

export type IncidentType = 'DAMAGE' | 'LOSS' | 'STAIN' | 'PROCESS_ERROR' | 'OTHER';
export type IncidentStatus = 'OPEN' | 'RESOLVED';
export type PaymentMethod = 'CASH' | 'TRANSFER' | 'SPEI' | 'CARD' | 'OTHER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  clientId: string | null;
}

export interface OrderAlerts {
  overdue: boolean;
  dueSoon: boolean;
  leonTransit: boolean;
}

export interface OrderGarment {
  id: string;
  tagNumber: string;
  quantity: number;
  unitPrice: string | number;
  lineTotal: string | number;
  deliveryStatus: string;
  requiresLeonPlant: boolean;
  estimatedReturnDate?: string | null;
  priceItem: { name: string; specification: string | null };
}

export interface Delivery {
  id: string;
  deliveredAt: string;
  onTime: boolean;
  notes?: string | null;
  deliveredBy?: { name: string };
}

export interface Incident {
  id: string;
  orderId: string;
  garmentId?: string | null;
  tagNumber: string;
  type: IncidentType;
  description: string;
  status: IncidentStatus;
  resolutionNotes?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  order?: { folio: string; clientId: string };
  garment?: { tagNumber: string; priceItem?: { name: string } };
  reportedBy?: { name: string };
}

export interface Payment {
  id: string;
  clientId: string;
  amount: string | number;
  method: PaymentMethod;
  reference?: string | null;
  paidAt: string;
  weekEndingDate?: string | null;
  notes?: string | null;
  client?: { name: string };
  registeredBy?: { name: string };
}

export interface Order {
  id: string;
  folio: string;
  status: OrderStatus;
  total: string | number;
  entryDate: string;
  promisedDeliveryDate: string;
  notes?: string | null;
  client: { id: string; name: string; phone?: string | null };
  garments: OrderGarment[];
  alerts?: OrderAlerts;
  deliveries?: Delivery[];
  incidents?: Incident[];
}

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

export interface Client {
  id: string;
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  paymentMethod?: string | null;
  notes?: string | null;
  active: boolean;
  deliverySchedules?: Array<{ dayOfWeek: string; deliveryTime: string }>;
  portalUser?: PortalUser | null;
  _count?: { orders: number };
}

export interface PriceItem {
  id: string;
  code: string;
  name: string;
  specification: string | null;
  price: string | number;
  category: string;
  requiresLeonPlant: boolean;
}

export interface DashboardData {
  activeOrdersToday: number;
  overdueCount: number;
  dueSoonCount: number;
  openIncidents: number;
  totalReceivable: number;
  currentMonthRevenue: number;
  previousMonthRevenue: number;
  overdueOrders: Array<{ id: string; folio: string; clientName: string; promisedDeliveryDate: string }>;
  leonTransit: Array<{
    tagNumber: string;
    estimatedReturnDate: string;
    order: { folio: string; client: { name: string } };
    priceItem: { name: string };
  }>;
}

export interface WeeklyAccount {
  clientId?: string;
  clientName: string;
  weekEndingDate: string;
  totalDelivered: number;
  totalPaid: number;
  weekBalance: number;
  lifetimeBalance: number;
  deliveredOrders: Array<{
    folio: string;
    total: number;
    garments: Array<{ tagNumber: string; name: string; lineTotal: number }>;
  }>;
  payments: Array<{ amount: number; method: string; paidAt: string; reference?: string }>;
}

export interface ImportResult {
  importedOrders: number;
  orders: Array<{ folio: string; garmentCount: number }>;
}
