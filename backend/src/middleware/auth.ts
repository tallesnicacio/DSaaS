import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';

interface JwtPayload {
  userId: string;
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({ error: 'Token não fornecido' });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'default-secret'
    ) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user || !user.active) {
      res.status(401).json({ error: 'Usuário não autorizado' });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token inválido' });
  }
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Acesso negado. Requer privilégios de administrador' });
    return;
  }
  next();
};

export const requireSupplier = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== 'SUPPLIER') {
    res.status(403).json({ error: 'Acesso negado. Requer privilégios de fornecedor' });
    return;
  }

  if (!req.user.supplierId) {
    res.status(403).json({ error: 'Usuário fornecedor sem supplier associado' });
    return;
  }

  next();
};

export const requireAdminOrSupplier = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPPLIER') {
    res.status(403).json({ error: 'Acesso negado' });
    return;
  }
  next();
};

// Alias para compatibilidade
export const authenticateToken = authenticate;
