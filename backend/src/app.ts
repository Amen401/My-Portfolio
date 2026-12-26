import express from 'express';
import cors from 'cors';
import * as helmetNs from 'helmet';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { apiLimiter } from './middlewares/rateLimiters.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { AppError } from './utils/errors.js';

type HelmetFactory = (options?: Readonly<helmetNs.HelmetOptions>) => express.RequestHandler;

/**
 * Resolves Helmet's callable middleware factory across Node ESM, CommonJS, and
 * Vercel's @vercel/node TypeScript compiler (where default export typing can
 * degrade to a non-callable namespace object).
 */
function resolveHelmet(): HelmetFactory {
  const candidate = helmetNs as unknown;
  if (typeof candidate === 'function') {
    return candidate as HelmetFactory;
  }
  const mod = candidate as { default?: unknown };
  if (typeof mod.default === 'function') {
    return mod.default as HelmetFactory;
  }
  throw new TypeError('Unable to resolve callable helmet middleware export.');
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy !== false) {
    app.set('trust proxy', env.trustProxy);
  }

  const helmet = resolveHelmet();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError(403, 'Origin not allowed by CORS policy.'));
      },
      credentials: true,
    }),
  );

  // Lightweight request observability logger (never logs headers, tokens, or bodies)
  if (env.NODE_ENV !== 'test') {
    app.use((req, res, next) => {
      const start = process.hrtime.bigint();
      res.on('finish', () => {
        const ms = Number(process.hrtime.bigint() - start) / 1_000_000;
        console.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${ms.toFixed(1)}ms`);
      });
      next();
    });
  }

  app.use(express.json({ limit: '100kb' }));

  app.use('/api', apiLimiter, apiRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
