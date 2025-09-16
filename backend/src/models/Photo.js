const { v4: uuidv4 } = require('uuid');
const FileUploadUtils = require('../utils/fileUpload');
const JSONDatabase = require('../utils/database');

// Base de données JSON pour les photos
const photosDB = new JSONDatabase('photos.json');

class Photo {
  constructor(data) {
    this.id = uuidv4();
    this.userId = data.userId;
    this.filename = data.filename;
    this.originalName = data.originalName;
    this.title = data.title || null;
    this.description = data.description || null;
    this.tags = data.tags || [];
    this.metadata = data.metadata || {};
    this.sizes = data.sizes || {};
    this.uploadedAt = new Date();
    this.updatedAt = new Date();
  }

  static async create(photoData) {
    const photo = new Photo(photoData);
    return photosDB.create(photo);
  }

  static findById(id) {
    return photosDB.findById(id);
  }

  static findByUserId(userId, limit = 50, offset = 0) {
    return photosDB.findMany(
      { userId }, 
      { 
        sortBy: 'uploadedAt', 
        sortOrder: 'desc', 
        limit, 
        offset 
      }
    );
  }

  static findAll(limit = 50, offset = 0) {
    return photosDB.findMany(
      {}, 
      { 
        sortBy: 'uploadedAt', 
        sortOrder: 'desc', 
        limit, 
        offset 
      }
    );
  }

  static async delete(id) {
    const photo = photosDB.findById(id);
    if (!photo) {
      throw new Error('Photo non trouvée');
    }

    try {
      // Supprimer les fichiers physiques
      await FileUploadUtils.deleteImageFiles(photo.filename);
      
      // Supprimer de la base de données JSON
      photosDB.delete(id);
      
      return true;
    } catch (error) {
      throw new Error(`Erreur lors de la suppression: ${error.message}`);
    }
  }

  static searchByTags(tags, userId = null) {
    const searchTags = tags.map(tag => tag.toLowerCase());
    const allPhotos = photosDB.findMany();
    
    return allPhotos
      .filter(photo => {
        if (userId && photo.userId !== userId) {
          return false;
        }
        
        return photo.tags.some(tag => 
          searchTags.some(searchTag => 
            tag.toLowerCase().includes(searchTag)
          )
        );
      })
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  }

  update(updateData) {
    if (updateData.title !== undefined) this.title = updateData.title;
    if (updateData.description !== undefined) this.description = updateData.description;
    if (updateData.tags !== undefined) this.tags = updateData.tags;
    this.updatedAt = new Date();
    
    return photosDB.update(this.id, this);
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      filename: this.filename,
      originalName: this.originalName,
      title: this.title,
      description: this.description,
      tags: this.tags,
      metadata: this.metadata,
      urls: {
        original: FileUploadUtils.getFileUrl(this.filename, 'original'),
        medium: FileUploadUtils.getFileUrl(this.filename, 'medium'),
        thumbnail: FileUploadUtils.getFileUrl(this.filename, 'thumbnail')
      },
      uploadedAt: this.uploadedAt,
      updatedAt: this.updatedAt
    };
  }

  // Méthodes statiques utilitaires
  static getStats() {
    const allPhotos = photosDB.findMany();
    const totalPhotos = allPhotos.length;
    const userStats = new Map();
    
    for (const photo of allPhotos) {
      const count = userStats.get(photo.userId) || 0;
      userStats.set(photo.userId, count + 1);
    }
    
    return {
      totalPhotos,
      userStats: Object.fromEntries(userStats)
    };
  }

  static deleteByUserId(userId) {
    const userPhotos = photosDB.findMany({ userId });
    
    for (const photo of userPhotos) {
      photosDB.delete(photo.id);
    }
    
    return userPhotos.length;
  }
}

module.exports = Photo;
