import { collection, doc, getDocs, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase.js';

/** @typedef {{ capciosa: string, medio: string, regalada: string }} Pistas */
/** @typedef {Record<number, Pistas>} PistasPorAño */

// un documento por año, el id es el año ("2007") y adentro las 3 pistas
const coleccion = collection(db, 'pistas');

/** @returns {Promise<PistasPorAño>} */
export async function listarPistas() {
	const snap = await getDocs(coleccion);
	/** @type {PistasPorAño} */
	const pistas = {};
	for (const d of snap.docs) {
		const año = Number(d.id);
		const datos = d.data();
		if (!Number.isInteger(año)) continue;
		pistas[año] = { capciosa: String(datos.capciosa), medio: String(datos.medio), regalada: String(datos.regalada) };
	}
	return pistas;
}

/**
 * sirve para crear y para editar: setDoc crea el documento si no existe o lo pisa si ya estaba
 * @param {number} año
 * @param {Pistas} pistas
 */
export const guardarPistas = (año, pistas) => setDoc(doc(coleccion, String(año)), pistas);

/** @param {number} año */
export const borrarPistas = (año) => deleteDoc(doc(coleccion, String(año)));

/**
 * sube de una todas las pistas que se le pasen (para pasar las de ayudas.js a la base).
 * writeBatch manda todo junto: o se guardan todas o ninguna
 * @param {PistasPorAño} pistas
 */
export async function subirPistas(pistas) {
	const lote = writeBatch(db);
	for (const [año, p] of Object.entries(pistas)) {
		lote.set(doc(coleccion, String(año)), { capciosa: p.capciosa, medio: p.medio, regalada: p.regalada });
	}
	await lote.commit();
}
