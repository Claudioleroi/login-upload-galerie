const multer = require('koa-multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

class FileUploadUtils {
  static getUploadConfig() {
    const uploadDir = path.join(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
    
    // Créer les dossiers nécessaires
    const dirs = ['originals', 'thumbnails', 'medium'];
    dirs.forEach(dir => {
      const fullPath = path.join(uploadDir, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    });

    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, path.join(uploadDir, 'originals'));
      },
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      }
    });

    const fileFilter = (req, file, cb) => {
      const allowedExtensions = (process.env.ALLOWED_EXTENSIONS || 'jpg,jpeg,png,gif,webp')
        .split(',')
        .map(ext => ext.trim().toLowerCase());
      
      const fileExtension = path.extname(file.originalname).toLowerCase().substring(1);
      
      if (allowedExtensions.includes(fileExtension)) {
        cb(null, true);
      } else {
        cb(new Error(`Type de fichier non autorisé. Extensions autorisées: ${allowedExtensions.join(', ')}`), false);
      }
    };

    return multer({
      storage,
      fileFilter,
      limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB par défaut
        files: 5 // Maximum 5 fichiers par upload
      }
    });
  }

  static async processImage(filePath, filename) {
    try {
      const uploadDir = path.join(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
      const originalPath = filePath;
      const thumbnailPath = path.join(uploadDir, 'thumbnails', filename);
      const mediumPath = path.join(uploadDir, 'medium', filename);

      // Obtenir les métadonnées de l'image
      const metadata = await sharp(originalPath).metadata();
      
      // Créer une miniature (200x200)
      await sharp(originalPath)
        .resize(200, 200, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ quality: 80 })
        .toFile(thumbnailPath);

      // Créer une version moyenne (800x600)
      await sharp(originalPath)
        .resize(800, 600, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .jpeg({ quality: 85 })
        .toFile(mediumPath);

      logger.info(`Image traitée avec succès: ${filename}`);

      return {
        original: {
          path: originalPath,
          size: fs.statSync(originalPath).size,
          width: metadata.width,
          height: metadata.height
        },
        thumbnail: {
          path: thumbnailPath,
          size: fs.statSync(thumbnailPath).size,
          width: 200,
          height: 200
        },
        medium: {
          path: mediumPath,
          size: fs.statSync(mediumPath).size
        },
        metadata: {
          format: metadata.format,
          colorSpace: metadata.space,
          hasAlpha: metadata.hasAlpha,
          density: metadata.density
        }
      };
    } catch (error) {
      logger.error(`Erreur lors du traitement de l'image ${filename}:`, error);
      throw new Error(`Erreur lors du traitement de l'image: ${error.message}`);
    }
  }

  static validateImageFile(file) {
    const errors = [];

    // Vérifier la taille
    const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;
    if (file.size > maxSize) {
      errors.push(`Le fichier est trop volumineux. Taille maximale: ${Math.round(maxSize / 1024 / 1024)}MB`);
    }

    // Vérifier le type MIME
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    if (!allowedMimeTypes.includes(file.mimetype)) {
      errors.push('Type de fichier non autorisé');
    }

    return errors;
  }

  static async deleteImageFiles(filename) {
    try {
      const uploadDir = path.join(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
      const paths = [
        path.join(uploadDir, 'originals', filename),
        path.join(uploadDir, 'thumbnails', filename),
        path.join(uploadDir, 'medium', filename)
      ];

      for (const filePath of paths) {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      logger.info(`Fichiers supprimés pour: ${filename}`);
    } catch (error) {
      logger.error(`Erreur lors de la suppression des fichiers pour ${filename}:`, error);
      throw error;
    }
  }

  static getFileUrl(filename, size = 'original') {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/api/uploads/${size}/${filename}`;
  }
}

module.exports = FileUploadUtils;
