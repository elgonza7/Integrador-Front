import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { app } from './firebase.js';

/** @typedef {import('firebase/auth').User} Usuario */

// el uid del usuario admin que cree en firebase authentication, es el mismo que esta en firestore.rules
export const ADMIN_UID = 'FbUm1gU8BdMygok9PTAtmKv479H3';

const auth = getAuth(app);

/**
 * @param {string} email
 * @param {string} clave
 */
export const iniciarSesion = (email, clave) => signInWithEmailAndPassword(auth, email.trim(), clave);

export const cerrarSesion = () => signOut(auth);

/**
 * avisa cada vez que alguien entra o sale. firebase recuerda la sesion aunque recargues
 * @param {(usuario: Usuario | null) => void} alCambiar
 * @returns {() => void} funcion para dejar de escuchar
 */
export const escucharUsuario = (alCambiar) => onAuthStateChanged(auth, alCambiar);

/** @param {unknown} error */
export function mensajeError(error) {
	const codigo = /** @type {{ code?: string }} */ (error)?.code ?? '';
	if (codigo === 'auth/invalid-credential' || codigo === 'auth/wrong-password' || codigo === 'auth/user-not-found') {
		return 'Email o contraseña incorrectos.';
	}
	if (codigo === 'auth/invalid-email') return 'El email no es válido.';
	if (codigo === 'auth/too-many-requests') return 'Demasiados intentos. Esperá un rato y probá de nuevo.';
	if (codigo === 'auth/network-request-failed') return 'No hay conexión. Revisá internet.';
	if (codigo === 'permission-denied') return 'No tenés permiso. ¿Pegaste las reglas nuevas en Firestore?';
	// el ingreso anonimo (nombres unicos sin registrarse) esta apagado en la consola de firebase
	if (codigo === 'auth/admin-restricted-operation' || codigo === 'auth/operation-not-allowed') {
		return 'Falta activar el ingreso anónimo en Firebase (Authentication → Método de acceso → Anónimo).';
	}
	return 'Algo salió mal. Probá de nuevo.';
}
