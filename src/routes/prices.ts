import { Router } from 'express';
import { PriceCategory } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, requirePermissions('price:read'), async (_req, res, next) => {
  try {
    const category = _req.query.category as PriceCategory | undefined;
    const items = await prisma.priceItem.findMany({
      where: { active: true, ...(category ? { category } : {}) },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    res.json(items);
  } catch (e) {
    next(e);
  }
});

export default router;
