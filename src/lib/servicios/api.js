import { leer, guardar } from '#lib/utilidades/storage.js';
import { CACHE_TTL_MS, JUEGOS_POR_SESION, IDS_PLATAFORMAS } from '#lib/juego/constants.js';
import { JUEGOS } from '#lib/datos/games.js';
import { pistas as PISTAS_RESPALDO } from '#lib/datos/ayudas.js';
import { listarJuegos } from '#lib/servicios/juegosAdmin.js';
import { listarPistas } from '#lib/servicios/pistasAdmin.js';

/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {{ id: number | string, nombre: string, imagen: string | null, año: number, plataformas: Plataforma[], generos?: string[], popularidad?: number }} Juego */
/** @typedef {'api' | 'cache' | 'respaldo'} Origen */
/** @typedef {import('#lib/servicios/pistasAdmin.js').PistasPorAño} PistasPorAño */

/** @type {Juego[]} */
// los de respaldo no tienen plataforma, valen para las 3
const JUEGOS_RESPALDO = JUEGOS.map(([nombre, año], i) => ({ id: `local-${i}`, nombre: String(nombre), imagen: null, año: Number(año), plataformas: [...IDS_PLATAFORMAS] }));

/**
 * junta los juegos de igdb (o cache/respaldo) con los que cargo el admin en firestore.
 * si un juego esta en los dos, queda el del admin
 * @returns {Promise<{ juegos: Juego[], origen: Origen }>}
 */
export async function obtenerJuegos() {
	const [base, propios] = await Promise.all([juegosBase(), juegosDelAdmin()]);
	const nombres = new Set(propios.map((j) => j.nombre.toLowerCase()));
	const juegos = [...propios, ...base.juegos.filter((j) => !nombres.has(j.nombre.toLowerCase()))];
	return { juegos, origen: base.origen };
}

// los del admin no van a la cache porque las imagenes en base64 llenarian el localStorage
/** @returns {Promise<Juego[]>} */
async function juegosDelAdmin() {
	try {
		const juegos = await conLimite(listarJuegos({ conCache: true }));
		return juegos.map((j) => ({ ...j, id: 'admin-' + j.id }));
	} catch (error) {
		console.warn('No se pudieron leer los juegos del admin:', error);
		return [];
	}
}

/**
 * las pistas estan en firestore (las edita el admin). siempre las pido de nuevo para que un cambio
 * se vea enseguida; si firestore falla uso la ultima copia guardada y si no hay, las de ayudas.js
 * @returns {Promise<PistasPorAño>}
 */
export async function obtenerPistas() {
	try {
		const pistas = await conLimite(listarPistas({ conCache: true }));
		// si la coleccion esta vacia (todavia no se subieron) sigo con el respaldo
		if (Object.keys(pistas).length === 0) throw new Error('No hay pistas en Firestore');
		guardar('cachePistas', pistas);
		return pistas;
	} catch (error) {
		console.warn('No se pudieron leer las pistas de Firestore:', error);
		const cache = /** @type {PistasPorAño | null} */ (leer('cachePistas', null));
		return cache && Object.keys(cache).length > 0 ? cache : PISTAS_RESPALDO;
	}
}

/**
 * si firestore tarda mucho (por ejemplo sin internet) no hago esperar al juego
 * @template T
 * @param {Promise<T>} promesa
 * @returns {Promise<T>}
 */
function conLimite(promesa, ms = 4000) {
	/** @type {Promise<never>} */
	const espera = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error(`firestore tardo mas de ${ms / 1000}s`)), ms));
	return Promise.race([promesa, espera]);
}

// si cambio como se arma la lista (años corregidos, repetidos) subo esto y la cache vieja no sirve
const VERSION_CACHE = 4;

/** @returns {Promise<{ juegos: Juego[], origen: Origen }>} */
async function juegosBase() {
	const cache = /** @type {{ timestamp: number, version?: number, juegos: Juego[] } | null} */ (leer('cacheJuegos', null));
	// una cache vieja (de antes de las plataformas y los generos) no sirve
	const cacheValido = cache && Array.isArray(cache.juegos) && cache.juegos.length >= JUEGOS_POR_SESION && Array.isArray(cache.juegos[0].plataformas) && Array.isArray(cache.juegos[0].generos) && typeof cache.juegos[0].popularidad === 'number' && cache.version === VERSION_CACHE;

	// si ya los pedi hace menos de 24hs no los vuelvo a pedir
	if (cacheValido && Date.now() - cache.timestamp < CACHE_TTL_MS) {
		return { juegos: cache.juegos, origen: 'cache' };
	}

	try {
		// igdb no deja pedir desde el navegador, por eso va por /api/juegos
		const respuesta = await fetch('/api/juegos');
		if (!respuesta.ok) throw new Error(`/api/juegos respondió ${respuesta.status}`);

		/** @type {{ juegos: Juego[] }} */
		const { juegos } = await respuesta.json();
		if (juegos.length < JUEGOS_POR_SESION) throw new Error('La API devolvio muy pocos juegos');

		guardar('cacheJuegos', { timestamp: Date.now(), version: VERSION_CACHE, juegos });
		return { juegos, origen: 'api' };
	} catch (error) {
		console.warn('No se pudo usar IGDB:', error);
		// si falla uso la cache vieja o los juegos de games.js
		if (cacheValido) return { juegos: cache.juegos, origen: 'cache' };
		return { juegos: JUEGOS_RESPALDO, origen: 'respaldo' };
	}
}
