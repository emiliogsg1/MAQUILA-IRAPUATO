import bcrypt from 'bcryptjs';
import {
  DayOfWeek,
  GarmentDeliveryStatus,
  IncidentStatus,
  OrderStatus,
  PriceCategory,
} from '@prisma/client';
import { prisma } from '../lib/prisma';

const ORDER_INCLUDE = {
  client: { select: { id: true, name: true, phone: true } },
  createdBy: { select: { id: true, name: true } },
  garments: {
    include: {
      priceItem: { select: { id: true, name: true, specification: true, category: true } },
    },
    orderBy: { tagNumber: 'asc' as const },
  },
  _count: { select: { incidents: true, deliveries: true } },
};

export async function initSheets(): Promise<void> {
  /* postgres noop */
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email }, include: { role: true } });
}

export async function findUserAuthById(id: string) {
  return prisma.user.findUnique({ where: { id }, include: { role: true } });
}

export async function findUserById(id: string, withRole = false, withClient = false) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      clientId: true,
      active: true,
      role: withRole ? { select: { code: true, name: true, permissions: true } } : undefined,
      client: withClient ? { select: { id: true, name: true } } : undefined,
    },
  });
}

export async function isUserActive(id: string) {
  const u = await prisma.user.findUnique({ where: { id }, select: { active: true } });
  return u?.active ?? false;
}

export async function findRoleByCode(code: string) {
  return prisma.role.findUnique({ where: { code } });
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
  roleId: string;
  clientId?: string | null;
}) {
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      roleId: data.roleId,
      clientId: data.clientId ?? null,
    },
    select: { id: true, name: true, email: true, active: true, clientId: true },
  });
}

export async function updateUserPassword(userId: string, passwordHash: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
    select: { id: true },
  });
}

const clientInclude = {
  deliverySchedules: true,
  portalUser: { select: { id: true, name: true, email: true, active: true } },
  _count: { select: { orders: true } },
};

export async function findClients(clientIdFilter?: string) {
  return prisma.client.findMany({
    where: clientIdFilter ? { id: clientIdFilter, active: true } : undefined,
    include: clientInclude,
    orderBy: { name: 'asc' },
  });
}

export async function findClientById(id: string) {
  return prisma.client.findUnique({ where: { id }, include: clientInclude });
}

export async function findClientByNameInsensitive(name: string) {
  return prisma.client.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
}

export async function createClient(
  data: Record<string, unknown>,
  deliverySchedules?: Array<{ dayOfWeek: string; deliveryTime: string }>,
) {
  return prisma.client.create({
    data: {
      ...data,
      deliverySchedules: deliverySchedules?.length ? { create: deliverySchedules } : undefined,
    } as never,
    include: clientInclude,
  });
}

export async function updateClient(
  id: string,
  data: Record<string, unknown>,
  deliverySchedules?: Array<{ dayOfWeek: string; deliveryTime: string }>,
) {
  return prisma.$transaction(async (tx) => {
    if (deliverySchedules) {
      await tx.clientDeliverySchedule.deleteMany({ where: { clientId: id } });
      if (deliverySchedules.length) {
        await tx.clientDeliverySchedule.createMany({
          data: deliverySchedules.map((s) => ({
            clientId: id,
            dayOfWeek: s.dayOfWeek as DayOfWeek,
            deliveryTime: s.deliveryTime,
          })),
        });
      }
    }
    return tx.client.update({ where: { id }, data: data as never, include: clientInclude });
  });
}

export async function findPrices(category?: string) {
  return prisma.priceItem.findMany({
    where: { active: true, ...(category ? { category: category as PriceCategory } : {}) },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });
}

export async function findPricesByIds(ids: string[]) {
  return prisma.priceItem.findMany({ where: { id: { in: ids }, active: true } });
}

export async function findPricesByCodes(codes: string[]) {
  return prisma.priceItem.findMany({ where: { code: { in: codes } } });
}

