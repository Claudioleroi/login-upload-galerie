const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const JSONDatabase = require('../utils/database');
const JWTUtils = require('../utils/jwt');

// Base de données JSON pour les utilisateurs
const usersDB = new JSONDatabase('users.json');

class User {
  constructor(username, email, password) {
    this.id = uuidv4();
    this.username = username;
    this.email = email;
    this.password = password;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  static async hashPassword(password) {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async create(userData) {
    const { username, email, password } = userData;
    
    // Vérifier si l'utilisateur existe déjà
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      throw new Error('Un utilisateur avec cet email existe déjà');
    }
    
    const existingUserByUsername = await User.findByUsername(username);
    if (existingUserByUsername) {
      throw new Error('Ce nom d\'utilisateur est déjà pris');
    }

    // Hasher le mot de passe
    const hashedPassword = await User.hashPassword(password);
    
    // Créer l'utilisateur
    const user = new User(username, email, hashedPassword);
    
    // Convertir l'utilisateur en objet avant de le sauvegarder
    const userObj = {
      id: user.id,
      username: user.username,
      email: user.email,
      password: user.password,
      refreshTokens: [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
    
    // Sauvegarder dans le fichier JSON
    await usersDB.create(userObj);
    
    // Retourner l'utilisateur créé sans le mot de passe
    return user.toJSON();
  }

  static async findById(id) {
    const users = await usersDB.findMany({ id });
    if (!users || users.length === 0) return null;
    
    const userData = users[0];
    const user = new User(userData.username, userData.email, userData.password);
    Object.assign(user, userData);
    return user;
  }

  static async findByEmail(email) {
    const userData = await usersDB.findOne({ email });
    if (!userData) return null;
    
    const user = new User(userData.username, userData.email, userData.password);
    user.id = userData.id;
    user.refreshTokens = userData.refreshTokens || [];
    user.createdAt = userData.createdAt;
    user.updatedAt = userData.updatedAt;
    
    return user;
  }

  static async findByUsername(username) {
    const userData = await usersDB.findOne({ username });
    if (!userData) return null;
    
    const user = new User(userData.username, userData.email, userData.password);
    user.id = userData.id;
    user.createdAt = userData.createdAt;
    user.updatedAt = userData.updatedAt;
    
    return user;
  }

  static async authenticate(email, password) {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('Email ou mot de passe incorrect');
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error('Email ou mot de passe incorrect');
    }

    return user;
  }

  // Méthode pour retourner les données utilisateur sans données sensibles
  toJSON() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  // Méthode pour ajouter un refresh token à l'utilisateur
  async addRefreshToken(token) {
    const userData = await usersDB.findById(this.id);
    if (!userData) return false;
    
    if (!userData.refreshTokens) {
      userData.refreshTokens = [];
    }
    
    userData.refreshTokens.push({
      token,
      createdAt: new Date(),
      expiresAt: JWTUtils.generateRefreshTokenExpiry()
    });
    
    return usersDB.update(this.id, userData);
  }
  
  // Méthode pour vérifier et supprimer un refresh token
  static async findAndVerifyRefreshToken(userId, token) {
    const userData = await usersDB.findById(userId);
    if (!userData || !userData.refreshTokens) return false;
    
    const tokenIndex = userData.refreshTokens.findIndex(t => t.token === token);
    if (tokenIndex === -1) return false;
    
    const tokenData = userData.refreshTokens[tokenIndex];
    
    // Vérifier si le token est expiré
    if (new Date(tokenData.expiresAt) < new Date()) {
      // Supprimer le token expiré
      userData.refreshTokens.splice(tokenIndex, 1);
      await usersDB.update(userId, userData);
      return false;
    }
    
    // Retourner l'utilisateur et les données du token
    const user = new User(userData.username, userData.email, userData.password);
    user.id = userData.id;
    user.refreshTokens = userData.refreshTokens;
    user.createdAt = userData.createdAt;
    user.updatedAt = new Date();
    
    return { user, tokenData };
  }
  
  // Méthode pour supprimer un refresh token
  async removeRefreshToken(token) {
    const userData = await usersDB.findById(this.id);
    if (!userData || !userData.refreshTokens) return false;
    
    const initialLength = userData.refreshTokens.length;
    userData.refreshTokens = userData.refreshTokens.filter(t => t.token !== token);
    
    if (userData.refreshTokens.length !== initialLength) {
      await usersDB.update(this.id, userData);
      return true;
    }
    
    return false;
  }
  
  // Méthode pour supprimer tous les refresh tokens
  async clearRefreshTokens() {
    const userData = await usersDB.findById(this.id);
    if (!userData) return false;
    
    userData.refreshTokens = [];
    await usersDB.update(this.id, userData);
    return true;
  }
  
  // Méthode statique pour obtenir tous les utilisateurs (pour debug)
  static getAll() {
    return usersDB.findMany().map(user => ({
      ...user,
      password: undefined, // Ne pas renvoyer les mots de passe
      refreshTokens: undefined // Ne pas renvoyer les refresh tokens
    }));
  }

  // Méthode statique pour supprimer un utilisateur
  static delete(id) {
    return usersDB.delete(id);
  }
}

module.exports = User;
