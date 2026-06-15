import { Router } from 'express';
import { GarmentDeliveryStatus } from '@prisma/client';
import { db } from '../db';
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

    const activeOrders = await db.findActiveOrders();

    const overdue = activeOrders.filter((o) => isOrderOverdue(o.promisedDeliveryDate));
    const dueSoon = activeOrders.filter(
      (o) => !isOrderOverdue(o.promisedDeliveryDate) && isOrderDueSoon(o.promisedDeliveryDate),
    );

    const leonTransit = await db.findLeonTransitGarments(20);
    const openIncidents = await db.countOpenIncidents();

    const currentMonthRevenue = await db.sumGarmentLineTotals({
      deliveryStatus: GarmentDeliveryStatus.DELIVERED,
      deliveredFrom: monthStart,
    });
    const prevMonthRevenue = await db.sumGarmentLineTotals({
      deliveryStatus: GarmentDeliveryStatus.DELIVERED,
      deliveredFrom: prevMonthStart,
      deliveredTo: prevMonthEnd,
    });

    const allDelivered = await db.sumGarmentLineTotals({
      deliveryStatus: GarmentDeliveryStatus.DELIVERED,
    });
    const allPaid = await db.sumPayments({});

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
      totalReceivable: allDelivered - allPaid,
      currentMonthRevenue,
      previousMonthRevenue: prevMonthRevenue,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
