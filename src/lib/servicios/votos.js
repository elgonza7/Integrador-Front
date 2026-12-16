import { doc, getDoc, getDocs, collection, runTransaction, increment } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';

// votos/{año} -> { conteo: { idJuego: cantidad } }: el total de siempre (para los tops)
// votos/{año}/semanas/{semana} -> { conteo }: los votos de esa semana (para los porcentajes)
// votos/{año}/votantes/{semana}_{uid} -> { juego }: cada uno vota una vez por año por semana

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

// numero de semana desde 1970 (igual que en firestore.rules, asi coinciden)
export const semanaActual = () => Math.floor(Date.now() / SEMANA_MS);

// cuantos dias faltan para que cambien los juegos
export const diasParaCambio = () => Math.ceil(((semanaActual() + 1) * SEMANA_MS - Date.now()) / DIA_MS);

/** @param {number} año */
const refAño = (año) => doc(db, 'votos', String(año));
/** @param {number} año */
const refSemana = (año) => doc(db, 'votos', String(año), 'semanas', String(semanaActual()));
/** @param {number} año @param {string} uid */
const refVotante = (año, uid) => doc(db, 'votos', String(año), 'votantes', `${semanaActual()}_${uid}`);

/**
 * los votos de esta semana de ese año
 * @param {number} año
 * @returns {Promise<Record<string, number>>}
 */
export async function obtenerVotos(año) {
	const snap = await getDoc(refSemana(año));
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
 * a que juego vote yo esta semana en ese año (null si todavia no vote)
 * @param {number} año
 * @returns {Promise<string | null>}
 */
export async function miVoto(año) {
	const uid = await obtenerUid();
	const snap = await getDoc(refVotante(año, uid));
	return snap.exists() ? snap.data().juego : null;
}

/**
 * voto un juego. en una transaccion: me anoto como votante y sumo 1 en la semana y en el total.
 * si ya habia votado no suma de nuevo. devuelve el juego que quedo votado
 * @param {number} año @param {string} juego
 */
export async function votar(año, juego) {
	const uid = await obtenerUid();
	return runTransaction(db, async (t) => {
		const yo = await t.get(refVotante(año, uid));
		if (yo.exists()) return /** @type {string} */ (yo.data().juego);
		t.set(refVotante(año, uid), { juego });
		t.set(refSemana(año), { conteo: { [juego]: increment(1) } }, { merge: true });
		t.set(refAño(año), { conteo: { [juego]: increment(1) } }, { merge: true });
		return juego;
	});
}
