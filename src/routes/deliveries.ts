import { Router } from 'express';
import { GarmentDeliveryStatus } from '@prisma/client';
import { db } from '../db';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertClientAccess } from '../utils/access';

const router = Router();

router.post('/', requireAuth, requirePermissions('delivery:write'), async (req: AuthRequest, res, next) => {
  try {
    const { orderId, checklist, onTime, notes } = req.body;
    const order = await db.findOrderRawById(orderId);
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);

    const garments = await db.findGarmentsByOrderId(orderId);
    if (checklist.length !== garments.length) {
      return res.status(400).json({ message: 'Debe confirmar todas las prendas' });
    }

    const result = await db.createDeliveryTransaction(
      orderId,
      req.user!.sub,
      !!onTime,
      notes ?? null,
      checklist as Array<{ garmentId: string; status: GarmentDeliveryStatus }>,
    );
    res.status(201).json(result);
  } catch (e) {
    next(e);
  }
});

export default router;
