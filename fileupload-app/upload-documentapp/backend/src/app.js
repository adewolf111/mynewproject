import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/index.js';
import { router } from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin.split(',').map((s) => s.trim()) }));
  app.use(morgan('dev'));
  app.use(express.json({ limit: '5mb' }));

  app.use('/api', router);

  // Error handlers must be registered last.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
