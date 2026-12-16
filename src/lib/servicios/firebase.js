import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
	FIREBASE_API_KEY,
	FIREBASE_AUTH_DOMAIN,
	FIREBASE_PROJECT_ID,
	FIREBASE_STORAGE_BUCKET,
	FIREBASE_MESSAGING_SENDER_ID,
	FIREBASE_APP_ID
} from '$app/env/public';

// las claves vienen de variables de entorno (.env y vercel), no quedan escritas en el codigo.
// igual el navegador las ve: lo que protege los datos son las reglas (firestore.rules)
const firebaseConfig = {
	apiKey: FIREBASE_API_KEY,
	authDomain: FIREBASE_AUTH_DOMAIN,
	projectId: FIREBASE_PROJECT_ID,
	storageBucket: FIREBASE_STORAGE_BUCKET,
	messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
	appId: FIREBASE_APP_ID
};

// una sola conexion para todo: ranking, login y juegos del admin
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// para probar en la compu sin tocar la base real: VITE_EMULADOR=1 npm run dev (con los emuladores de firebase prendidos)
if (import.meta.env.VITE_EMULADOR) {
	connectFirestoreEmulator(db, '127.0.0.1', 8199);
	connectAuthEmulator(getAuth(app), 'http://127.0.0.1:9199', { disableWarnings: true });
}
