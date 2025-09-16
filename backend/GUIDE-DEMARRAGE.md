# 🚀 Guide de Démarrage - Backend Koa.js avec JWT et Upload Photos

## 📋 Prérequis

- Node.js (version 16 ou supérieure)
- npm ou yarn
- Un terminal/ligne de commande
- curl (pour tester l'API)

## 🛠️ Installation et Démarrage

### 1. Installation des dépendances
```bash
npm install
```

### 2. Configuration
Le fichier `.env` est déjà configuré avec des valeurs par défaut pour le développement.

### 3. Démarrage du serveur
```bash
# Mode développement (avec nodemon)
npm run dev

# OU mode production
npm start
```

Le serveur démarre sur `http://localhost:3000`

### 4. Vérification
```bash
curl http://localhost:3000/health
```

Vous devriez voir :
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 123.456
}
```

## 🧪 Tests avec curl

### 1. Test de Santé du Serveur
```bash
curl -X GET http://localhost:3000/health
```

### 2. Inscription d'un Utilisateur
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "MonMotDePasse123!"
  }'
```

**Réponse attendue :**
```json
{
  "success": true,
  "message": "Utilisateur créé avec succès",
  "data": {
    "user": {
      "id": "uuid-here",
      "username": "johndoe",
      "email": "john@example.com",
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**⚠️ IMPORTANT : Copiez le token JWT de la réponse pour les prochaines commandes !**

### 3. Connexion d'un Utilisateur
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "MonMotDePasse123!"
  }'
```

### 4. Récupération du Profil Utilisateur
```bash
# Remplacez YOUR_JWT_TOKEN par le token reçu lors de l'inscription/connexion
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 5. Vérification du Token JWT
```bash
curl -X POST http://localhost:3000/api/auth/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 6. Upload d'une Photo Simple
```bash
# Créez d'abord une image de test ou utilisez une image existante
curl -X POST http://localhost:3000/api/uploads/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "photos=@/path/to/your/image.jpg"
```

### 7. Upload avec Métadonnées
```bash
curl -X POST http://localhost:3000/api/uploads/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "photos=@/path/to/your/image.jpg" \
  -F 'metadata={"title":"Ma belle photo","description":"Une photo prise en vacances","tags":["vacances","nature","été"]}'
```

### 8. Upload Multiple de Photos
```bash
curl -X POST http://localhost:3000/api/uploads/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "photos=@/path/to/image1.jpg" \
  -F "photos=@/path/to/image2.png" \
  -F "photos=@/path/to/image3.gif" \
  -F 'metadata={"title":"Album vacances","tags":["album","vacances"]}'
```

### 9. Récupération de Mes Photos
```bash
curl -X GET http://localhost:3000/api/uploads/my-photos \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 10. Récupération avec Pagination
```bash
curl -X GET "http://localhost:3000/api/uploads/my-photos?limit=10&offset=0" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 11. Récupération d'une Photo Spécifique
```bash
# Remplacez PHOTO_ID par l'ID d'une photo récupérée précédemment
curl -X GET http://localhost:3000/api/uploads/photo/PHOTO_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 12. Mise à Jour des Métadonnées d'une Photo
```bash
curl -X PUT http://localhost:3000/api/uploads/photo/PHOTO_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Nouveau titre",
    "description": "Nouvelle description",
    "tags": ["nouveau", "tag", "modifié"]
  }'
```

### 13. Recherche de Photos par Tags
```bash
curl -X GET "http://localhost:3000/api/uploads/search?tags=nature,vacances" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 14. Suppression d'une Photo
```bash
curl -X DELETE http://localhost:3000/api/uploads/photo/PHOTO_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 15. Accès aux Fichiers Images
```bash
# Image originale
curl -X GET http://localhost:3000/api/uploads/original/FILENAME.jpg

# Version moyenne (800x600 max)
curl -X GET http://localhost:3000/api/uploads/medium/FILENAME.jpg

# Miniature (200x200)
curl -X GET http://localhost:3000/api/uploads/thumbnail/FILENAME.jpg
```

### 16. Déconnexion
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📝 Exemple Complet de Test

Voici un script bash complet pour tester toute l'API :

```bash
#!/bin/bash

BASE_URL="http://localhost:3000"
EMAIL="test@example.com"
PASSWORD="TestPassword123!"

echo "🧪 Test complet de l'API"

# 1. Test de santé
echo "1. Test de santé..."
curl -s $BASE_URL/health | jq '.'

# 2. Inscription
echo -e "\n2. Inscription..."
REGISTER_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"testuser\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

echo $REGISTER_RESPONSE | jq '.'

# Extraire le token
TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.data.token')
echo "Token: $TOKEN"

# 3. Récupération du profil
echo -e "\n3. Profil utilisateur..."
curl -s -X GET $BASE_URL/api/auth/profile \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 4. Upload d'une photo (nécessite une image de test)
echo -e "\n4. Upload de photo..."
# Créer une image de test simple si elle n'existe pas
if [ ! -f "test.png" ]; then
  # Créer un fichier PNG minimal
  echo "Création d'une image de test..."
  # Vous devrez créer ou fournir une vraie image ici
fi

# 5. Récupération des photos
echo -e "\n5. Mes photos..."
curl -s -X GET $BASE_URL/api/uploads/my-photos \
  -H "Authorization: Bearer $TOKEN" | jq '.'

echo -e "\n✅ Tests terminés!"
```

## 🔧 Dépannage

### Erreur "ECONNREFUSED"
- Vérifiez que le serveur est démarré
- Vérifiez que le port 3000 n'est pas utilisé par un autre processus

### Erreur 401 "Token invalide"
- Vérifiez que vous utilisez le bon token JWT
- Le token expire après 7 jours par défaut

### Erreur 400 "Type de fichier non autorisé"
- Seuls les formats JPG, JPEG, PNG, GIF, WEBP sont acceptés
- Taille maximum : 5MB par fichier

### Erreur 413 "Payload too large"
- Réduisez la taille de vos images
- Maximum 5 fichiers par upload

## 📁 Structure des Dossiers Créés

Après le premier upload, vous verrez :
```
├── data/
│   ├── users.json          # Base de données utilisateurs
│   └── photos.json         # Base de données photos
├── uploads/
│   ├── originals/          # Images originales
│   ├── medium/             # Images moyennes (800x600)
│   └── thumbnails/         # Miniatures (200x200)
└── logs/
    ├── error.log           # Logs d'erreurs
    └── combined.log        # Tous les logs
```

## 🎯 Points Importants

1. **Token JWT** : Sauvegardez le token après inscription/connexion
2. **Formats supportés** : JPG, JPEG, PNG, GIF, WEBP
3. **Taille max** : 5MB par fichier, 5 fichiers max par upload
4. **Stockage** : Fichiers JSON + dossiers locaux
5. **Sécurité** : Rate limiting activé (100 req/15min par IP)

## 🚀 Test Automatique

Pour un test automatique complet :
```bash
node test-api.js
```

Ce script teste automatiquement toutes les fonctionnalités de l'API.
