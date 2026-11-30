import { leer, guardar } from './storage.js';

// cuantas veces le gane y perdi a cada rival, por su uid. queda en este navegador
/** @typedef {{ nombre: string, ganadas: number, perdidas: number }} Historial */

/** @returns {Record<string, Historial>} */
const todos = () => leer('rivales', {});

/** @param {string} uid @returns {Historial | null} */
export const historialCon = (uid) => todos()[uid] ?? null;

/**
 * anota el resultado una sola vez por sala (asi recargar no lo cuenta dos veces)
 * @param {string} codigo @param {string} uid @param {string} nombre @param {'gane' | 'perdi' | 'empate'} resultado
 */
export function anotarPartido(codigo, uid, nombre, resultado) {
	/** @type {string[]} */
	const contadas = leer('salasContadas', []);
	if (contadas.includes(codigo)) return;
	const rivales = todos();
	const h = rivales[uid] ?? { nombre, ganadas: 0, perdidas: 0 };
	h.nombre = nombre;
	if (resultado === 'gane') h.ganadas++;
	if (resultado === 'perdi') h.perdidas++;
	rivales[uid] = h;
	guardar('rivales', rivales);
	guardar('salasContadas', [...contadas, codigo].slice(-50));
}
