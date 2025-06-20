import express, { Request } from 'express';
import { param, body, validationResult } from 'express-validator';
import Collection from '../models/Collection';
import Flashcard from '../models/Flashcard';
import { authenticate } from '../middleware/auth';
import { IUser } from '../models/User';

interface AuthRequest extends Request {
  user?: IUser;
}

const router = express.Router();

router.use(authenticate);

router.post('/collections/:collectionId/flashcards',
  param('collectionId').isMongoId().withMessage('Valid collection ID required'),
  body('front')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Front text must be 1-1000 characters')
    .trim(),
  body('back')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Back text must be 1-1000 characters')
    .trim(),
  async (req: AuthRequest, res) => {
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

      const userId = req.user!._id;
      const { collectionId } = req.params;
      const { front, back } = req.body;

      const collection = await Collection.findOne({ _id: collectionId, userId });
      if (!collection) {
        res.status(404).json({
          message: 'Collection not found',
          status: 'NotFound',
          error: 'Collection does not exist or access denied'
        });
        return;
      }

      const flashcard = new Flashcard({
        front,
        back,
        collectionId,
        userId
      });

      await flashcard.save();

      res.status(201).json({
        message: 'Flashcard created successfully',
        status: 'Created',
        data: {
          flashcard
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error creating flashcard',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.put('/:flashcardId',
  param('flashcardId').isMongoId().withMessage('Valid flashcard ID required'),
  body('front')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Front text must be 1-1000 characters')
    .trim(),
  body('back')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Back text must be 1-1000 characters')
    .trim(),
  async (req: AuthRequest, res) => {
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

      const userId = req.user!._id;
      const { flashcardId } = req.params;
      const { front, back } = req.body;

      const flashcard = await Flashcard.findOne({ _id: flashcardId, userId });
      if (!flashcard) {
        res.status(404).json({
          message: 'Flashcard not found',
          status: 'NotFound',
          error: 'Flashcard does not exist or access denied'
        });
        return;
      }

      flashcard.front = front;
      flashcard.back = back;
      await flashcard.save();

      res.json({
        message: 'Flashcard updated successfully',
        status: 'OK',
        data: {
          flashcard
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error updating flashcard',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.delete('/:flashcardId',
  param('flashcardId').isMongoId().withMessage('Valid flashcard ID required'),
  async (req: AuthRequest, res) => {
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

      const userId = req.user!._id;
      const { flashcardId } = req.params;

      const flashcard = await Flashcard.findOne({ _id: flashcardId, userId });
      if (!flashcard) {
        res.status(404).json({
          message: 'Flashcard not found',
          status: 'NotFound',
          error: 'Flashcard does not exist or access denied'
        });
        return;
      }

      await Flashcard.findByIdAndDelete(flashcardId);

      res.json({
        message: 'Flashcard deleted successfully',
        status: 'OK',
        data: {
          deletedFlashcard: {
            id: flashcard._id,
            front: flashcard.front,
            back: flashcard.back
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error deleting flashcard',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

export default router; 