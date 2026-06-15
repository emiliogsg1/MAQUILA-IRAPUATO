import { Router } from 'express';
import { db } from '../db';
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
    const incidents = await db.findIncidents(clientId);
    res.json(incidents);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('incident:write'), async (req: AuthRequest, res, next) => {
  try {
    const { orderId, garmentId, tagNumber, type, description } = req.body;
    const order = await db.findOrderRawById(orderId);
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, order.clientId);

    const incident = await db.createIncident({
      orderId,
      garmentId,
      tagNumber,
      type,
      description,
      reportedByUserId: req.user!.sub,
    });
    res.status(201).json(incident);
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/resolve', requireAuth, requirePermissions('incident:write'), async (req: AuthRequest, res, next) => {
  try {
    const incident = await db.findIncidentById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incidencia no encontrada' });
    assertClientAccess(req.user!.role, req.user!.clientId, incident.order!.clientId);

    const updated = await db.resolveIncident(req.params.id, req.body.resolutionNotes);
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

export default router;
