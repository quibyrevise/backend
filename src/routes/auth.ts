import express, { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import User from '../models/User';

const router = express.Router();

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    message: 'Too many authentication attempts. Try again later.',
    status: 'RateLimited',
    error: 'Rate limit exceeded'
  }
});

const signupValidation = [
  body('username')
    .isLength({ min: 3, max: 20 })
    .withMessage('Username must be 3-20 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required')
];

const generateToken = (userId: string): string => {
  const jwtSecret = process.env['JWT_SECRET'] || 'fallback-secret-key';
  return jwt.sign({ userId }, jwtSecret, { expiresIn: '7d' });
};

router.post('/signup', authLimit, signupValidation, async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        message: 'Validation failed',
        status: 'ValidationError',
        error: errors.array().map(err => err.msg).join(', ')
      });
      return;
    }

    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      res.status(409).json({
        message: 'User already exists with this email or username',
        status: 'Conflict',
        error: 'User exists'
      });
      return;
    }

    const user = new User({ username, email, password });
    await user.save();

    const token = generateToken((user._id as any).toString());

    res.status(201).json({
      message: 'User created successfully',
      status: 'Created',
      data: {
        token,
        user: {
          id: user._id as any,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      message: 'Server error during signup',
      status: 'ServerSideError',
      error: 'Internal server error'
    });
  }
});

router.post('/login', authLimit, loginValidation, async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        message: 'Validation failed',
        status: 'ValidationError',
        error: errors.array().map(err => err.msg).join(', ')
      });
      return;
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({
        message: 'Invalid email or password',
        status: 'Unauthorized',
        error: 'Authentication failed'
      });
      return;
    }

    if (user.status !== 'active') {
      res.status(403).json({
        message: `Account is ${user.status}. Contact support for assistance.`,
        status: 'Forbidden',
        error: `Account ${user.status}`
      });
      return;
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      res.status(401).json({
        message: 'Invalid email or password',
        status: 'Unauthorized',
        error: 'Authentication failed'
      });
      return;
    }

    const token = generateToken((user._id as any).toString());

    res.status(200).json({
      message: 'Login successful',
      status: 'OK',
      data: {
        token,
        user: {
          id: user._id as any,
          username: user.username,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      message: 'Server error during login',
      status: 'ServerSideError',
      error: 'Internal server error'
    });
  }
});

export default router; 