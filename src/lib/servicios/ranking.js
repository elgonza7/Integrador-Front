import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, getCountFromServer, runTransaction } from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUid } from './identidad.js';
import { IDS_MODOS } from '#lib/juego/constants.js';

// una plataforma, 'azar' o 'retro' (cada una tiene su ranking)
/** @typedef {import('#lib/juego/constants.js').Modo} Plataforma */
/** @typedef {{ id: string, nombre: string, puntos: number, tiempo: number }} Fila */

export const TOP = 4;

// nadie juega 8 juegos en menos de 10 segundos: menos que eso es trampa (igual que en firestore.rules)
export const TIEMPO_MINIMO = 10000;

// hay 10 rankings: cada plataforma (y al azar) con su normal y su hardcore.
// rankings/{plataforma-modo}/puntajes/{uid}: un documento por jugador, con su mejor partida
/** @param {Plataforma} plataforma @param {boolean} hardcore */
const tabla = (plataforma, hardcore) => `${plataforma}-${hardcore ? 'hardcore' : 'normal'}`;

/** @param {Plataforma} plataforma @param {boolean} hardcore */
const coleccion = (plataforma, hardcore) => collection(db, 'rankings', tabla(plataforma, hardcore), 'puntajes');

/**
 * una partida es mejor si tiene mas puntos, y con los mismos puntos, si se hizo en menos tiempo
 * @param {{ puntos: number, tiempo: number }} a @param {{ puntos: number, tiempo: number }} b
 */
export const esMejor = (a, b) => a.puntos > b.puntos || (a.puntos === b.puntos && a.tiempo < b.tiempo);

/**
 * @param {string} nombre @param {number} puntos @param {number} tiempo @param {Plataforma} plataforma @param {boolean} hardcore
 */
function validarPuntaje(nombre, puntos, tiempo, plataforma, hardcore) {
	const nombreLimpio = nombre.trim();
	const maximo = hardcore ? 800 : 400;
	if (!nombreLimpio || nombreLimpio.length > 20) {
		throw new RangeError('El nombre debe tener entre 1 y 20 caracteres.');
	}
	if (!Number.isInteger(puntos) || puntos < 0 || puntos > maximo) {
		throw new RangeError(`El puntaje debe ser un número entero entre 0 y ${maximo}.`);
	}
	if (!Number.isInteger(tiempo) || tiempo < TIEMPO_MINIMO || tiempo > 3600000) {
		throw new RangeError('El tiempo tiene que estar entre 10 segundos y 1 hora.');
	}
	if (!IDS_MODOS.includes(plataforma)) throw new RangeError('Plataforma desconocida.');
}

/**
 * guarda la partida si es la mejor del jugador en ese ranking.
 * devuelve la mejor que queda guardada (la nueva o la que ya tenia)
 * @param {{ nombre: string, puntos: number, tiempo: number, plataforma: Plataforma, hardcore: boolean }} partida
 * @returns {Promise<{ puntos: number, tiempo: number }>}
 */
export async function guardarPuntaje({ nombre, puntos, tiempo, plataforma, hardcore }) {
	validarPuntaje(nombre, puntos, tiempo, plataforma, hardcore);
	const uid = await obtenerUid();
	const ref = doc(coleccion(plataforma, hardcore), uid);
	return runTransaction(db, async (t) => {
		const actual = await t.get(ref);
		const anterior = actual.exists() ? { puntos: Number(actual.data().puntos), tiempo: Number(actual.data().tiempo) } : null;
		const nueva = { puntos, tiempo };
		if (anterior && !esMejor(nueva, anterior)) return anterior;
		t.set(ref, { nombre, puntos, tiempo });
		return nueva;
	});
}

/** @param {import('firebase/firestore').QueryDocumentSnapshot | import('firebase/firestore').DocumentSnapshot} d @returns {Fila} */
const aFila = (d) => {
	const datos = d.data() ?? {};
	return { id: d.id, nombre: String(datos.nombre), puntos: Number(datos.puntos), tiempo: Number(datos.tiempo) };
};

/**
 * los primeros del ranking y la posicion de este jugador
 * @param {Plataforma} plataforma @param {boolean} hardcore
 * @returns {Promise<{ top: Fila[], yo: (Fila & { posicion: number }) | null }>}
 */
export async function obtenerRanking(plataforma, hardcore) {
	const col = coleccion(plataforma, hardcore);
	// pido por puntos nomas (asi no hace falta crear un indice compuesto en firebase)
	// y el desempate por tiempo lo hago aca. traigo de mas por si hay empates en el corte
	const snap = await getDocs(query(col, orderBy('puntos', 'desc'), limit(TOP * 10)));
	const top = snap.docs
		.map(aFila)
		.sort((a, b) => b.puntos - a.puntos || a.tiempo - b.tiempo)
		.slice(0, TOP);

	const uid = await obtenerUid();
	const miDoc = await getDoc(doc(col, uid));
	if (!miDoc.exists()) return { top, yo: null };

	const yo = aFila(miDoc);
	// mi posicion = los que tienen mas puntos + los que empatan pero fueron mas rapidos + 1
	const [masPuntos, masRapidos] = await Promise.all([
		getCountFromServer(query(col, where('puntos', '>', yo.puntos))).then((r) => r.data().count),
		contarMasRapidos(col, yo)
	]);
	return { top, yo: { ...yo, posicion: masPuntos + masRapidos + 1 } };
}

// los que empatan en puntos pero fueron mas rapidos. se cuentan en el servidor (1 lectura)
// en vez de traerlos a todos: con miles de jugadores empatados eran miles de lecturas
/** @param {import('firebase/firestore').CollectionReference} col @param {{ puntos: number, tiempo: number }} yo */
async function contarMasRapidos(col, yo) {
	try {
		const r = await getCountFromServer(query(col, where('puntos', '==', yo.puntos), where('tiempo', '<', yo.tiempo)));
		return r.data().count;
	} catch (error) {
		// si todavia no esta creado el indice (firestore.indexes.json), cuento a mano pero con tope
		console.warn('Falta el indice puntos + tiempo del ranking:', error);
		const empatados = await getDocs(query(col, where('puntos', '==', yo.puntos), limit(200)));
		return empatados.docs.filter((d) => d.data().tiempo < yo.tiempo).length;
	}
}

/**
 * si el jugador se cambia el nombre, lo actualizo en los rankings donde ya estaba
 * @param {string} nombre
 */
export async function renombrarEnRankings(nombre) {
	const uid = await obtenerUid();
	const tablas = IDS_MODOS.flatMap((p) => [coleccion(p, false), coleccion(p, true)]);
	await Promise.all(
		tablas.map((col) =>
			runTransaction(db, async (t) => {
				const ref = doc(col, uid);
				const actual = await t.get(ref);
				if (actual.exists()) t.update(ref, { nombre });
			})
		)
	);
}
