/**
 * app.js - Express application factory for the CodeCraftHub API.
 *
 * Keeping the app separate from the listener (server.js) means tests can
 * import the app without binding a port.
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const coursesRouter = require('./courses.routes');
const { statsHandler } = require('./stats');
const { error } = require('./responses');

function createApp() {
  const app = express();

  app.disable('x-powered-by');

  // ------------------------------------------------------------------ CORS
  // The Bolt-generated dashboard may be opened from file://, a preview host,
  // or localhost:3000 - so by default we allow any origin. Set CORS_ORIGINS
  // to a comma-separated allowlist to lock it down.
  const allowAll = config.corsOrigins.includes('*');
  const corsOptions = {
    origin: allowAll ? '*' : (origin, callback) => {
      if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    maxAge: 86400
  };
  app.use(cors(corsOptions));

  // ------------------------------------------------------------- body parse
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false }));

  // Simple request logger (quiet during tests).
  if (process.env.NODE_ENV !== 'test') {
    app.use((req, res, next) => {
      const started = Date.now();
      res.on('finish', () => {
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - started}ms)`);
      });
      next();
    });
  }

  // ------------------------------------------------------- static dashboard
  // Serving /public lets you browse the dashboard at http://localhost:5000/
  // as well as opening public/index.html directly from the file system.
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // ----------------------------------------------------------------- health
  app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok', uptime: process.uptime() } });
  });

  app.get('/api', (req, res) => {
    res.json({
      success: true,
      data: {
        name: 'CodeCraftHub API',
        version: '1.0.0',
        statuses: config.statuses,
        endpoints: [
          'GET    /api/courses',
          'GET    /api/courses/:id',
          'POST   /api/courses',
          'PUT    /api/courses/:id',
          'PATCH  /api/courses/:id',
          'DELETE /api/courses/:id',
          'GET    /api/stats',
          'GET    /health'
        ]
      }
    });
  });

  // ----------------------------------------------------------------- routes
  app.get('/api/stats', statsHandler);
  app.use('/api/courses', coursesRouter);
  app.get('/', (req, res, next) => {
    // express.static already handles /index.html; fall through when absent.
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'), (err) => {
      if (err) next();
    });
  });

  // -------------------------------------------------------------- 404 / 500
  app.use((req, res) => {
    error(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} does not exist.`);
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // Malformed JSON from express.json()
    if (err.type === 'entity.parse.failed') {
      return error(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }
    if (err.type === 'entity.too.large') {
      return error(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
    }
    if (/not allowed by CORS/.test(err.message || '')) {
      return error(res, 403, 'CORS_NOT_ALLOWED', err.message);
    }
    console.error(err);
    return error(res, 500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
  });

  return app;
}

module.exports = { createApp };
