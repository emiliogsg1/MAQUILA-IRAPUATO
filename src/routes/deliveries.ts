import { Router } from 'express';
import { GarmentDeliveryStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertClientAccess } from '../utils/access';

const router = Router();

router.post('/', requireAuth, requirePermissions('delivery:write'), async (req: AuthRequest, res, next) => {
  try {
    const { orderId, checklist, onTime, notes } = req.body;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { garments: true },
    });
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);

    if (checklist.length !== order.garments.length) {
      return res.status(400).json({ message: 'Debe confirmar todas las prendas' });
    }

    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.create({
        data: {
          orderId,
          deliveredByUserId: req.user!.sub,
          deliveredAt: now,
          onTime: !!onTime,
          notes: notes ?? null,
          checklist: {
            create: checklist.map((item: { garmentId: string; status: GarmentDeliveryStatus }) => ({
              garmentId: item.garmentId,
              status: item.status,
            })),
          },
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
        (g) =>
          g.deliveryStatus === GarmentDeliveryStatus.MISSING ||
          g.deliveryStatus === GarmentDeliveryStatus.PENDING,
      );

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

      return delivery;
    });

    res.status(201).json(result);
  } catch (e) {
    next(e);
  }
});

export default router;
