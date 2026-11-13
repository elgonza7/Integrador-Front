import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// la config de firebase web es publica, lo que protege los datos son las reglas (firestore.rules)
const firebaseConfig = {
	apiKey: 'AIzaSyAJVgKcZ7Exy499-GPx5BN3_6vOmzdzbK8',
	authDomain: 'frontend-93c8b.firebaseapp.com',
	projectId: 'frontend-93c8b',
	storageBucket: 'frontend-93c8b.firebasestorage.app',
	messagingSenderId: '192824255098',
	appId: '1:192824255098:web:830c36a2851bb3327211c3'
};

// una sola conexion para todo: ranking, login y juegos del admin
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
