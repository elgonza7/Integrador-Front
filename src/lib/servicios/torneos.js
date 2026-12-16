import { doc, getDoc, setDoc, updateDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';
import { LARGO_CODIGO } from './salas.js';

/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('#lib/juego/online.js').Resultado} Resultado */
/** @typedef {import('./salas.js').JuegoSala} JuegoSala */
/** @typedef {{ nombre: string, res: Resultado[] }} Fila */
/**
 * @typedef {{
 *   host: string,
 *   plataformas: Plataforma[],
 *   estado: 'esperando' | 'jugando' | 'terminado',
 *   juegos: JuegoSala[],
 *   jugadores: Record<string, Fila>,
 *   siguiente?: string
 * }} Torneo
 */

export const MIN_JUGADORES = 3;
export const MAX_JUGADORES = 5;

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** @param {string} codigo */
const ref = (codigo) => doc(db, 'torneos', codigo);

const codigoNuevo = () => Array.from({ length: LARGO_CODIGO }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');

/**
 * crea un torneo con este jugador como host
 * @param {string} nombre @param {Plataforma[]} [plataformas] en el orden que se juegan
 * @returns {Promise<string>} el codigo
 */
export async function crearTorneo(nombre, plataformas = []) {
	const uid = await obtenerUid();
	for (let i = 0; i < 5; i++) {
		const codigo = codigoNuevo();
		if ((await getDoc(ref(codigo))).exists()) continue;
		await setDoc(ref(codigo), {
			host: uid,
			plataformas,
			estado: 'esperando',
			juegos: [],
			jugadores: { [uid]: { nombre, res: [] } },
			creado: serverTimestamp()
		});
		return codigo;
	}
	throw new Error('No se pudo crear el torneo');
}

/**
 * entra al torneo. si ya estaba adentro no hace nada
 * @param {string} codigo @param {string} nombre
 * @returns {Promise<'ok' | 'lleno' | 'empezado' | 'no-existe'>}
 */
export async function unirseATorneo(codigo, nombre) {
	const uid = await obtenerUid();
	return runTransaction(db, async (t) => {
		const snap = await t.get(ref(codigo));
		if (!snap.exists()) return 'no-existe';
		const torneo = /** @type {Torneo} */ (snap.data());
		if (torneo.jugadores[uid]) return 'ok';
		if (torneo.estado !== 'esperando') return 'empezado';
		if (Object.keys(torneo.jugadores).length >= MAX_JUGADORES) return 'lleno';
		t.update(ref(codigo), { [`jugadores.${uid}`]: { nombre, res: [] } });
		return 'ok';
	});
}

/**
 * avisa cada vez que cambia el torneo
 * @param {string} codigo @param {(torneo: Torneo | null) => void} alCambiar @param {(error: Error) => void} alFallar
 */
export const escucharTorneo = (codigo, alCambiar, alFallar) =>
	onSnapshot(ref(codigo), (snap) => alCambiar(snap.exists() ? /** @type {Torneo} */ (snap.data()) : null), alFallar);

/** @param {string} codigo @param {Plataforma[]} plataformas */
export const elegirPlataformasTorneo = (codigo, plataformas) => updateDoc(ref(codigo), { plataformas });

/** el host arranca con los juegos para todos @param {string} codigo @param {JuegoSala[]} juegos */
export const empezarTorneo = (codigo, juegos) => updateDoc(ref(codigo), { juegos, estado: 'jugando' });

/** el host lo da por terminado (si alguien se fue y no termina) @param {string} codigo */
export const cerrarTorneo = (codigo) => updateDoc(ref(codigo), { estado: 'terminado' });

/** el host avisa a donde se van todos para jugar otro @param {string} codigo @param {string} nuevo */
export const avisarSiguiente = (codigo, nuevo) => updateDoc(ref(codigo), { siguiente: nuevo });

/** @param {string} codigo @param {string} uid @param {Fila} fila */
export const guardarFila = (codigo, uid, fila) => updateDoc(ref(codigo), { [`jugadores.${uid}`]: fila });
