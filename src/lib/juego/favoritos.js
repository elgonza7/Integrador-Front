/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

export const POR_AÑO = 8;
// de cuantos juegos (los mas populares del año) se sortean los 8 del dia
const SORTEO_ENTRE = 24;
// con menos votos que esto, el top del año lo decide igdb
export const VOTOS_MINIMOS = 5;

// numeros "al azar" pero siempre iguales para la misma semilla (mulberry32)
/** @param {number} semilla */
function generador(semilla) {
	let a = semilla >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * agrupa los juegos por año, ordenados del mas popular al menos
 * @param {Juego[]} juegos @returns {Map<number, Juego[]>}
 */
export function agruparPorAño(juegos) {
	/** @type {Map<number, Juego[]>} */
	const porAño = new Map();
	for (const j of juegos) {
		if (!porAño.has(j.año)) porAño.set(j.año, []);
		porAño.get(j.año)?.push(j);
	}
	for (const lista of porAño.values()) lista.sort((x, y) => (y.popularidad ?? 0) - (x.popularidad ?? 0));
	return porAño;
}

// un numero "al azar" fijo para cada juego en cada dia
/** @param {Juego['id']} id @param {number} dia */
function sorteo(id, dia) {
	let h = dia >>> 0;
	for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
	return generador(h)();
}

/**
 * los 8 de hoy de un año: sorteados entre los 24 mas populares.
 * cada juego tiene su propio numero del dia y salen los 8 mas bajos. asi, si igdb cambia
 * un poco la popularidad o aparece un juego nuevo, los demas no se mueven (antes con
 * mezclar toda la lista cambiaba todo con cualquier cosita)
 * @param {Juego[]} delAño ya ordenados por popularidad @param {number} año @param {number} dia
 */
export function candidatosDelDia(delAño, año, dia) {
	return delAño
		.slice(0, SORTEO_ENTRE)
		.map((j) => ({ j, n: sorteo(j.id, dia * 10000 + año) }))
		.sort((x, y) => x.n - y.n)
		.slice(0, POR_AÑO)
		.map((x) => x.j);
}

/** @typedef {{ año: number, juego: Juego, votos: number, total: number, porIgdb: boolean }} Top */

/**
 * el ganador de cada año. si hay pocos votos (o nadie voto) decide igdb.
 * si empatan en votos, desempata igdb (el mas popular)
 * @param {Map<number, Juego[]>} porAño @param {Map<number, Record<string, number>>} historicos
 * @returns {Top[]}
 */
export function calcularTops(porAño, historicos) {
	/** @type {Top[]} */
	const tops = [];
	for (const [año, juegos] of [...porAño].sort((a, b) => a[0] - b[0])) {
		if (juegos.length === 0) continue;
		const conteo = historicos.get(año) ?? {};
		const votosDe = (/** @type {Juego} */ j) => conteo[String(j.id)] ?? 0;
		const total = juegos.reduce((s, j) => s + votosDe(j), 0);
		if (total < VOTOS_MINIMOS) {
			tops.push({ año, juego: juegos[0], votos: votosDe(juegos[0]), total, porIgdb: true });
			continue;
		}
		// juegos ya viene por popularidad, asi que en un empate gana el primero (el de igdb)
		const ganador = juegos.reduce((a, b) => (votosDe(b) > votosDe(a) ? b : a));
		tops.push({ año, juego: ganador, votos: votosDe(ganador), total, porIgdb: false });
	}
	return tops;
}
