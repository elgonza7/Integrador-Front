import { collection, doc, getDocs, addDoc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from './firebase.js';
import { IDS_PLATAFORMAS } from '#lib/juego/constants.js';

/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {{ nombre: string, año: number, imagen: string | null, plataformas: Plataforma[] }} DatosJuego */
/** @typedef {DatosJuego & { id: string }} JuegoGuardado */

// los juegos que carga el admin, la imagen va adentro del documento en base64
const coleccion = collection(db, 'juegos');

/** @returns {Promise<JuegoGuardado[]>} */
export async function listarJuegos() {
	const snap = await getDocs(query(coleccion, orderBy('nombre')));
	return snap.docs.map((d) => {
		const datos = d.data();
		// los juegos cargados antes de las plataformas no tienen el campo: valen para las 3
		/** @type {Plataforma[]} */
		const plataformas = Array.isArray(datos.plataformas) && datos.plataformas.length > 0 ? datos.plataformas : [...IDS_PLATAFORMAS];
		return { id: d.id, nombre: String(datos.nombre), año: Number(datos['año']), imagen: datos.imagen ?? null, plataformas };
	});
}

/**
 * @param {DatosJuego} datos
 * @returns {Promise<string>} el id del juego nuevo
 */
export async function crearJuego(datos) {
	const ref = await addDoc(coleccion, datos);
	return ref.id;
}

/**
 * setDoc pisa el documento entero con los datos nuevos
 * @param {string} id
 * @param {DatosJuego} datos
 */
export const editarJuego = (id, datos) => setDoc(doc(coleccion, id), datos);

/** @param {string} id */
export const borrarJuego = (id) => deleteDoc(doc(coleccion, id));
