import { doc, getDoc, setDoc, updateDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';

/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('#lib/juego/online.js').Resultado} Resultado */
/** @typedef {{ id: number | string, nombre: string, imagen: string | null, año: number, generos: string[], linea: number[], plataforma?: Plataforma }} JuegoSala */
/**
 * @typedef {{
 *   host: string, hostNombre: string,
 *   invitado: string | null, invitadoNombre: string | null,
 *   plataforma: Plataforma | null,
 *   estado: 'esperando' | 'jugando',
 *   juegos: JuegoSala[],
 *   resHost: Resultado[], resInvitado: Resultado[],
 *   revanchaHost?: boolean, revanchaInvitado?: boolean, nuevaSala?: string
 * }} Sala
 */

// sin letras que se confunden (O con 0, I con 1)
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 5;

/** @param {string} codigo */
const ref = (codigo) => doc(db, 'salas', codigo);

function codigoNuevo() {
	return Array.from({ length: LARGO_CODIGO }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
}

/** @param {string} codigo */
export const codigoValido = (codigo) => codigo.length === LARGO_CODIGO && [...codigo].every((c) => LETRAS.includes(c));

/**
 * crea una sala vacia con este jugador como host
 * @param {string} nombre
 * @param {Plataforma | null} [plataforma] en la revancha ya viene elegida
 * @returns {Promise<string>} el codigo
 */
export async function crearSala(nombre, plataforma = null) {
	const uid = await obtenerUid();
	// pruebo codigos hasta encontrar uno libre (casi siempre el primero)
	for (let i = 0; i < 5; i++) {
		const codigo = codigoNuevo();
		if ((await getDoc(ref(codigo))).exists()) continue;
		await setDoc(ref(codigo), {
			host: uid,
			hostNombre: nombre,
			invitado: null,
			invitadoNombre: null,
			plataforma,
			estado: 'esperando',
			juegos: [],
			resHost: [],
			resInvitado: [],
			creada: serverTimestamp()
		});
		return codigo;
	}
	throw new Error('No se pudo crear la sala');
}

/**
 * entra como rival. si ya estaba adentro no hace nada
 * @param {string} codigo @param {string} nombre
 * @returns {Promise<'ok' | 'llena' | 'no-existe'>}
 */
export async function unirseASala(codigo, nombre) {
	const uid = await obtenerUid();
	return runTransaction(db, async (t) => {
		const snap = await t.get(ref(codigo));
		if (!snap.exists()) return 'no-existe';
		const sala = /** @type {Sala} */ (snap.data());
		if (sala.host === uid || sala.invitado === uid) return 'ok';
		if (sala.invitado) return 'llena';
		t.update(ref(codigo), { invitado: uid, invitadoNombre: nombre });
		return 'ok';
	});
}

/**
 * avisa cada vez que cambia la sala (en vivo)
 * @param {string} codigo @param {(sala: Sala | null) => void} alCambiar @param {(error: Error) => void} alFallar
 */
export const escucharSala = (codigo, alCambiar, alFallar) =>
	onSnapshot(ref(codigo), (snap) => alCambiar(snap.exists() ? /** @type {Sala} */ (snap.data()) : null), alFallar);

/** @param {string} codigo @param {Plataforma} plataforma */
export const elegirPlataformaSala = (codigo, plataforma) => updateDoc(ref(codigo), { plataforma });

/** el host arranca: guarda los juegos para los dos @param {string} codigo @param {JuegoSala[]} juegos */
export const empezarSala = (codigo, juegos) => updateDoc(ref(codigo), { juegos, estado: 'jugando' });

/** @param {string} codigo @param {boolean} soyHost */
export const pedirRevancha = (codigo, soyHost) => updateDoc(ref(codigo), soyHost ? { revanchaHost: true } : { revanchaInvitado: true });

/** el host avisa a donde se van los dos @param {string} codigo @param {string} nueva */
export const avisarNuevaSala = (codigo, nueva) => updateDoc(ref(codigo), { nuevaSala: nueva });

/** @param {string} codigo @param {boolean} soyHost @param {Resultado[]} resultados */
export const guardarResultados = (codigo, soyHost, resultados) =>
	updateDoc(ref(codigo), soyHost ? { resHost: resultados } : { resInvitado: resultados });
