import { Router } from 'express';
import { GarmentDeliveryStatus, IncidentStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertOwner, isOrderDueSoon, isOrderOverdue } from '../utils/access';

const router = Router();

router.get('/', requireAuth, requirePermissions('dashboard:read'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59);

    const activeOrders = await prisma.order.findMany({
      where: {
        status: {
          in: [
            OrderStatus.RECEIVED,
            OrderStatus.IN_PROCESS,
            OrderStatus.READY,
            OrderStatus.PARTIAL_DELIVERY,
          ],
        },
      },
      include: {
        client: { select: { id: true, name: true } },
        garments: {
          select: { requiresLeonPlant: true, estimatedReturnDate: true, deliveryStatus: true },
        },
      },
    });

    const overdue = activeOrders.filter((o) => isOrderOverdue(o.promisedDeliveryDate));
    const dueSoon = activeOrders.filter(
      (o) => !isOrderOverdue(o.promisedDeliveryDate) && isOrderDueSoon(o.promisedDeliveryDate),
    );

    const leonTransit = await prisma.orderGarment.findMany({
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
      take: 20,
    });

    const openIncidents = await prisma.incident.count({ where: { status: IncidentStatus.OPEN } });

    const currentMonthRevenue = await prisma.orderGarment.aggregate({
      where: { deliveryStatus: GarmentDeliveryStatus.DELIVERED, deliveredAt: { gte: monthStart } },
      _sum: { lineTotal: true },
    });
    const prevMonthRevenue = await prisma.orderGarment.aggregate({
      where: {
        deliveryStatus: GarmentDeliveryStatus.DELIVERED,
        deliveredAt: { gte: prevMonthStart, lte: prevMonthEnd },
      },
      _sum: { lineTotal: true },
    });

    const allDelivered = await prisma.orderGarment.aggregate({
      where: { deliveryStatus: GarmentDeliveryStatus.DELIVERED },
      _sum: { lineTotal: true },
    });
    const allPaid = await prisma.payment.aggregate({ _sum: { amount: true } });

    res.json({
      activeOrdersToday: activeOrders.length,
      overdueCount: overdue.length,
      overdueOrders: overdue.map((o) => ({
        id: o.id,
        folio: o.folio,
        clientName: o.client.name,
        promisedDeliveryDate: o.promisedDeliveryDate,
      })),
      dueSoonCount: dueSoon.length,
      leonTransit,
      openIncidents,
      totalReceivable:
        Number(allDelivered._sum.lineTotal ?? 0) - Number(allPaid._sum.amount ?? 0),
      currentMonthRevenue: Number(currentMonthRevenue._sum.lineTotal ?? 0),
      previousMonthRevenue: Number(prevMonthRevenue._sum.lineTotal ?? 0),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
