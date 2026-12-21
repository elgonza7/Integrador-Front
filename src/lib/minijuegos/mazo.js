import { obtenerJuegos } from '#lib/servicios/api.js';
import { precargarImagenes } from '#lib/utilidades/precarga.js';

/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

// los juegos para los minijuegos: solo los que tienen portada de verdad
/** @returns {Promise<Juego[]>} */
export async function cargarMazo() {
	const { juegos } = await obtenerJuegos();
	return juegos.filter((j) => j.imagen && !j.imagen.startsWith('data:'));
}

/** @template T @param {T[]} lista @returns {T} */
export const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

/**
 * n juegos de años todos distintos (para que no haya empates)
 * @param {Juego[]} mazo @param {number} n @param {Set<number | string>} [evitar]
 * @returns {Juego[]}
 */
export function juegosDeAñosDistintos(mazo, n, evitar = new Set()) {
	const elegidos = /** @type {Juego[]} */ ([]);
	const años = new Set();
	for (let vuelta = 0; elegidos.length < n && vuelta < 500; vuelta++) {
		const j = alAzar(mazo);
		if (años.has(j.año) || evitar.has(j.id)) continue;
		años.add(j.año);
		elegidos.push(j);
	}
	precargarImagenes(elegidos.map((j) => j.imagen));
	return elegidos;
}

/**
 * un rival para j: cuanto mas larga la racha, mas cerca el año (mas dificil)
 * @param {Juego[]} mazo @param {Juego} j @param {number} racha
 * @returns {Juego}
 */
export function rivalPara(mazo, j, racha) {
	const maxDistancia = racha < 3 ? 99 : racha < 8 ? 6 : racha < 15 ? 3 : 2;
	const candidatos = mazo.filter((o) => o.id !== j.id && o.año !== j.año && Math.abs(o.año - j.año) <= maxDistancia);
	const rival = candidatos.length ? alAzar(candidatos) : alAzar(mazo.filter((o) => o.año !== j.año));
	precargarImagenes([rival.imagen]);
	return rival;
}
