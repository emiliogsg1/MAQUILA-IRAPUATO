import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db';
import { AuthRequest, requireAuth, requirePermissions } from '../middleware/auth';
import { assertClientAccess } from '../utils/access';

const router = Router();

router.get('/', requireAuth, requirePermissions('client:read'), async (req: AuthRequest, res, next) => {
  try {
    const user = req.user!;
    const clients = await db.findClients(user.clientId ?? undefined);
    res.json(clients);
  } catch (e) {
    next(e);
  }
});

router.get('/:id', requireAuth, requirePermissions('client:read'), async (req: AuthRequest, res, next) => {
  try {
    assertClientAccess(req.user!.role, req.user!.clientId, req.params.id);
    const client = await db.findClientById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });
    res.json(client);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireAuth, requirePermissions('client:write'), async (req, res, next) => {
  try {
    const { deliverySchedules, ...data } = req.body;
    const client = await db.createClient(data, deliverySchedules);
    res.status(201).json(client);
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', requireAuth, requirePermissions('client:write'), async (req: AuthRequest, res, next) => {
  try {
    assertClientAccess(req.user!.role, req.user!.clientId, req.params.id);
    const { deliverySchedules, ...data } = req.body;
    const client = await db.updateClient(req.params.id, data, deliverySchedules);
    res.json(client);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/portal-user', requireAuth, requirePermissions('client:write', 'user:write'), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const client = await db.findClientById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });
    if (await db.clientHasPortalUser(req.params.id)) {
      return res.status(400).json({ message: 'El cliente ya tiene usuario de portal' });
    }

    const clientRole = await db.findRoleByCode('CLIENT');
    if (!clientRole) return res.status(500).json({ message: 'Rol CLIENT no encontrado' });
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await db.createUser({
      name,
      email,
      passwordHash,
      roleId: clientRole.id,
      clientId: req.params.id,
    });
    res.status(201).json(user);
  } catch (e) {
    next(e);
  }
});

export default router;
