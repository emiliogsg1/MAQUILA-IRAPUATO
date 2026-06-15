import { Router } from 'express';
import { IncidentStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertClientAccess, resolveClientScope } from '../utils/access';

const router = Router();

router.get('/', requireAuth, requirePermissions('incident:read'), async (req: AuthRequest, res, next) => {
  try {
    const clientId = resolveClientScope(
      req.user!.role,
      req.user!.clientId,
      req.query.clientId as string | undefined,
    );
    const incidents = await prisma.incident.findMany({
      where: clientId ? { order: { clientId } } : undefined,
      include: {
        order: { select: { id: true, folio: true, clientId: true } },
        garment: {
          select: {
            id: true,
            tagNumber: true,
            priceItem: { select: { name: true, specification: true } },
          },
        },
        reportedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(incidents);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('incident:write'), async (req: AuthRequest, res, next) => {
  try {
    const { orderId, garmentId, tagNumber, type, description } = req.body;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);

    const incident = await prisma.incident.create({
      data: {
        orderId,
        garmentId: garmentId ?? null,
        tagNumber,
        type,
        description,
        reportedByUserId: req.user!.sub,
      },
      include: { order: { select: { folio: true } }, reportedBy: { select: { name: true } } },
    });
    res.status(201).json(incident);
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/resolve', requireAuth, requirePermissions('incident:write'), async (req: AuthRequest, res, next) => {
  try {
    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id },
      include: { order: true },
    });
    if (!incident) return res.status(404).json({ message: 'Incidencia no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, incident.order.clientId);

    const updated = await prisma.incident.update({
      where: { id: req.params.id },
      data: {
        status: IncidentStatus.RESOLVED,
        resolutionNotes: req.body.resolutionNotes,
        resolvedAt: new Date(),
      },
    });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

export default router;
