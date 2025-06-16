import express from 'express';
import { param, body, validationResult } from 'express-validator';
import User from '../models/User';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);
router.use(requireAdmin);

router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    const users = await User.find({}, '-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments();

    res.json({
      message: 'Users retrieved successfully',
      status: 'OK',
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error retrieving users',
      status: 'ServerSideError',
      error: 'Internal server error'
    });
  }
});

router.patch('/users/:userId/ban', 
  param('userId').isMongoId().withMessage('Valid user ID required'),
  body('reason').optional().isString().withMessage('Reason must be a string'),
  async (req, res) => {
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

      const { userId } = req.params;
      const { reason } = req.body;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          message: 'User not found',
          status: 'NotFound',
          error: 'User does not exist'
        });
        return;
      }

      if (user.role === 'admin') {
        res.status(403).json({
          message: 'Cannot ban admin users',
          status: 'Forbidden',
          error: 'Admin users cannot be banned'
        });
        return;
      }

      user.status = 'banned';
      await user.save();

      res.json({
        message: `User ${user.username} has been banned${reason ? ` for: ${reason}` : ''}`,
        status: 'OK',
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            status: user.status
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error banning user',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.patch('/users/:userId/suspend',
  param('userId').isMongoId().withMessage('Valid user ID required'),
  body('reason').optional().isString().withMessage('Reason must be a string'),
  async (req, res) => {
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

      const { userId } = req.params;
      const { reason } = req.body;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          message: 'User not found',
          status: 'NotFound',
          error: 'User does not exist'
        });
        return;
      }

      if (user.role === 'admin') {
        res.status(403).json({
          message: 'Cannot suspend admin users',
          status: 'Forbidden',
          error: 'Admin users cannot be suspended'
        });
        return;
      }

      user.status = 'suspended';
      await user.save();

      res.json({
        message: `User ${user.username} has been suspended${reason ? ` for: ${reason}` : ''}`,
        status: 'OK',
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            status: user.status
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error suspending user',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.patch('/users/:userId/activate',
  param('userId').isMongoId().withMessage('Valid user ID required'),
  async (req, res) => {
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

      const { userId } = req.params;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          message: 'User not found',
          status: 'NotFound',
          error: 'User does not exist'
        });
        return;
      }

      user.status = 'active';
      await user.save();

      res.json({
        message: `User ${user.username} has been reactivated`,
        status: 'OK',
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            status: user.status
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error reactivating user',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

export default router; 