import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { JwtPayload } from '../types';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña requeridos' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user?.active) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.code,
      clientId: user.clientId,
    };

    const accessToken = jwt.sign(
      payload,
      process.env.JWT_SECRET ?? 'change_this_in_production_please',
      { expiresIn: '7d' },
    );

    res.json({
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.code,
        clientId: user.clientId,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true,
        name: true,
        email: true,
        clientId: true,
        active: true,
        role: { select: { code: true, name: true, permissions: true } },
        client: { select: { id: true, name: true } },
      },
    });
    res.json(user);
  } catch (e) {
    next(e);
  }
});

export default router;
