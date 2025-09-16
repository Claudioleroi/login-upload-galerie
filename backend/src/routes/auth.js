const Router = require('koa-router');
const User = require('../models/User');
const JWTUtils = require('../utils/jwt');
const { validate, schemas } = require('../utils/validation');
const logger = require('../utils/logger');
const authMiddleware = require('../middleware/auth');

const router = new Router({ prefix: '/api/auth' });

// Helper function to generate tokens
const generateAuthResponse = async (user) => {
  const accessToken = JWTUtils.generateAccessToken({
    id: user.id,
    username: user.username,
    email: user.email
  });
  
  const refreshToken = JWTUtils.generateRefreshToken();
  
  // Ajouter le refresh token à l'utilisateur
  await user.addRefreshToken(refreshToken);
  
  return {
    accessToken,
    refreshToken,
    user: user.toJSON()
  };
};

// Route d'inscription
router.post('/register', validate(schemas.register), async (ctx) => {
  try {
    const { username, email, password } = ctx.request.body;
    
    // Créer l'utilisateur et générer les tokens
    const user = await User.create({ username, email, password });
    
    // Générer les tokens et ajouter le refresh token
    const { accessToken, refreshToken, user: userData } = await generateAuthResponse(user);
    
    logger.info(`Nouvel utilisateur créé: ${user.email}`);
    
    // Définir les cookies sécurisés
    ctx.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 jours
    });
    
    ctx.status = 201;
    ctx.body = {
      success: true,
      message: 'Utilisateur créé avec succès',
      data: {
        user: userData,
        token: accessToken,
        refreshToken
      }
    };
  } catch (error) {
    logger.error('Erreur lors de l\'inscription:', error);
    
    ctx.status = 400;
    ctx.body = {
      success: false,
      error: {
        message: error.message,
        status: 400
      }
    };
  }
});

// Route de connexion
router.post('/login', validate(schemas.login), async (ctx) => {
  try {
    const { email, password } = ctx.request.body;
    
    // Vérifier les identifiants et générer les tokens
    const user = await User.authenticate(email, password);
    
    // Générer les tokens et ajouter le refresh token
    const { accessToken, refreshToken, user: userData } = await generateAuthResponse(user);
    
    // Définir le cookie de rafraîchissement
    ctx.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 jours
    });
    
    logger.info(`Connexion réussie pour: ${user.email}`);
    
    ctx.body = {
      success: true,
      message: 'Connexion réussie',
      data: {
        user: userData,
        token: accessToken,
        refreshToken
      }
    };
  } catch (error) {
    logger.warn(`Tentative de connexion échouée pour: ${ctx.request.body.email}`);
    
    ctx.status = 401;
    ctx.body = {
      success: false,
      error: {
        message: error.message,
        status: 401
      }
    };
  }
});

// Route pour obtenir le profil utilisateur (protégée)
router.get('/profile', authMiddleware, async (ctx) => {
  try {
    const user = await User.findById(ctx.state.user.id);
    
    if (!user) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Utilisateur non trouvé',
          status: 404
        }
      };
      return;
    }
    
    // Vérifier si l'utilisateur a une méthode toJSON
    const userData = typeof user.toJSON === 'function' ? user.toJSON() : {
      id: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
    
    ctx.body = {
      success: true,
      data: {
        user: userData
      }
    };
  } catch (error) {
    logger.error('Erreur lors de la récupération du profil:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur interne du serveur',
        status: 500
      }
    };
  }
});

// Route pour vérifier la validité du token
router.post('/verify', async (ctx) => {
  try {
    const authHeader = ctx.headers.authorization;
    const token = JWTUtils.extractTokenFromHeader(authHeader);
    const decoded = JWTUtils.verifyToken(token);
    
    const user = User.findById(decoded.id);
    if (!user) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Utilisateur non trouvé',
          status: 404
        }
      };
      return;
    }
    
    ctx.body = {
      success: true,
      message: 'Token valide',
      data: {
        user: user.toJSON(),
        tokenInfo: {
          iat: decoded.iat,
          exp: decoded.exp,
          iss: decoded.iss
        }
      }
    };
  } catch (error) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      error: {
        message: error.message,
        status: 401
      }
    };
  }
});

// Route pour rafraîchir le token d'accès
router.post('/refresh-token', async (ctx) => {
  try {
    // Récupérer le refresh token depuis le cookie ou le corps de la requête
    const refreshToken = ctx.cookies.get('refreshToken') || ctx.request.body.refreshToken;
    
    if (!refreshToken) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        error: {
          message: 'Refresh token manquant',
          status: 400
        }
      };
      return;
    }
    
    // Vérifier si un userId est fourni dans le corps de la requête
    const { userId } = ctx.request.body;
    if (!userId) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        error: {
          message: 'ID utilisateur manquant',
          status: 400
        }
      };
      return;
    }
    
    // Vérifier le refresh token dans la base de données
    const result = await User.findAndVerifyRefreshToken(userId, refreshToken);
    
    if (!result) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        error: {
          message: 'Refresh token invalide ou expiré',
          status: 401
        }
      };
      return;
    }
    
    const { user } = result;
    
    // Supprimer l'ancien refresh token
    await user.removeRefreshToken(refreshToken);
    
    // Générer de nouveaux tokens
    const { accessToken: newAccessToken, refreshToken: newRefreshToken, user: userData } = 
      await generateAuthResponse(user);
    
    // Mettre à jour le cookie
    ctx.cookies.set('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 jours
    });
    
    ctx.body = {
      success: true,
      data: {
        token: newAccessToken,
        refreshToken: newRefreshToken,
        user: userData
      }
    };
    
  } catch (error) {
    logger.error('Erreur lors du rafraîchissement du token:', error);
    
    // En cas d'erreur, supprimer le cookie de rafraîchissement
    ctx.cookies.set('refreshToken', null, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: new Date(0)
    });
    
    ctx.status = 401;
    ctx.body = {
      success: false,
      error: {
        message: 'Impossible de rafraîchir le token',
        status: 401,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    };
  }
});

// Route de déconnexion
router.post('/logout', authMiddleware, async (ctx) => {
  try {
    // Supprimer le refresh token de la base de données
    const refreshToken = ctx.cookies.get('refreshToken');
    if (refreshToken) {
      const user = await User.findById(ctx.state.user.id);
      if (user) {
        await user.removeRefreshToken(refreshToken);
      }
    }
    
    // Supprimer le cookie
    ctx.cookies.set('refreshToken', null, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: new Date(0)
    });
    
    logger.info(`Déconnexion de l'utilisateur: ${ctx.state.user.email}`);
    
    ctx.body = {
      success: true,
      message: 'Déconnexion réussie'
    };
  } catch (error) {
    logger.error('Erreur lors de la déconnexion:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la déconnexion',
        status: 500
      }
    };
  }
});

module.exports = router;
