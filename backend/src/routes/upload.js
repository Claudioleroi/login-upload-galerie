const Router = require('koa-router');
const path = require('path');
const fs = require('fs');
const Joi = require('joi');
const authMiddleware = require('../middleware/auth');
const FileUploadUtils = require('../utils/fileUpload');
const Photo = require('../models/Photo');
const logger = require('../utils/logger');

const router = new Router({ prefix: '/api/uploads' });
const upload = FileUploadUtils.getUploadConfig();

// Schéma de validation pour les métadonnées de photo
const photoMetadataSchema = Joi.object({
  title: Joi.string().max(255).optional(),
  description: Joi.string().max(1000).optional(),
  tags: Joi.array().items(Joi.string().max(50)).max(10).optional()
});

// Route d'upload de photos (protégée)
router.post('/', authMiddleware, upload.array('photos', 5), async (ctx) => {
  try {
    const files = ctx.req.files;
    const userId = ctx.state.user.id;
    
    if (!files || files.length === 0) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        error: {
          message: 'Aucun fichier fourni',
          status: 400
        }
      };
      return;
    }

    // Valider les métadonnées si fournies
    let metadata = {};
    if (ctx.request.body.metadata) {
      try {
        metadata = JSON.parse(ctx.request.body.metadata);
        const { error } = photoMetadataSchema.validate(metadata);
        if (error) {
          throw new Error(`Métadonnées invalides: ${error.details[0].message}`);
        }
      } catch (parseError) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          error: {
            message: 'Format des métadonnées invalide',
            status: 400
          }
        };
        return;
      }
    }

    const uploadedPhotos = [];
    const errors = [];

    // Traiter chaque fichier
    for (const file of files) {
      try {
        // Valider le fichier
        const validationErrors = FileUploadUtils.validateImageFile(file);
        if (validationErrors.length > 0) {
          errors.push({
            filename: file.originalname,
            errors: validationErrors
          });
          continue;
        }

        // Traiter l'image (créer les différentes tailles)
        const processedImage = await FileUploadUtils.processImage(file.path, file.filename);
        
        // Créer l'entrée en base de données
        const photo = await Photo.create({
          userId,
          filename: file.filename,
          originalName: file.originalname,
          title: metadata.title || null,
          description: metadata.description || null,
          tags: metadata.tags || [],
          metadata: processedImage.metadata,
          sizes: {
            original: processedImage.original,
            medium: processedImage.medium,
            thumbnail: processedImage.thumbnail
          }
        });

        uploadedPhotos.push(photo.toJSON());
        
        logger.info(`Photo uploadée avec succès: ${file.originalname} par ${ctx.state.user.email}`);
        
      } catch (error) {
        logger.error(`Erreur lors du traitement de ${file.originalname}:`, error);
        errors.push({
          filename: file.originalname,
          errors: [error.message]
        });
        
        // Nettoyer le fichier en cas d'erreur
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (cleanupError) {
          logger.error('Erreur lors du nettoyage:', cleanupError);
        }
      }
    }

    // Réponse
    const response = {
      success: uploadedPhotos.length > 0,
      message: `${uploadedPhotos.length} photo(s) uploadée(s) avec succès`,
      data: {
        photos: uploadedPhotos,
        totalUploaded: uploadedPhotos.length,
        totalFiles: files.length
      }
    };

    if (errors.length > 0) {
      response.errors = errors;
      response.message += `, ${errors.length} erreur(s)`;
    }

    ctx.status = uploadedPhotos.length > 0 ? 201 : 400;
    ctx.body = response;

  } catch (error) {
    logger.error('Erreur lors de l\'upload:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur interne lors de l\'upload',
        status: 500
      }
    };
  }
});

// Route pour obtenir les photos de l'utilisateur connecté
router.get('/my-photos', authMiddleware, async (ctx) => {
  try {
    const userId = ctx.state.user.id;
    const limit = parseInt(ctx.query.limit) || 50;
    const offset = parseInt(ctx.query.offset) || 0;
    
    const photos = Photo.findByUserId(userId, limit, offset);
    
    ctx.body = {
      success: true,
      data: {
        photos: photos.map(photo => photo.toJSON()),
        pagination: {
          limit,
          offset,
          total: photos.length
        }
      }
    };
  } catch (error) {
    logger.error('Erreur lors de la récupération des photos:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la récupération des photos',
        status: 500
      }
    };
  }
});

