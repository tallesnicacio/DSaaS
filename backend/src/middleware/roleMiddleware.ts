import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';

/**
 * Middleware para verificar se o usuário tem uma das roles permitidas
 */
export function requireRole(allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;

    if (!user) {
      return res.status(401).json({ error: 'Não autenticado' });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        error: 'Acesso negado',
        message: `Esta rota requer uma das seguintes roles: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
}
