# Processus d'Upload de Photos

## 1. Réception de la Requête
- L'utilisateur envoie une requête POST à `/api/uploads/` avec un token JWT valide
- La requête contient un ou plusieurs fichiers dans un champ `photos`
- Le middleware d'authentification vérifie le token JWT

## 2. Gestion du Téléchargement (Multer)
- **Multer** est configuré via `koa-multer`
- Configuration du stockage :
  ```javascript
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(uploadDir, 'originals'));
    },
    filename: (req, file, cb) => {
      const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    }
  });
  ```
- Filtrage des fichiers autorisés (extensions)
- Taille maximale de fichier : 10MB par défaut

## 3. Traitement des Images (Sharp)
Pour chaque fichier uploadé :
1. Création d'un nom unique avec UUID
2. Sauvegarde de l'original dans `/uploads/originals/`
3. Création d'une version moyenne (800x600) dans `/uploads/medium/`
4. Création d'une miniature (200x200) dans `/uploads/thumbnail/`
5. Extraction des métadonnées EXIF

## 4. Sauvegarde en Base de Données
Création d'une entrée dans `photos.json` avec :
- Référence à l'utilisateur propriétaire
- Chemins des différentes tailles d'images
- Métadonnées extraites
- Horodatages

## 5. Réponse au Client
```json
{
  "success": true,
  "message": "Photo(s) uploadée(s) avec succès",
  "data": {
    "photos": [/* détails des photos */],
    "totalUploaded": 1,
    "totalFiles": 1
  }
}
```

## 6. Accès aux Images
Les images sont servies statiquement via les routes :
- `/api/uploads/original/:filename`
- `/api/uploads/medium/:filename`
- `/api/uploads/thumbnail/:filename`

## 7. Gestion des Erreurs
- Vérification de l'authentification
- Validation du type de fichier
- Gestion des erreurs de traitement d'image
- Nettoyage en cas d'échec
