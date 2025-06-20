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

router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!._id;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    const collections = await Collection.find({ userId })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit);

    const collectionsWithCount = await Promise.all(
      collections.map(async (collection) => {
        const flashcardCount = await Flashcard.countDocuments({ collectionId: collection._id });
        return {
          ...collection.toObject(),
          flashcardCount
        };
      })
    );

    const total = await Collection.countDocuments({ userId });

    res.json({
      message: 'Collections retrieved successfully',
      status: 'OK',
      data: {
        collections: collectionsWithCount,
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
      message: 'Error retrieving collections',
      status: 'ServerSideError',
      error: 'Internal server error'
    });
  }
});

router.post('/',
  body('name')
    .isLength({ min: 1, max: 100 })
    .withMessage('Collection name must be 1-100 characters')
    .trim(),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters')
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
      const { name, description } = req.body;

      const existingCollection = await Collection.findOne({ userId, name });
      if (existingCollection) {
        res.status(409).json({
          message: 'Collection with this name already exists',
          status: 'Conflict',
          error: 'Collection name must be unique'
        });
        return;
      }

      const collection = new Collection({
        name,
        description,
        userId
      });

      await collection.save();

      res.status(201).json({
        message: 'Collection created successfully',
        status: 'Created',
        data: {
          collection: {
            ...collection.toObject(),
            flashcardCount: 0
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error creating collection',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.get('/:collectionId',
  param('collectionId').isMongoId().withMessage('Valid collection ID required'),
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

      const collection = await Collection.findOne({ _id: collectionId, userId });
      if (!collection) {
        res.status(404).json({
          message: 'Collection not found',
          status: 'NotFound',
          error: 'Collection does not exist or access denied'
        });
        return;
      }

      const flashcards = await Flashcard.find({ collectionId }).sort({ createdAt: 1 });

      res.json({
        message: 'Collection retrieved successfully',
        status: 'OK',
        data: {
          collection: collection.toObject(),
          flashcards
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error retrieving collection',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.put('/:collectionId',
  param('collectionId').isMongoId().withMessage('Valid collection ID required'),
  body('name')
    .isLength({ min: 1, max: 100 })
    .withMessage('Collection name must be 1-100 characters')
    .trim(),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters')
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
      const { name, description } = req.body;

      const collection = await Collection.findOne({ _id: collectionId, userId });
      if (!collection) {
        res.status(404).json({
          message: 'Collection not found',
          status: 'NotFound',
          error: 'Collection does not exist or access denied'
        });
        return;
      }

      if (name !== collection.name) {
        const existingCollection = await Collection.findOne({ userId, name });
        if (existingCollection) {
          res.status(409).json({
            message: 'Collection with this name already exists',
            status: 'Conflict',
            error: 'Collection name must be unique'
          });
          return;
        }
      }

      collection.name = name;
      collection.description = description;
      await collection.save();

      const flashcardCount = await Flashcard.countDocuments({ collectionId });

      res.json({
        message: 'Collection updated successfully',
        status: 'OK',
        data: {
          collection: {
            ...collection.toObject(),
            flashcardCount
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error updating collection',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

router.delete('/:collectionId',
  param('collectionId').isMongoId().withMessage('Valid collection ID required'),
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

      const collection = await Collection.findOne({ _id: collectionId, userId });
      if (!collection) {
        res.status(404).json({
          message: 'Collection not found',
          status: 'NotFound',
          error: 'Collection does not exist or access denied'
        });
        return;
      }

      await Flashcard.deleteMany({ collectionId });
      
      await Collection.findByIdAndDelete(collectionId);

      res.json({
        message: 'Collection and all its flashcards deleted successfully',
        status: 'OK',
        data: {
          deletedCollection: {
            id: collection._id,
            name: collection.name
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        message: 'Error deleting collection',
        status: 'ServerSideError',
        error: 'Internal server error'
      });
    }
  }
);

export default router; 