export async function findOrders(filters: { clientId?: string; status?: string }) {
  return prisma.order.findMany({
    where: {
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.status ? { status: filters.status as OrderStatus } : {}),
    },
    include: ORDER_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
}

export async function findOrderById(id: string, extra?: { deliveries?: boolean; incidents?: boolean }) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      ...ORDER_INCLUDE,
      deliveries: extra?.deliveries
        ? { include: { deliveredBy: { select: { id: true, name: true } }, checklist: true }, orderBy: { deliveredAt: 'desc' } }
        : undefined,
      incidents: extra?.incidents
        ? { include: { reportedBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } }
        : undefined,
    },
  });
}

export async function findOrderRawById(id: string) {
  return prisma.order.findUnique({ where: { id } });
}

export async function findLastOrderByFolioPrefix(prefix: string) {
  return prisma.order.findFirst({
    where: { folio: { startsWith: prefix } },
    orderBy: { folio: 'desc' },
  });
}

export async function createOrder(
  data: {
    folio: string;
    clientId: string;
    createdByUserId: string;
    entryDate: Date;
    promisedDeliveryDate: Date;
    notes?: string | null;
    total: number;
    status?: OrderStatus;
  },
  garmentRows: Array<{
    priceItemId: string;
    tagNumber: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    requiresLeonPlant: boolean;
    estimatedReturnDate?: Date | null;
  }>,
) {
  return prisma.order.create({
    data: {
      folio: data.folio,
      clientId: data.clientId,
      createdByUserId: data.createdByUserId,
      entryDate: data.entryDate,
      promisedDeliveryDate: data.promisedDeliveryDate,
      notes: data.notes ?? null,
      total: data.total,
      status: data.status,
      garments: { create: garmentRows },
    },
    include: ORDER_INCLUDE,
  });
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  return prisma.order.update({ where: { id }, data: { status }, include: ORDER_INCLUDE });
}

export async function findGarmentsByOrderId(orderId: string) {
  return prisma.orderGarment.findMany({ where: { orderId } });
}

export async function findGarmentsDelivered(filters: {
  clientId?: string;
  deliveredFrom?: Date;
  deliveredTo?: Date;
  deliveryStatus?: GarmentDeliveryStatus;
}) {
  return prisma.orderGarment.findMany({
    where: {
      deliveryStatus: filters.deliveryStatus,
      deliveredAt:
        filters.deliveredFrom || filters.deliveredTo
          ? { gte: filters.deliveredFrom, lte: filters.deliveredTo }
          : undefined,
      order: filters.clientId ? { clientId: filters.clientId } : undefined,
    },
    include: {
      order: { select: { id: true, folio: true, clientId: true } },
      priceItem: { select: { name: true, specification: true } },
    },
  });
}

export async function sumGarmentLineTotals(filters: {
  clientId?: string;
  deliveryStatus?: GarmentDeliveryStatus;
  deliveredFrom?: Date;
  deliveredTo?: Date;
}) {
  const r = await prisma.orderGarment.aggregate({
    where: {
      deliveryStatus: filters.deliveryStatus,
      deliveredAt:
        filters.deliveredFrom || filters.deliveredTo
          ? { gte: filters.deliveredFrom, lte: filters.deliveredTo }
          : undefined,
      order: filters.clientId ? { clientId: filters.clientId } : undefined,
    },
    _sum: { lineTotal: true },
  });
  return Number(r._sum.lineTotal ?? 0);
}

export async function createDeliveryTransaction(
  orderId: string,
  deliveredByUserId: string,
  onTime: boolean,
  notes: string | null,
  checklist: Array<{ garmentId: string; status: GarmentDeliveryStatus }>,
) {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const delivery = await tx.delivery.create({
      data: {
        orderId,
        deliveredByUserId,
        deliveredAt: now,
        onTime,
        notes,
        checklist: { create: checklist },
      },
      include: { checklist: true, deliveredBy: { select: { id: true, name: true } } },
    });
    for (const item of checklist) {
      await tx.orderGarment.update({
        where: { id: item.garmentId },
        data: {
          deliveryStatus: item.status,
          deliveredAt: item.status === GarmentDeliveryStatus.DELIVERED ? now : null,
        },
      });
    }
    const garments = await tx.orderGarment.findMany({ where: { orderId } });
    const allDelivered = garments.every((g) => g.deliveryStatus === GarmentDeliveryStatus.DELIVERED);
    const hasIssues = garments.some(
      (g) => g.deliveryStatus === GarmentDeliveryStatus.MISSING || g.deliveryStatus === GarmentDeliveryStatus.PENDING,
    );
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (order) {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: allDelivered
            ? OrderStatus.DELIVERED
            : hasIssues
              ? OrderStatus.PARTIAL_DELIVERY
              : order.status,
        },
      });
    }
    return delivery;
  });
}

