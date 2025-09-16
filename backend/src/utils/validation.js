const Joi = require('joi');

const schemas = {
  register: Joi.object({
    username: Joi.string()
      .alphanum()
      .min(3)
      .max(30)
      .required()
      .messages({
        'string.alphanum': 'Le nom d\'utilisateur ne peut contenir que des caractères alphanumériques',
        'string.min': 'Le nom d\'utilisateur doit contenir au moins 3 caractères',
        'string.max': 'Le nom d\'utilisateur ne peut pas dépasser 30 caractères',
        'any.required': 'Le nom d\'utilisateur est requis'
      }),
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'L\'email doit être valide',
        'any.required': 'L\'email est requis'
      }),
    password: Joi.string()
      .min(8)
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])'))
      .required()
      .messages({
        'string.min': 'Le mot de passe doit contenir au moins 8 caractères',
        'string.pattern.base': 'Le mot de passe doit contenir au moins une minuscule, une majuscule, un chiffre et un caractère spécial',
        'any.required': 'Le mot de passe est requis'
      })
  }),

  login: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'L\'email doit être valide',
        'any.required': 'L\'email est requis'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Le mot de passe est requis'
      })
  })
};

const validate = (schema) => {
  return async (ctx, next) => {
    try {
      const { error, value } = schema.validate(ctx.request.body);
      
      if (error) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          error: {
            message: 'Données invalides',
            details: error.details.map(detail => ({
              field: detail.path.join('.'),
              message: detail.message
            })),
            status: 400
          }
        };
        return;
      }
      
      ctx.request.body = value;
      await next();
    } catch (err) {
      ctx.status = 500;
      ctx.body = {
        success: false,
        error: {
          message: 'Erreur de validation',
          status: 500
        }
      };
    }
  };
};

module.exports = {
  schemas,
  validate
};
