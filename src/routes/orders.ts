import { Router } from 'express';
import { OrderStatus, GarmentDeliveryStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import {
  assertClientAccess,
  isOrderDueSoon,
  isOrderOverdue,
  resolveClientScope,
} from '../utils/access';

const router = Router();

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

function enrichOrder(order: {
  promisedDeliveryDate: Date;
  garments: Array<{
    requiresLeonPlant: boolean;
    estimatedReturnDate: Date | null;
    deliveryStatus: string;
  }>;
  status: string;
}) {
  const hasLeonTransit = order.garments.some(
    (g) =>
      g.requiresLeonPlant &&
      g.deliveryStatus === GarmentDeliveryStatus.PENDING &&
      g.estimatedReturnDate,
  );
  return {
    ...order,
    alerts: {
      overdue:
        order.status !== OrderStatus.DELIVERED && isOrderOverdue(order.promisedDeliveryDate),
      dueSoon:
        order.status !== OrderStatus.DELIVERED && isOrderDueSoon(order.promisedDeliveryDate),
      leonTransit: hasLeonTransit,
    },
  };
}

async function generateFolio(clientId: string) {
  const client = await prisma.client.findUniqueOrThrow({ where: { id: clientId } });
  const slug = client.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `OP-${slug}-${dateStr}`;
  const last = await prisma.order.findFirst({
    where: { folio: { startsWith: prefix } },
    orderBy: { folio: 'desc' },
  });
  let seq = 1;
  if (last) seq = parseInt(last.folio.split('-').pop() ?? '0', 10) + 1;
  return `${prefix}-${String(seq).padStart(4, '0')}`;
}

router.get('/', requireAuth, requirePermissions('order:read'), async (req: AuthRequest, res, next) => {
  try {
    const clientId = resolveClientScope(
      req.user!.role,
      req.user!.clientId,
      req.query.clientId as string | undefined,
    );
    const orders = await prisma.order.findMany({
      where: {
        ...(clientId ? { clientId } : {}),
        ...(req.query.status ? { status: req.query.status as OrderStatus } : {}),
      },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders.map(enrichOrder));
  } catch (e) {
    next(e);
  }
});

router.get('/:id', requireAuth, requirePermissions('order:read'), async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        ...ORDER_INCLUDE,
        deliveries: {
          include: { deliveredBy: { select: { id: true, name: true } }, checklist: true },
          orderBy: { deliveredAt: 'desc' },
        },
        incidents: {
          include: { reportedBy: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);
    res.json(enrichOrder(order));
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('order:write'), async (req: AuthRequest, res, next) => {
  try {
    const { clientId, entryDate, promisedDeliveryDate, notes, garments } = req.body;
    if (!garments?.length) {
      return res.status(400).json({ message: 'La orden debe tener al menos una prenda' });
    }

    const priceItems = await prisma.priceItem.findMany({
      where: { id: { in: garments.map((g: { priceItemId: string }) => g.priceItemId) }, active: true },
    });
    if (priceItems.length !== garments.length) {
      return res.status(400).json({ message: 'Prenda no encontrada en lista de precios' });
    }

    const priceMap = new Map(priceItems.map((p) => [p.id, p]));
    let total = 0;

    const garmentData = garments.map(
      (g: {
        priceItemId: string;
        tagNumber: string;
        quantity: number;
        estimatedReturnDate?: string;
      }) => {
        const item = priceMap.get(g.priceItemId)!;
        const unitPrice = Number(item.price);
        const lineTotal = unitPrice * (g.quantity || 1);
        total += lineTotal;
        if (item.requiresLeonPlant && !g.estimatedReturnDate) {
          throw Object.assign(new Error('Fecha estimada requerida para teñido León'), { status: 400 });
        }
        return {
          priceItemId: g.priceItemId,
          tagNumber: g.tagNumber,
          quantity: g.quantity || 1,
          unitPrice,
          lineTotal,
          requiresLeonPlant: item.requiresLeonPlant,
          estimatedReturnDate: g.estimatedReturnDate ? new Date(g.estimatedReturnDate) : null,
        };
      },
    );

    const folio = await generateFolio(clientId);
    const order = await prisma.order.create({
      data: {
        folio,
        clientId,
        createdByUserId: req.user!.sub,
        entryDate: new Date(entryDate),
        promisedDeliveryDate: new Date(promisedDeliveryDate),
        notes: notes ?? null,
        total,
        garments: { create: garmentData },
      },
      include: ORDER_INCLUDE,
    });
    res.status(201).json(enrichOrder(order));
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/status', requireAuth, requirePermissions('order:write'), async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { garments: true },
    });
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);

    const { status } = req.body;
    if (status === OrderStatus.DELIVERED) {
      const pending = order.garments.filter((g) => g.deliveryStatus === GarmentDeliveryStatus.PENDING);
      const missing = order.garments.filter((g) => g.deliveryStatus === GarmentDeliveryStatus.MISSING);
      if (pending.length || missing.length) {
        return res.status(400).json({ message: 'Checklist incompleto o faltantes pendientes' });
      }
    }

    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: ORDER_INCLUDE,
    });
    res.json(enrichOrder(updated));
  } catch (e) {
    next(e);
  }
});

export default router;