// Route pour obtenir une photo spécifique
router.get('/photo/:id', authMiddleware, async (ctx) => {
  try {
    const photoId = ctx.params.id;
    const photo = Photo.findById(photoId);
    
    if (!photo) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Photo non trouvée',
          status: 404
        }
      };
      return;
    }
    
    // Vérifier que l'utilisateur est propriétaire de la photo
    if (photo.userId !== ctx.state.user.id) {
      ctx.status = 403;
      ctx.body = {
        success: false,
        error: {
          message: 'Accès non autorisé à cette photo',
          status: 403
        }
      };
      return;
    }
    
    ctx.body = {
      success: true,
      data: {
        photo: photo.toJSON()
      }
    };
  } catch (error) {
    logger.error('Erreur lors de la récupération de la photo:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la récupération de la photo',
        status: 500
      }
    };
  }
});

// Route pour mettre à jour les métadonnées d'une photo
router.put('/photo/:id', authMiddleware, async (ctx) => {
  try {
    const photoId = ctx.params.id;
    const photo = Photo.findById(photoId);
    
    if (!photo) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Photo non trouvée',
          status: 404
        }
      };
      return;
    }
    
    // Vérifier que l'utilisateur est propriétaire de la photo
    if (photo.userId !== ctx.state.user.id) {
      ctx.status = 403;
      ctx.body = {
        success: false,
        error: {
          message: 'Accès non autorisé à cette photo',
          status: 403
        }
      };
      return;
    }
    
    // Valider les données
    const { error, value } = photoMetadataSchema.validate(ctx.request.body);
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
    
    // Mettre à jour la photo
    const updatedPhoto = photo.update(value);
    
    logger.info(`Photo mise à jour: ${photoId} par ${ctx.state.user.email}`);
    
    ctx.body = {
      success: true,
      message: 'Photo mise à jour avec succès',
      data: {
        photo: updatedPhoto.toJSON()
      }
    };
  } catch (error) {
    logger.error('Erreur lors de la mise à jour de la photo:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la mise à jour de la photo',
        status: 500
      }
    };
  }
});

// Route pour supprimer une photo
router.delete('/photo/:id', authMiddleware, async (ctx) => {
  try {
    const photoId = ctx.params.id;
    const photo = Photo.findById(photoId);
    
    if (!photo) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Photo non trouvée',
          status: 404
        }
      };
      return;
    }
    
    // Vérifier que l'utilisateur est propriétaire de la photo
    if (photo.userId !== ctx.state.user.id) {
      ctx.status = 403;
      ctx.body = {
        success: false,
        error: {
          message: 'Accès non autorisé à cette photo',
          status: 403
        }
      };
      return;
    }
    
    // Supprimer la photo
    await Photo.delete(photoId);
    
    logger.info(`Photo supprimée: ${photoId} par ${ctx.state.user.email}`);
    
    ctx.body = {
      success: true,
      message: 'Photo supprimée avec succès'
    };
  } catch (error) {
    logger.error('Erreur lors de la suppression de la photo:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: error.message || 'Erreur lors de la suppression de la photo',
        status: 500
      }
    };
  }
});

// Route pour rechercher des photos par tags
router.get('/search', authMiddleware, async (ctx) => {
  try {
    const tags = ctx.query.tags ? ctx.query.tags.split(',').map(tag => tag.trim()) : [];
    const userId = ctx.state.user.id;
    
    if (tags.length === 0) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        error: {
          message: 'Au moins un tag est requis pour la recherche',
          status: 400
        }
      };
      return;
    }
    
    const photos = Photo.searchByTags(tags, userId);
    
    ctx.body = {
      success: true,
      data: {
        photos: photos.map(photo => photo.toJSON()),
        searchTags: tags,
        totalResults: photos.length
      }
    };
  } catch (error) {
    logger.error('Erreur lors de la recherche:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la recherche',
        status: 500
      }
    };
  }
});

// Routes pour servir les fichiers statiques
router.get('/:size/:filename', async (ctx) => {
  try {
    const { size, filename } = ctx.params;
    const allowedSizes = ['original', 'medium', 'thumbnail'];
    
    if (!allowedSizes.includes(size)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        error: {
          message: 'Taille d\'image non valide',
          status: 400
        }
      };
      return;
    }
    
    const uploadDir = path.join(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
    const filePath = path.join(uploadDir, size === 'original' ? 'originals' : size, filename);
    
    if (!fs.existsSync(filePath)) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          message: 'Fichier non trouvé',
          status: 404
        }
      };
      return;
    }
    
    // Définir les headers appropriés
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    
    ctx.type = mimeTypes[ext] || 'application/octet-stream';
    ctx.body = fs.createReadStream(filePath);
    
  } catch (error) {
    logger.error('Erreur lors de la récupération du fichier:', error);
    
    ctx.status = 500;
    ctx.body = {
      success: false,
      error: {
        message: 'Erreur lors de la récupération du fichier',
        status: 500
      }
    };
  }
});

module.exports = router;
