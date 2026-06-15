export const OrderStatus = {
  RECEIVED: 'RECEIVED',
  IN_PROCESS: 'IN_PROCESS',
  READY: 'READY',
  DELIVERED: 'DELIVERED',
  PARTIAL_DELIVERY: 'PARTIAL_DELIVERY',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const GarmentDeliveryStatus = {
  PENDING: 'PENDING',
  DELIVERED: 'DELIVERED',
  MISSING: 'MISSING',
} as const;
export type GarmentDeliveryStatus = (typeof GarmentDeliveryStatus)[keyof typeof GarmentDeliveryStatus];

export const IncidentStatus = { OPEN: 'OPEN', RESOLVED: 'RESOLVED' } as const;
export type IncidentStatus = (typeof IncidentStatus)[keyof typeof IncidentStatus];

export const PriceCategory = {
  TINTORERIA: 'TINTORERIA',
  ROPA_CAMA: 'ROPA_CAMA',
  CORTINAS: 'CORTINAS',
  ACCESORIOS: 'ACCESORIOS',
} as const;
export type PriceCategory = (typeof PriceCategory)[keyof typeof PriceCategory];
