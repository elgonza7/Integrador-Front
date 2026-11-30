import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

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

// para probar en la compu sin tocar la base real: VITE_EMULADOR=1 npm run dev (con los emuladores de firebase prendidos)
if (import.meta.env.VITE_EMULADOR) {
	connectFirestoreEmulator(db, '127.0.0.1', 8199);
	connectAuthEmulator(getAuth(app), 'http://127.0.0.1:9199', { disableWarnings: true });
}
