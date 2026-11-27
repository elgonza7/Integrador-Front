import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { app, db } from './firebase.js';
import { leer, guardar } from '#lib/utilidades/storage.js';

// cada navegador tiene un id unico sin registrarse (autenticacion anonima de firebase).
// si borras los datos del navegador o cambias de compu, ese id se pierde y con el tu nombre.
// los nombres se reservan en firestore: nombres/{nombre en minuscula} -> { uid, nombre }

const auth = getAuth(app);

// letras (con tildes y ñ), numeros, espacios, punto, guion y guion bajo
export const NOMBRE_VALIDO = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,20}$/;

export class NombreOcupado extends Error {}

/** @returns {Promise<import('firebase/auth').User | null>} */
function usuarioActual() {
	// la primera vez firebase tarda un poco en saber si ya habia una sesion guardada
	return new Promise((resolver) => {
		const dejar = onAuthStateChanged(auth, (u) => {
			dejar();
			resolver(u);
		});
	});
}

/**
 * el id de este navegador. si no tiene, entra como anonimo y firebase le crea uno
 * @returns {Promise<string>}
 */
export async function obtenerUid() {
	const usuario = await usuarioActual();
	if (usuario) return usuario.uid;
	const credencial = await signInAnonymously(auth);
	return credencial.user.uid;
}

/** @param {string} nombre */
const clave = (nombre) => nombre.trim().toLowerCase();

/**
 * el nombre de este jugador, o null si todavia no eligio uno
 * @returns {Promise<string | null>}
 */
export async function obtenerMiNombre() {
	try {
		const uid = await obtenerUid();
		const snap = await getDoc(doc(db, 'jugadores', uid));
		const nombre = snap.exists() ? String(snap.data().nombre) : null;
		guardar('nombre', nombre);
		return nombre;
	} catch (error) {
		// sin internet uso el ultimo que conoci
		console.warn('No se pudo leer el nombre:', error);
		return /** @type {string | null} */ (leer('nombre', null));
	}
}

/** el ultimo nombre conocido, sin esperar a firebase (para mostrar algo rapido) */
export const nombreGuardado = () => /** @type {string | null} */ (leer('nombre', null));

/**
 * reserva el nombre para este jugador. si ya tenia otro, libera el viejo.
 * todo en una transaccion: si dos personas piden el mismo nombre a la vez, solo uno lo consigue
 * @param {string} nombre
 * @returns {Promise<string>} el nombre guardado
 */
export async function elegirNombre(nombre) {
	const limpio = nombre.trim().replace(/\s+/g, ' ');
	if (!NOMBRE_VALIDO.test(limpio)) throw new RangeError('El nombre tiene que tener de 2 a 20 letras o números.');
	const uid = await obtenerUid();

	await runTransaction(db, async (t) => {
		const refNombre = doc(db, 'nombres', clave(limpio));
		const refJugador = doc(db, 'jugadores', uid);
		const [ocupado, jugador] = await Promise.all([t.get(refNombre), t.get(refJugador)]);

		if (ocupado.exists() && ocupado.data().uid !== uid) throw new NombreOcupado(`"${limpio}" ya lo usa otra persona.`);

		// si cambia de nombre, el viejo queda libre para otro
		const viejo = jugador.exists() ? String(jugador.data().nombre) : null;
		if (viejo && clave(viejo) !== clave(limpio)) t.delete(doc(db, 'nombres', clave(viejo)));

		t.set(refNombre, { uid, nombre: limpio });
		t.set(refJugador, { nombre: limpio });
	});

	guardar('nombre', limpio);
	return limpio;
}
