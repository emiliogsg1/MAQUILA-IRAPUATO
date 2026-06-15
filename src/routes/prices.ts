import { Router } from 'express';
import { PriceCategory } from '@prisma/client';
import { db } from '../db';
import { requireAuth, requirePermissions } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, requirePermissions('price:read'), async (req, res, next) => {
  try {
    const category = req.query.category as PriceCategory | undefined;
    const items = await db.findPrices(category);
    res.json(items);
  } catch (e) {
    next(e);
  }
});

export default router;
