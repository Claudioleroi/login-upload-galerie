# Backend Koa.js avec JWT et Upload de Photos

Un backend professionnel développé avec Koa.js qui gère l'authentification JWT et l'upload de photos avec traitement d'images.

## 🚀 Fonctionnalités

- **Authentification JWT** : Inscription, connexion et protection des routes
- **Upload de photos** : Support multi-fichiers avec validation et traitement
- **Traitement d'images** : Génération automatique de miniatures et versions moyennes
- **Stockage JSON** : Données utilisateurs et photos sauvegardées dans des fichiers JSON
- **Validation** : Validation complète des données avec Joi
- **Sécurité** : Rate limiting, CORS, helmet et gestion d'erreurs
- **Logging** : Système de logs avec Winston

## 📁 Structure du projet

```
├── src/
│   ├── app.js                 # Point d'entrée principal
│   ├── middleware/
│   │   ├── auth.js           # Middleware d'authentification JWT
│   │   └── errorHandler.js   # Gestionnaire d'erreurs global
│   ├── models/
│   │   ├── User.js           # Modèle utilisateur
│   │   └── Photo.js          # Modèle photo
│   ├── routes/
│   │   ├── auth.js           # Routes d'authentification
│   │   └── upload.js         # Routes d'upload de photos
│   └── utils/
│       ├── database.js       # Utilitaire base de données JSON
│       ├── fileUpload.js     # Utilitaires upload de fichiers
│       ├── jwt.js            # Utilitaires JWT
│       ├── logger.js         # Configuration des logs
│       └── validation.js     # Schémas de validation
├── data/                     # Fichiers JSON (créés automatiquement)
│   ├── users.json           # Base de données utilisateurs
│   └── photos.json          # Base de données photos
├── uploads/                  # Dossier des images uploadées
│   ├── originals/           # Images originales
│   ├── medium/              # Images moyennes (800x600)
│   └── thumbnails/          # Miniatures (200x200)
├── logs/                    # Fichiers de logs
├── .env                     # Variables d'environnement
└── package.json
```

## 🛠️ Installation

1. **Cloner le projet** (ou utiliser le code existant)

2. **Installer les dépendances** :
```bash
npm install
```

3. **Configurer les variables d'environnement** :
Copiez `.env.example` vers `.env` et ajustez les valeurs selon vos besoins.

4. **Démarrer le serveur** :
```bash
# Mode développement
npm run dev

# Mode production
npm start
```

Le serveur démarre sur `http://localhost:3000`

## 📡 API Endpoints

### Authentification

#### POST `/api/auth/register`
Inscription d'un nouvel utilisateur.

