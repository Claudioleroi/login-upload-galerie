const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

// Fonction utilitaire pour les requêtes
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000
});

async function testAPI() {
  console.log('🧪 Test du backend Koa.js avec JWT et Upload de photos\n');

  try {
    // 1. Test de santé
    console.log('1. Test de santé du serveur...');
    const healthResponse = await api.get('/health');
    console.log('✅ Serveur en ligne:', healthResponse.data);
    console.log('');

    // 2. Test d'inscription
    console.log('2. Test d\'inscription...');
    const registerData = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'TestPassword123!'
    };
    
    const registerResponse = await api.post('/api/auth/register', registerData);
    console.log('✅ Inscription réussie:', registerResponse.data.message);
    const token = registerResponse.data.data.token;
    console.log('🔑 Token JWT reçu');
    console.log('');

    // 3. Test de connexion
    console.log('3. Test de connexion...');
    const loginData = {
      email: 'test@example.com',
      password: 'TestPassword123!'
    };
    
    const loginResponse = await api.post('/api/auth/login', loginData);
    console.log('✅ Connexion réussie:', loginResponse.data.message);
    console.log('');

    // 4. Test du profil utilisateur
    console.log('4. Test récupération du profil...');
    const profileResponse = await api.get('/api/auth/profile', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Profil récupéré:', profileResponse.data.data.user.username);
    console.log('');

    // 5. Test de vérification du token
    console.log('5. Test de vérification du token...');
    const verifyResponse = await api.post('/api/auth/verify', {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Token valide:', verifyResponse.data.message);
    console.log('');

    // 6. Créer une image de test simple
    console.log('6. Création d\'une image de test...');
    const testImagePath = path.join(__dirname, 'test-image.png');
    
    // Créer une image PNG simple (1x1 pixel transparent)
    const pngData = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 dimensions
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, // bit depth, color type, etc.
      0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41, // IDAT chunk
      0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
      0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, // IEND chunk
      0x42, 0x60, 0x82
    ]);
    
    fs.writeFileSync(testImagePath, pngData);
    console.log('✅ Image de test créée');
    console.log('');

    // 7. Test d'upload de photo
    console.log('7. Test d\'upload de photo...');
    const formData = new FormData();
    formData.append('photos', fs.createReadStream(testImagePath));
    formData.append('metadata', JSON.stringify({
      title: 'Photo de test',
      description: 'Une photo uploadée pour tester l\'API',
      tags: ['test', 'api', 'demo']
    }));

    const uploadResponse = await api.post('/api/uploads/', formData, {
      headers: {
        ...formData.getHeaders(),
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log('✅ Upload réussi:', uploadResponse.data.message);
    const photoId = uploadResponse.data.data.photos[0].id;
    console.log('📷 ID de la photo:', photoId);
    console.log('');

    // 8. Test récupération des photos
    console.log('8. Test récupération des photos...');
    const photosResponse = await api.get('/api/uploads/my-photos', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Photos récupérées:', photosResponse.data.data.photos.length, 'photo(s)');
    console.log('');

    // 9. Test recherche par tags
    console.log('9. Test recherche par tags...');
    const searchResponse = await api.get('/api/uploads/search?tags=test,api', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Recherche réussie:', searchResponse.data.data.totalResults, 'résultat(s)');
    console.log('');

    // 10. Test mise à jour des métadonnées
    console.log('10. Test mise à jour des métadonnées...');
    const updateResponse = await api.put(`/api/uploads/photo/${photoId}`, {
      title: 'Photo mise à jour',
      description: 'Description modifiée',
      tags: ['test', 'updated']
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Métadonnées mises à jour:', updateResponse.data.message);
    console.log('');

    // Nettoyage
    console.log('🧹 Nettoyage...');
    fs.unlinkSync(testImagePath);
    console.log('✅ Fichier de test supprimé');
    console.log('');

    console.log('🎉 Tous les tests sont passés avec succès !');
    console.log('');
    console.log('📊 Résumé des fonctionnalités testées :');
    console.log('- ✅ Santé du serveur');
    console.log('- ✅ Inscription utilisateur');
    console.log('- ✅ Connexion utilisateur');
    console.log('- ✅ Récupération du profil');
    console.log('- ✅ Vérification du token JWT');
    console.log('- ✅ Upload de photos');
    console.log('- ✅ Récupération des photos');
    console.log('- ✅ Recherche par tags');
    console.log('- ✅ Mise à jour des métadonnées');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error.response?.data || error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
}

// Exécuter les tests si le fichier est lancé directement
if (require.main === module) {
  testAPI();
}

module.exports = testAPI;
