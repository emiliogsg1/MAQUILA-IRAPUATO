import { Router } from 'express';
import { prisma } from '../lib/prisma';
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
    const payments = await prisma.payment.findMany({
      where: clientId ? { clientId } : undefined,
      include: {
        client: { select: { id: true, name: true } },
        registeredBy: { select: { id: true, name: true } },
      },
      orderBy: { paidAt: 'desc' },
    });
    res.json(payments);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('payment:write'), async (req: AuthRequest, res, next) => {
  try {
    assertOwner(req.user!.role);
    const { clientId, amount, method, reference, paidAt, weekEndingDate, notes } = req.body;

    const payment = await prisma.payment.create({
      data: {
        clientId,
        amount,
        method,
        reference: reference ?? null,
        paidAt: paidAt ? new Date(paidAt) : new Date(),
        weekEndingDate: weekEndingDate ? new Date(weekEndingDate) : null,
        notes: notes ?? null,
        registeredByUserId: req.user!.sub,
      },
      include: { client: { select: { name: true } }, registeredBy: { select: { name: true } } },
    });
    res.status(201).json(payment);
  } catch (e) {
    next(e);
  }
});

export default router;
