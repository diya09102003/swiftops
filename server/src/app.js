import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { riderRoutes } from './routes/riderRoutes.js';
import { passwordRoutes } from './routes/passwordRoutes.js';
import { copilotRoutes } from './routes/copilotRoutes.js';
import { hubRoutes } from './routes/hubRoutes.js';
import { requireAuth } from './middleware/requireAuth.js';
import { authRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { fleetRoutes } from './routes/fleetRoutes.js';
import { workspaceRoutes } from './routes/workspaceRoutes.js';
import { orderRoutes } from './routes/orderRoutes.js';

export function createApp(query, notify = () => {}) {
  const app = express();
  if (process.env.APP_URL) app.use(cors({ origin: process.env.APP_URL }));
  app.use(express.json());
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  // Limits failed password guesses and signup spam
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: { error: 'Too many attempts. Try again in 15 minutes.' } });
  app.use(['/api/auth/login', '/api/auth/signup'], limiter);
  app.use('/api/auth/forgot', rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 }));
  app.use('/api/auth', authRoutes(query), passwordRoutes(query));
  app.use('/api/rider', riderRoutes(query, notify));
  // Protects the AI quota from repeated clicks
  app.use('/api/copilot', requireAuth, rateLimit({ windowMs: 60 * 1000, limit: 5, message: { error: 'Please wait a minute before asking again.' } }), copilotRoutes(query));
  app.use('/api/hubs', requireAuth, hubRoutes(query, notify));
  app.use('/api/dashboard', requireAuth, dashboardRoutes(query));
  app.use('/api/riders', requireAuth, fleetRoutes(query, notify));
  app.use('/api/workspace', requireAuth, workspaceRoutes(query, notify));
  app.use('/api/orders', requireAuth, orderRoutes(query, notify));
  // In production the same server also serves the built frontend
  const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile('index.html', { root: dist }, (err) => err && res.sendStatus(404)));
  return app;
}
