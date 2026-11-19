import {
	collection,
	doc,
	getDoc,
	getDocs,
	query,
	where,
	orderBy,
	limit,
	getCountFromServer,
	runTransaction
} from 'firebase/firestore';
import { db } from './firebase.js';

/** @typedef {{ id: string, nombre: string, puntos: number }} Fila */

export const TOP = 4;

/** @param {string} nombre @param {number} puntos @param {boolean} hardcore */
function validarPuntaje(nombre, puntos, hardcore) {
	const nombreLimpio = nombre.trim();
	const maximo = hardcore ? 800 : 400;
	if (!nombreLimpio || nombreLimpio.length > 20) {
		throw new RangeError('El nombre debe tener entre 1 y 20 caracteres.');
	}
	if (!Number.isInteger(puntos) || puntos < 0 || puntos > maximo) {
		throw new RangeError(`El puntaje debe ser un número entero entre 0 y ${maximo}.`);
	}
}

/** @param {boolean} hardcore */
const coleccion = (hardcore) => collection(db, hardcore ? 'ranking_hardcore' : 'ranking_normal');

// un documento por nombre, asi cada jugador aparece una sola vez
/** @param {string} nombre */
const idJugador = (nombre) => 'j_' + nombre.trim().toLowerCase().replaceAll('/', '-');

/**
 * @param {string} nombre
 * @param {number} puntos
 * @param {boolean} hardcore
 * @returns {Promise<number>}
 */
export function guardarPuntaje(nombre, puntos, hardcore) {
	validarPuntaje(nombre, puntos, hardcore);
	const ref = doc(coleccion(hardcore), idJugador(nombre));
	// solo piso el puntaje si es mejor que el que ya tenia
	return runTransaction(db, async (t) => {
		const actual = await t.get(ref);
		const anterior = actual.exists() ? Number(actual.data().puntos) : -1;
		if (puntos <= anterior) return anterior;
		t.set(ref, { nombre, puntos });
		return puntos;
	});
}

/**
 * @param {boolean} hardcore
 * @param {string} nombre
 * @returns {Promise<{ top: Fila[], yo: (Fila & { posicion: number }) | null }>}
 */
export async function obtenerRanking(hardcore, nombre) {
	const col = coleccion(hardcore);
	const snap = await getDocs(query(col, orderBy('puntos', 'desc'), limit(TOP)));
	const top = snap.docs.map((d) => ({ id: d.id, nombre: String(d.data().nombre), puntos: Number(d.data().puntos) }));

	if (!nombre.trim()) return { top, yo: null };

	const miDoc = await getDoc(doc(col, idJugador(nombre)));
	if (!miDoc.exists()) return { top, yo: null };

	const puntos = Number(miDoc.data().puntos);
	// mi posicion = cuantos tienen mas puntos que yo + 1
	const mejores = await getCountFromServer(query(col, where('puntos', '>', puntos)));
	return {
		top,
		yo: { id: miDoc.id, nombre: String(miDoc.data().nombre), puntos, posicion: mejores.data().count + 1 }
	};
}
