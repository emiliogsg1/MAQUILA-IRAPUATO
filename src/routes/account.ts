import { Router } from 'express';
import { GarmentDeliveryStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import {
  assertClientAccess,
  assertOwner,
  getFridayOfWeek,
  getWeekRange,
  resolveClientScope,
} from '../utils/access';

const router = Router();

router.get('/weekly', requireAuth, requirePermissions('account:read'), async (req: AuthRequest, res, next) => {
  try {
    const clientId = resolveClientScope(
      req.user!.role,
      req.user!.clientId,
      req.query.clientId as string | undefined,
    );
    if (!clientId) return res.status(400).json({ message: 'Se requiere clientId' });
    assertClientAccess(req.user!.role, req.user!.clientId, clientId);

    const weekEndingDate = req.query.weekEnding
      ? new Date(req.query.weekEnding as string)
      : getFridayOfWeek(new Date());
    const { start, end } = getWeekRange(weekEndingDate);

    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });

    const deliveredGarments = await prisma.orderGarment.findMany({
      where: {
        deliveryStatus: GarmentDeliveryStatus.DELIVERED,
        deliveredAt: { gte: start, lte: end },
        order: { clientId },
      },
      include: {
        order: { select: { id: true, folio: true } },
        priceItem: { select: { name: true, specification: true } },
      },
    });

    const orderMap = new Map<string, {
      orderId: string;
      folio: string;
      deliveredAt: string;
      total: number;
      garments: Array<{ tagNumber: string; name: string; specification: string | null; quantity: number; lineTotal: number }>;
    }>();

    for (const g of deliveredGarments) {
      if (!orderMap.has(g.orderId)) {
        orderMap.set(g.orderId, {
          orderId: g.order.id,
          folio: g.order.folio,
          deliveredAt: g.deliveredAt!.toISOString(),
          total: 0,
          garments: [],
        });
      }
      const entry = orderMap.get(g.orderId)!;
      const lineTotal = Number(g.lineTotal);
      entry.total += lineTotal;
      entry.garments.push({
        tagNumber: g.tagNumber,
        name: g.priceItem.name,
        specification: g.priceItem.specification,
        quantity: g.quantity,
        lineTotal,
      });
    }

    const payments = await prisma.payment.findMany({
      where: { clientId, paidAt: { gte: start, lte: end } },
      orderBy: { paidAt: 'asc' },
    });

    const totalDelivered = [...orderMap.values()].reduce((s, o) => s + o.total, 0);
    const totalPaid = payments.reduce((s, p) => s + Number(p.amount), 0);

    const lifetimeDelivered = await prisma.orderGarment.aggregate({
      where: { deliveryStatus: GarmentDeliveryStatus.DELIVERED, order: { clientId } },
      _sum: { lineTotal: true },
    });
    const lifetimePaid = await prisma.payment.aggregate({
      where: { clientId },
      _sum: { amount: true },
    });

    res.json({
      clientId,
      clientName: client.name,
      weekEndingDate: weekEndingDate.toISOString().slice(0, 10),
      deliveredOrders: [...orderMap.values()],
      totalDelivered,
      payments: payments.map((p) => ({
        id: p.id,
        amount: Number(p.amount),
        method: p.method,
        paidAt: p.paidAt.toISOString(),
        reference: p.reference,
      })),
      totalPaid,
      weekBalance: totalDelivered - totalPaid,
      lifetimeBalance:
        Number(lifetimeDelivered._sum.lineTotal ?? 0) - Number(lifetimePaid._sum.amount ?? 0),
    });
  } catch (e) {
    next(e);
  }
});

router.get('/balances', requireAuth, requirePermissions('account:read', 'dashboard:read'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const clients = await prisma.client.findMany({ where: { active: true }, orderBy: { name: 'asc' } });

    const balances = await Promise.all(
      clients.map(async (client) => {
        const delivered = await prisma.orderGarment.aggregate({
          where: { deliveryStatus: GarmentDeliveryStatus.DELIVERED, order: { clientId: client.id } },
          _sum: { lineTotal: true },
        });
        const paid = await prisma.payment.aggregate({
          where: { clientId: client.id },
          _sum: { amount: true },
        });
        const totalDelivered = Number(delivered._sum.lineTotal ?? 0);
        const totalPaid = Number(paid._sum.amount ?? 0);
        return {
          clientId: client.id,
          clientName: client.name,
          totalDelivered,
          totalPaid,
          balance: totalDelivered - totalPaid,
        };
      }),
    );

    res.json({
      clients: balances,
      totalReceivable: balances.reduce((s, b) => s + b.balance, 0),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
