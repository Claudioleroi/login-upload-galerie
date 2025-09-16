const logger = require('../utils/logger');

const errorHandler = async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    // Log l'erreur
    logger.error('Erreur non gérée:', {
      error: err.message,
      stack: err.stack,
      url: ctx.url,
      method: ctx.method,
      ip: ctx.ip,
      userAgent: ctx.headers['user-agent']
    });

    // Définir le status code
    ctx.status = err.statusCode || err.status || 500;

    // Réponse d'erreur
    ctx.body = {
      success: false,
      error: {
        message: process.env.NODE_ENV === 'production' 
          ? 'Une erreur interne s\'est produite' 
          : err.message,
        status: ctx.status,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
      }
    };

    // Émettre l'erreur pour les listeners
    ctx.app.emit('error', err, ctx);
  }
};

module.exports = errorHandler;
