import { Router } from 'express';
import { db } from '../db';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertOwner, resolveClientScope } from '../utils/access';

const router = Router();

router.get('/', requireAuth, requirePermissions('payment:read'), async (req: AuthRequest, res, next) => {
  try {
    const clientId = resolveClientScope(
      req.user!.role,
      req.user!.clientId,
      req.query.clientId as string | undefined,
    );
    const payments = await db.findPayments(clientId);
    res.json(payments);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('payment:write'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const { clientId, amount, method, reference, paidAt, weekEndingDate, notes } = req.body;

    const payment = await db.createPayment({
      clientId,
      amount,
      method,
      reference,
      paidAt: paidAt ? new Date(paidAt) : new Date(),
      weekEndingDate: weekEndingDate ? new Date(weekEndingDate) : null,
      notes,
      registeredByUserId: req.user!.sub,
    });
    res.status(201).json(payment);
  } catch (e) {
    next(e);
  }
});

export default router;
