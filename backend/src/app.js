const Koa = require('koa');
const Router = require('koa-router');
const bodyParser = require('koa-bodyparser');
const cors = require('koa-cors');
const helmet = require('koa-helmet');
const rateLimit = require('koa-ratelimit');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');

const app = new Koa();
const router = new Router();

// Créer le dossier uploads s'il n'existe pas
const uploadDir = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuration du rate limiting
const db = new Map();
app.use(rateLimit({
  driver: 'memory',
  db: db,
  duration: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
  errorMessage: 'Trop de requêtes, veuillez réessayer plus tard.',
  id: (ctx) => ctx.ip,
  headers: {
    remaining: 'Rate-Limit-Remaining',
    reset: 'Rate-Limit-Reset',
    total: 'Rate-Limit-Total'
  },
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  disableHeader: false,
}));

// Middlewares de sécurité
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:8000',
  credentials: true
}));

// Middleware de gestion d'erreurs
app.use(errorHandler);

// Body parser
app.use(bodyParser({
  enableTypes: ['json', 'form'],
  jsonLimit: '10mb',
  formLimit: '10mb'
}));

// Logging des requêtes
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  logger.info(`${ctx.method} ${ctx.url} - ${ctx.status} - ${ms}ms`);
});

// Routes
router.get('/health', (ctx) => {
  ctx.body = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  };
});

// Montage des routes
app.use(router.routes());
app.use(authRoutes.routes());
app.use(uploadRoutes.routes());
app.use(router.allowedMethods());

// Démarrage du serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`🚀 Serveur démarré sur le port ${PORT}`);
  logger.info(`📝 Environnement: ${process.env.NODE_ENV}`);
  logger.info(`📁 Dossier d'upload: ${uploadDir}`);
});

module.exports = app;
