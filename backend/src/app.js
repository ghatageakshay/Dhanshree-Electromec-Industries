import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import jobRoutes from './routes/jobs.js';
import paymentRoutes from './routes/payments.js';
import publicRoutes from './routes/public.js';
import whatsappRoutes from './routes/whatsapp.js';
import workerRoutes from './routes/worker.js';

export function createApp() {
  const app = express();

  const allowedOrigins = env.corsOrigin.split(',').map((o) => o.trim());

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        if (env.nodeEnv === 'development' && origin.startsWith('http://localhost:')) {
          return cb(null, true);
        }
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'dhanashree-electromech-api',
      phase: 1,
      mockMode: {
        otp: env.mockOtp,
        payments: env.mockPayments,
        whatsapp: env.mockWhatsapp,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/worker', workerRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/whatsapp', whatsappRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use((err, req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}
