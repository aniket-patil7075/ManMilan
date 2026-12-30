import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import adminRoutes from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import chatsRoutes from './routes/chats.routes';
import matchesRoutes from './routes/matches.routes';
import mutesRoutes from './routes/mutes.routes';
import notificationsRoutes from './routes/notifications.routes';
import plansRoutes from './routes/plans.routes';
import profilesRoutes from './routes/profiles.routes';
import referralsRoutes from './routes/referrals.routes';
import reportsRoutes from './routes/reports.routes';
import supportRoutes from './routes/support.routes';
import walletRoutes from './routes/wallet.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins.length > 0 ? env.corsOrigins : '*',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: 'manmilan-backend',
      environment: env.NODE_ENV,
      supabaseConfigured: env.isSupabaseConfigured,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/profiles', profilesRoutes);
  app.use('/api/v1/matches', matchesRoutes);
  app.use('/api/v1/mutes', mutesRoutes);
  app.use('/api/v1/chats', chatsRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/plans', plansRoutes);
  app.use('/api/v1/wallet', walletRoutes);
  app.use('/api/v1/referrals', referralsRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/support', supportRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
