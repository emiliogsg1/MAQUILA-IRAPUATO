import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { JwtPayload } from '../types';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No autorizado' });
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET ?? 'change_this_in_production_please',
    ) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, active: true },
    });

    if (!user?.active) {
      return res.status(401).json({ message: 'Usuario inactivo' });
    }

    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: 'Token inválido' });
  }
}

export function requirePermissions(...permissions: string[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: 'No autorizado' });

    const role = await prisma.role.findUnique({ where: { code: req.user.role } });
    if (!role) return res.status(403).json({ message: 'Rol no encontrado' });

    const ok = permissions.every((p) => role.permissions.includes(p));
    if (!ok) return res.status(403).json({ message: 'Permisos insuficientes' });

    next();
  };
}
