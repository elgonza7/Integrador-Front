import { doc, getDoc, runTransaction, increment } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';

// votos/{año} -> { conteo: { idJuego: cantidad } }
// votos/{año}/votantes/{uid} -> { juego }: para que cada uno vote una sola vez por año

/** @param {number} año */
const refAño = (año) => doc(db, 'votos', String(año));
/** @param {number} año @param {string} uid */
const refVotante = (año, uid) => doc(db, 'votos', String(año), 'votantes', uid);

/**
 * los votos de ese año
 * @param {number} año
 * @returns {Promise<Record<string, number>>}
 */
export async function obtenerVotos(año) {
	const snap = await getDoc(refAño(año));
	return snap.exists() ? (snap.data().conteo ?? {}) : {};
}

/**
 * a que juego vote yo ese año (null si todavia no vote)
 * @param {number} año
 * @returns {Promise<string | null>}
 */
export async function miVoto(año) {
	const uid = await obtenerUid();
	const snap = await getDoc(refVotante(año, uid));
	return snap.exists() ? snap.data().juego : null;
}

/**
 * voto un juego. en una transaccion: me anoto como votante y sumo 1 al juego.
 * si ya habia votado no suma de nuevo. devuelve el juego que quedo votado
 * @param {number} año @param {string} juego
 */
export async function votar(año, juego) {
	const uid = await obtenerUid();
	return runTransaction(db, async (t) => {
		const yo = await t.get(refVotante(año, uid));
		if (yo.exists()) return /** @type {string} */ (yo.data().juego);
		t.set(refVotante(año, uid), { juego });
		t.set(refAño(año), { conteo: { [juego]: increment(1) } }, { merge: true });
		return juego;
	});
}
