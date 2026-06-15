import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { JwtPayload } from '../types';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña requeridos' });
    }

    const user = await db.findUserByEmail(email);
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
    const user = await db.findUserById(req.user!.sub, true, true);
    res.json(user);
  } catch (e) {
    next(e);
  }
});

router.post('/change-password', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Contraseña actual y nueva son requeridas' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    const user = await db.findUserByEmail(req.user!.email);
    if (!user?.active) {
      return res.status(401).json({ message: 'Usuario no encontrado' });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ message: 'La contraseña actual no es correcta' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.updateUserPassword(user.id, passwordHash);

    res.json({ message: 'Contraseña actualizada' });
  } catch (e) {
    next(e);
  }
});

export default router;