**Body :**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "MonMotDePasse123!"
}
```

**Réponse :**
```json
{
  "success": true,
  "message": "Utilisateur créé avec succès",
  "data": {
    "user": {
      "id": "uuid",
      "username": "johndoe",
      "email": "john@example.com",
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "token": "jwt_token_here"
  }
}
```

#### POST `/api/auth/login`
Connexion utilisateur.

**Body :**
```json
{
  "email": "john@example.com",
  "password": "MonMotDePasse123!"
}
```

#### GET `/api/auth/profile`
Récupérer le profil utilisateur (route protégée).

**Headers :**
```
Authorization: Bearer <jwt_token>
```

### Upload de Photos

#### POST `/api/uploads/`
Upload de photos (route protégée).

**Headers :**
```
Authorization: Bearer <jwt_token>
Content-Type: multipart/form-data
```

**Form Data :**
- `photos`: Fichiers image (max 5 fichiers)
- `metadata`: JSON optionnel avec title, description, tags

**Exemple avec curl :**
```bash
curl -X POST http://localhost:3000/api/uploads/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "photos=@image1.jpg" \
  -F "photos=@image2.png" \
  -F 'metadata={"title":"Mes photos","tags":["nature","voyage"]}'
```

#### GET `/api/uploads/my-photos`
Récupérer les photos de l'utilisateur connecté.

**Query params :**
- `limit`: Nombre de photos (défaut: 50)
- `offset`: Décalage pour pagination (défaut: 0)

#### GET `/api/uploads/photo/:id`
Récupérer une photo spécifique.

#### PUT `/api/uploads/photo/:id`
Mettre à jour les métadonnées d'une photo.

#### DELETE `/api/uploads/photo/:id`
Supprimer une photo.

#### GET `/api/uploads/search`
Rechercher des photos par tags.

**Query params :**
- `tags`: Tags séparés par des virgules (ex: `nature,voyage`)

### Accès aux fichiers

#### GET `/api/uploads/:size/:filename`
Récupérer une image.

**Tailles disponibles :**
- `original`: Image originale
- `medium`: Version moyenne (800x600 max)
- `thumbnail`: Miniature (200x200)

## 🔒 Sécurité

- **JWT** : Tokens sécurisés avec expiration
- **Bcrypt** : Hashage des mots de passe avec salt
- **Rate Limiting** : Protection contre les attaques par déni de service
- **CORS** : Configuration des origines autorisées
- **Helmet** : Headers de sécurité HTTP
- **Validation** : Validation stricte des données d'entrée

## 📝 Validation des données

### Inscription
- Username : 3-30 caractères alphanumériques
- Email : Format email valide
- Password : 8+ caractères avec majuscule, minuscule, chiffre et caractère spécial

### Upload de photos
- Types autorisés : JPG, JPEG, PNG, GIF, WEBP
- Taille max : 5MB par fichier
- Maximum 5 fichiers par upload

## 🗄️ Stockage des données

Les données sont stockées dans des fichiers JSON :
- `data/users.json` : Informations utilisateurs
- `data/photos.json` : Métadonnées des photos

Les fichiers images sont stockés dans :
- `uploads/originals/` : Images originales
- `uploads/medium/` : Versions moyennes
- `uploads/thumbnails/` : Miniatures

## 📊 Logs

Les logs sont sauvegardés dans le dossier `logs/` :
- `error.log` : Erreurs uniquement
- `combined.log` : Tous les logs

## 🧪 Test de l'API

Vous pouvez tester l'API avec des outils comme Postman ou curl :

1. **S'inscrire** :
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","password":"Test123!"}'
```

2. **Se connecter** :
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}'
```


3. **Récupérer le profil** (avec le token d'accès) :
```bash
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer VOTRE_ACCESS_TOKEN"
```

4. **Rafraîchir le token** (quand l'access token expire) :
```bash
curl -X POST http://localhost:3000/api/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "VOTRE_USER_ID",
    "refreshToken": "VOTRE_REFRESH_TOKEN"
  }'
```

5. **Utiliser le nouveau token** :
```bash
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer NOUVEAU_ACCESS_TOKEN"
```

Les modifications apportées :
1. Correction de la gestion des erreurs dans la route `/profile`
2. Meilleure gestion de la sérialisation de l'utilisateur
3. Vérification de la méthode [toJSON()](cci:1://file:///Users/osh9/login-upload/src/models/User.js:108:2-117:3) avant de l'appeler

Si vous rencontrez d'autres problèmes, n'hésitez pas à me le faire savoir !






6. **Uploader une photo** :
```bash
curl -X POST http://localhost:3000/api/uploads/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "photos=@your_image.jpg"
```

## ⚙️ Configuration

Variables d'environnement importantes :

- `PORT` : Port du serveur (défaut: 3000)
- `JWT_SECRET` : Clé secrète pour JWT
- `JWT_EXPIRES_IN` : Durée de validité des tokens
- `MAX_FILE_SIZE` : Taille max des fichiers en bytes
- `ALLOWED_EXTENSIONS` : Extensions autorisées
- `UPLOAD_DIR` : Dossier d'upload

## 🚨 Notes importantes

- En production, utilisez une vraie base de données (MongoDB, PostgreSQL, etc.)
- Changez le `JWT_SECRET` en production
- Configurez un reverse proxy (nginx) pour servir les fichiers statiques
- Implémentez une sauvegarde régulière des fichiers JSON et images
- Ajoutez des tests unitaires et d'intégration

## 📄 Licence

MIT
