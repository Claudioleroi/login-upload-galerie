const jwt = require('jsonwebtoken');
const logger = require('./logger');
const crypto = require('crypto');

class JWTUtils {
  static generateAccessToken(payload) {
    try {
      return jwt.sign(
        { ...payload, type: 'access' },
        process.env.JWT_SECRET,
        { 
          expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
          issuer: 'koa-jwt-photo-backend'
        }
      );
    } catch (error) {
      logger.error('Erreur lors de la génération du token d\'accès JWT:', error);
      throw new Error('Erreur lors de la génération du token d\'accès');
    }
  }
  
  static generateRefreshTokenExpiry() {
    const days = parseInt(process.env.JWT_REFRESH_EXPIRES_IN_DAYS || '7', 10);
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  static generateRefreshToken() {
    try {
      return crypto.randomBytes(40).toString('hex');
    } catch (error) {
      logger.error('Erreur lors de la génération du refresh token:', error);
      throw new Error('Erreur lors de la génération du refresh token');
    }
  }

  static verifyToken(token, options = {}) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET, options);
    } catch (error) {
      logger.error('Erreur lors de la vérification du token JWT:', error);
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token expiré');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Token invalide');
      }
      throw new Error('Erreur lors de la vérification du token');
    }
  }

  static extractTokenFromHeader(authHeader) {
    if (!authHeader) {
      throw new Error('Header d\'autorisation manquant');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new Error('Format du token invalide. Utilisez: Bearer <token>');
    }

    return parts[1];
  }
}

module.exports = JWTUtils;
