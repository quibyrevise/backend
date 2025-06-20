import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/database';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import collectionRoutes from './routes/collections';
import flashcardRoutes from './routes/flashcards';

dotenv.config();

const app = express();
const PORT = process.env['PORT'] || 3000;

connectDB();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/', (req, res) => {
  res.json({
    message: 'Running with no errors.',
    status: 'OK'
  });
});

app.get('/health', (req, res) => {
  res.json({
    message: `Server is healthy at ${new Date().toISOString()}`,
    status: 'OK'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/flashcards', flashcardRoutes);

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err.message);
  res.status(500).json({
    message: process.env['NODE_ENV'] === 'development' ? err.message : 'Internal Server Error',
    status: 'ServerSideError',
    error: `${err.message}`
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    message: `Route ${req.originalUrl} not found`,
    status: 'NotFound',
    error: `${req.originalUrl} not found`
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env['NODE_ENV'] || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Auth API: http://localhost:${PORT}/api/auth`);
  console.log(`⚡ Admin API: http://localhost:${PORT}/api/admin`);
  console.log(`📚 Collections API: http://localhost:${PORT}/api/collections`);
  console.log(`🗂️ Flashcards API: http://localhost:${PORT}/api/flashcards`);
});

export default app; 