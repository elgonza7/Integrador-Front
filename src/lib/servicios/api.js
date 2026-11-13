import { leer, guardar } from '#lib/utilidades/storage.js';
import { CACHE_TTL_MS, JUEGOS_POR_SESION } from '#lib/juego/constants.js';
import { JUEGOS } from '#lib/datos/games.js';
import { listarJuegos } from '#lib/servicios/juegosAdmin.js';

/** @typedef {{ id: number | string, nombre: string, imagen: string | null, año: number }} Juego */
/** @typedef {'api' | 'cache' | 'respaldo'} Origen */

/** @type {Juego[]} */
const JUEGOS_RESPALDO = JUEGOS.map(([nombre, año], i) => ({ id: `local-${i}`, nombre: String(nombre), imagen: null, año: Number(año) }));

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
		// si firestore tarda mucho (sin internet) no hago esperar al juego, sigo sin estos
		/** @type {Promise<never>} */
		const espera = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('firestore tardo mas de 4s')), 4000));
		const juegos = await Promise.race([listarJuegos(), espera]);
		return juegos.map((j) => ({ ...j, id: 'admin-' + j.id }));
	} catch (error) {
		console.warn('No se pudieron leer los juegos del admin:', error);
		return [];
	}
}

/** @returns {Promise<{ juegos: Juego[], origen: Origen }>} */
async function juegosBase() {
	const cache = /** @type {{ timestamp: number, juegos: Juego[] } | null} */ (leer('cacheJuegos', null));
	const cacheValido = cache && Array.isArray(cache.juegos) && cache.juegos.length >= JUEGOS_POR_SESION;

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

		guardar('cacheJuegos', { timestamp: Date.now(), juegos });
		return { juegos, origen: 'api' };
	} catch (error) {
		console.warn('No se pudo usar IGDB:', error);
		// si falla uso la cache vieja o los juegos de games.js
		if (cacheValido) return { juegos: cache.juegos, origen: 'cache' };
		return { juegos: JUEGOS_RESPALDO, origen: 'respaldo' };
	}
}
