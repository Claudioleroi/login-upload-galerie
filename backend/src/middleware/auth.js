const JWTUtils = require('../utils/jwt');
const logger = require('../utils/logger');

const authMiddleware = async (ctx, next) => {
  try {
    const authHeader = ctx.headers.authorization;
    const token = JWTUtils.extractTokenFromHeader(authHeader);
    const decoded = JWTUtils.verifyToken(token);
    
    // Ajouter les informations utilisateur au contexte
    ctx.state.user = decoded;
    
    await next();
  } catch (error) {
    logger.warn('Tentative d\'accès non autorisée:', {
      ip: ctx.ip,
      url: ctx.url,
      error: error.message
    });
    
    ctx.status = 401;
    ctx.body = {
      success: false,
      error: {
        message: error.message,
        status: 401
      }
    };
  }
};

module.exports = authMiddleware;
