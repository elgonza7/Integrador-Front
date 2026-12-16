import { doc, getDoc, getDocs, collection, runTransaction, increment } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';

// votos/{año} -> { conteo: { idJuego: cantidad } }: el total de siempre (para los tops)
// votos/{año}/dias/{dia} -> { conteo }: los votos de ese dia (para los porcentajes)
// votos/{año}/votantes/{dia}_{uid} -> { juego }: cada uno vota una vez por año por dia

const DIA_MS = 24 * 60 * 60 * 1000;
// el dia cambia a la medianoche de argentina (utc-3), no a las 21
const CORRIMIENTO_MS = 3 * 60 * 60 * 1000;

// numero de dia desde 1970 (igual que en firestore.rules, asi coinciden)
export const diaActual = () => Math.floor((Date.now() - CORRIMIENTO_MS) / DIA_MS);

// cuantas horas faltan para que cambien los juegos
export const horasParaCambio = () => Math.ceil(((diaActual() + 1) * DIA_MS + CORRIMIENTO_MS - Date.now()) / (60 * 60 * 1000));

/** @param {number} año */
const refAño = (año) => doc(db, 'votos', String(año));
/** @param {number} año */
const refDia = (año) => doc(db, 'votos', String(año), 'dias', String(diaActual()));
/** @param {number} año @param {string} uid */
const refVotante = (año, uid) => doc(db, 'votos', String(año), 'votantes', `${diaActual()}_${uid}`);

/**
 * los votos de hoy de ese año
 * @param {number} año
 * @returns {Promise<Record<string, number>>}
 */
export async function obtenerVotos(año) {
	const snap = await getDoc(refDia(año));
	return snap.exists() ? (snap.data().conteo ?? {}) : {};
}

/**
 * los votos de siempre de todos los años, para los tops
 * @returns {Promise<Map<number, Record<string, number>>>}
 */
export async function votosHistoricos() {
	const snap = await getDocs(collection(db, 'votos'));
	return new Map(snap.docs.map((d) => [Number(d.id), d.data().conteo ?? {}]));
}

/**
 * a que juego vote yo hoy en ese año (null si todavia no vote)
 * @param {number} año
 * @returns {Promise<string | null>}
 */
export async function miVoto(año) {
	const uid = await obtenerUid();
	const snap = await getDoc(refVotante(año, uid));
	return snap.exists() ? snap.data().juego : null;
}

/**
 * voto un juego. en una transaccion: me anoto como votante y sumo 1 en el dia y en el total.
 * si ya habia votado no suma de nuevo. devuelve el juego que quedo votado
 * @param {number} año @param {string} juego
 */
export async function votar(año, juego) {
	const uid = await obtenerUid();
	return runTransaction(db, async (t) => {
		const yo = await t.get(refVotante(año, uid));
		if (yo.exists()) return /** @type {string} */ (yo.data().juego);
		t.set(refVotante(año, uid), { juego });
		t.set(refDia(año), { conteo: { [juego]: increment(1) } }, { merge: true });
		t.set(refAño(año), { conteo: { [juego]: increment(1) } }, { merge: true });
		return juego;
	});
}
