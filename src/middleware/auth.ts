import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User';

interface AuthRequest extends Request {
  user?: IUser;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      res.status(401).json({
        message: 'Access denied. No token provided.',
        status: 'Unauthorized'
      });
      return;
    }

    const jwtSecret = process.env['JWT_SECRET'] || 'fallback-secret-key';
    const decoded = jwt.verify(token, jwtSecret) as { userId: string };
    
    const user = await User.findById(decoded.userId);
    if (!user) {
      res.status(401).json({
        message: 'Invalid token. User not found.',
        status: 'Unauthorized'
      });
      return;
    }

    if (user.status !== 'active') {
      res.status(403).json({
        message: `Account is ${user.status}. Access denied.`,
        status: 'Forbidden',
        error: `User status: ${user.status}`
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({
      message: 'Invalid token.',
      status: 'Unauthorized',
      error: 'Token verification failed'
    });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({
      message: 'Admin access required.',
      status: 'Forbidden',
      error: 'Insufficient privileges'
    });
    return;
  }
  next();
}; 