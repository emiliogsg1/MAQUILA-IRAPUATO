import { Router } from 'express';
import { GarmentDeliveryStatus } from '@prisma/client';
import { db } from '../db';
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

    const client = await db.findClientById(clientId);
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });

    const deliveredGarments = await db.findGarmentsDelivered({
      clientId,
      deliveryStatus: GarmentDeliveryStatus.DELIVERED,
      deliveredFrom: start,
      deliveredTo: end,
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

    const payments = await db.findPayments(clientId);
    const weekPayments = payments.filter(
      (p) => p.paidAt >= start && p.paidAt <= end,
    );

    const totalDelivered = [...orderMap.values()].reduce((s, o) => s + o.total, 0);
    const totalPaid = weekPayments.reduce((s, p) => s + Number(p.amount), 0);

    const lifetimeDelivered = await db.sumGarmentLineTotals({
      clientId,
      deliveryStatus: GarmentDeliveryStatus.DELIVERED,
    });
    const lifetimePaid = await db.sumPayments({ clientId });

    res.json({
      clientId,
      clientName: client.name,
      weekEndingDate: weekEndingDate.toISOString().slice(0, 10),
      deliveredOrders: [...orderMap.values()],
      totalDelivered,
      payments: weekPayments.map((p) => ({
        id: p.id,
        amount: Number(p.amount),
        method: p.method,
        paidAt: p.paidAt.toISOString(),
        reference: p.reference,
      })),
      totalPaid,
      weekBalance: totalDelivered - totalPaid,
      lifetimeBalance: lifetimeDelivered - lifetimePaid,
    });
  } catch (e) {
    next(e);
  }
});

router.get('/balances', requireAuth, requirePermissions('account:read', 'dashboard:read'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const clients = await db.findActiveClients();

    const balances = await Promise.all(
      clients.map(async (client) => {
        const totalDelivered = await db.sumGarmentLineTotals({
          clientId: client.id,
          deliveryStatus: GarmentDeliveryStatus.DELIVERED,
        });
        const totalPaid = await db.sumPayments({ clientId: client.id });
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