export async function findIncidents(clientId?: string) {
  return prisma.incident.findMany({
    where: clientId ? { order: { clientId } } : undefined,
    include: {
      order: { select: { id: true, folio: true, clientId: true } },
      garment: { select: { id: true, tagNumber: true, priceItem: { select: { name: true, specification: true } } } },
      reportedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function findIncidentById(id: string) {
  return prisma.incident.findUnique({ where: { id }, include: { order: true } });
}

export async function createIncident(data: {
  orderId: string;
  garmentId?: string | null;
  tagNumber: string;
  type: string;
  description: string;
  reportedByUserId: string;
}) {
  return prisma.incident.create({
    data: {
      orderId: data.orderId,
      garmentId: data.garmentId ?? null,
      tagNumber: data.tagNumber,
      type: data.type as never,
      description: data.description,
      reportedByUserId: data.reportedByUserId,
    },
    include: { order: { select: { folio: true } }, reportedBy: { select: { name: true } } },
  });
}

export async function resolveIncident(id: string, resolutionNotes?: string) {
  return prisma.incident.update({
    where: { id },
    data: { status: IncidentStatus.RESOLVED, resolutionNotes, resolvedAt: new Date() },
  });
}

export async function countOpenIncidents() {
  return prisma.incident.count({ where: { status: IncidentStatus.OPEN } });
}

export async function findPayments(clientId?: string) {
  return prisma.payment.findMany({
    where: clientId ? { clientId } : undefined,
    include: {
      client: { select: { id: true, name: true } },
      registeredBy: { select: { id: true, name: true } },
    },
    orderBy: { paidAt: 'desc' },
  });
}

export async function createPayment(data: {
  clientId: string;
  amount: number;
  method: string;
  reference?: string | null;
  paidAt: Date;
  weekEndingDate?: Date | null;
  notes?: string | null;
  registeredByUserId: string;
}) {
  return prisma.payment.create({
    data: {
      clientId: data.clientId,
      amount: data.amount,
      method: data.method as never,
      reference: data.reference ?? null,
      paidAt: data.paidAt,
      weekEndingDate: data.weekEndingDate ?? null,
      notes: data.notes ?? null,
      registeredByUserId: data.registeredByUserId,
    },
    include: { client: { select: { name: true } }, registeredBy: { select: { name: true } } },
  });
}

export async function sumPayments(filters: { clientId?: string; paidFrom?: Date; paidTo?: Date }) {
  const r = await prisma.payment.aggregate({
    where: {
      clientId: filters.clientId,
      paidAt: filters.paidFrom || filters.paidTo ? { gte: filters.paidFrom, lte: filters.paidTo } : undefined,
    },
    _sum: { amount: true },
  });
  return Number(r._sum.amount ?? 0);
}

export async function findActiveOrders() {
  return prisma.order.findMany({
    where: {
      status: {
        in: [OrderStatus.RECEIVED, OrderStatus.IN_PROCESS, OrderStatus.READY, OrderStatus.PARTIAL_DELIVERY],
      },
    },
    include: {
      client: { select: { id: true, name: true } },
      garments: { select: { requiresLeonPlant: true, estimatedReturnDate: true, deliveryStatus: true } },
    },
  });
}

export async function findLeonTransitGarments(limit = 20) {
  return prisma.orderGarment.findMany({
    where: {
      requiresLeonPlant: true,
      deliveryStatus: GarmentDeliveryStatus.PENDING,
      estimatedReturnDate: { not: null },
    },
    include: {
      order: { select: { folio: true, client: { select: { name: true } } } },
      priceItem: { select: { name: true } },
    },
    orderBy: { estimatedReturnDate: 'asc' },
    take: limit,
  });
}

export async function findActiveClients() {
  return prisma.client.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function clientHasPortalUser(clientId: string) {
  const c = await prisma.client.findUnique({ where: { id: clientId }, include: { portalUser: true } });
  return !!c?.portalUser;
}
