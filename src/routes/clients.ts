import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertClientAccess } from '../utils/access';

const router = Router();
const include = {
  deliverySchedules: true,
  portalUser: { select: { id: true, name: true, email: true, active: true } },
  _count: { select: { orders: true } },
};

router.get('/', requireAuth, requirePermissions('client:read'), async (req: AuthRequest, res, next) => {
  try {
    const user = req.user!;
    const clients = await prisma.client.findMany({
      where: user.clientId ? { id: user.clientId, active: true } : undefined,
      include,
      orderBy: { name: 'asc' },
    });
    res.json(clients);
  } catch (e) {
    next(e);
  }
});

router.get('/:id', requireAuth, requirePermissions('client:read'), async (req: AuthRequest, res, next) => {
  try {
    assertClientAccess(req.user!.role, req.user!.clientId, req.params.id);
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include,
    });
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });
    res.json(client);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('client:write'), async (req, res, next) => {
  try {
    const { deliverySchedules, ...data } = req.body;
    const client = await prisma.client.create({
      data: {
        ...data,
        deliverySchedules: deliverySchedules?.length
          ? { create: deliverySchedules }
          : undefined,
      },
      include,
    });
    res.status(201).json(client);
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', requireAuth, requirePermissions('client:write'), async (req: AuthRequest, res, next) => {
  try {
    assertClientAccess(req.user!.role, req.user!.clientId, req.params.id);
    const { deliverySchedules, ...data } = req.body;

    const client = await prisma.$transaction(async (tx) => {
      if (deliverySchedules) {
        await tx.clientDeliverySchedule.deleteMany({ where: { clientId: req.params.id } });
        if (deliverySchedules.length > 0) {
          await tx.clientDeliverySchedule.createMany({
            data: deliverySchedules.map((s: { dayOfWeek: string; deliveryTime: string }) => ({
              ...s,
              clientId: req.params.id,
            })),
          });
        }
      }
      return tx.client.update({
        where: { id: req.params.id },
        data,
        include,
      });
    });
    res.json(client);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/portal-user', requireAuth, requirePermissions('client:write', 'user:write'), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: { portalUser: true },
    });
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });
    if (client.portalUser) {
      return res.status(400).json({ message: 'El cliente ya tiene usuario de portal' });
    }

    const clientRole = await prisma.role.findUniqueOrThrow({ where: { code: 'CLIENT' } });
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { name, email, passwordHash, roleId: clientRole.id, clientId: req.params.id },
      select: { id: true, name: true, email: true, active: true, clientId: true },
    });
    res.status(201).json(user);
  } catch (e) {
    next(e);
  }
});

export default router;
