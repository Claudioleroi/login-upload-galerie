const fs = require('fs');
const path = require('path');
const logger = require('./logger');

class JSONDatabase {
  constructor(filename) {
    this.dataDir = path.join(__dirname, '..', '..', 'data');
    this.filePath = path.join(this.dataDir, filename);
    
    // Créer le dossier data s'il n'existe pas
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // Initialiser le fichier s'il n'existe pas
    if (!fs.existsSync(this.filePath)) {
      this.writeData([]);
    }
  }

  readData() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      logger.error(`Erreur lors de la lecture de ${this.filePath}:`, error);
      return [];
    }
  }

  writeData(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      logger.error(`Erreur lors de l'écriture dans ${this.filePath}:`, error);
      return false;
    }
  }

  findById(id) {
    const data = this.readData();
    return data.find(item => item.id === id);
  }

  findOne(query) {
    const data = this.readData();
    if (!query || Object.keys(query).length === 0) {
      return null;
    }
    return data.find(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    }) || null;
  }

  findMany(query = {}, options = {}) {
    const data = this.readData();
    let results = data;

    // Filtrer selon la query
    if (Object.keys(query).length > 0) {
      results = data.filter(item => {
        return Object.keys(query).every(key => item[key] === query[key]);
      });
    }

    // Trier
    if (options.sortBy) {
      results.sort((a, b) => {
        const aVal = a[options.sortBy];
        const bVal = b[options.sortBy];
        
        if (options.sortOrder === 'desc') {
          return bVal > aVal ? 1 : -1;
        }
        return aVal > bVal ? 1 : -1;
      });
    }

    // Pagination
    if (options.limit || options.offset) {
      const offset = options.offset || 0;
      const limit = options.limit || results.length;
      results = results.slice(offset, offset + limit);
    }

    return results;
  }

  create(item) {
    const data = this.readData();
    data.push(item);
    
    if (this.writeData(data)) {
      return item;
    }
    throw new Error('Erreur lors de la création');
  }

  update(id, updateData) {
    const data = this.readData();
    const index = data.findIndex(item => item.id === id);
    
    if (index === -1) {
      throw new Error('Élément non trouvé');
    }
    
    data[index] = { ...data[index], ...updateData, updatedAt: new Date() };
    
    if (this.writeData(data)) {
      return data[index];
    }
    throw new Error('Erreur lors de la mise à jour');
  }

  delete(id) {
    const data = this.readData();
    const index = data.findIndex(item => item.id === id);
    
    if (index === -1) {
      throw new Error('Élément non trouvé');
    }
    
    const deletedItem = data[index];
    data.splice(index, 1);
    
    if (this.writeData(data)) {
      return deletedItem;
    }
    throw new Error('Erreur lors de la suppression');
  }

  count(query = {}) {
    return this.findMany(query).length;
  }
}

module.exports = JSONDatabase;
