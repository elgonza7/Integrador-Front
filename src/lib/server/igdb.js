import { IGDB_CLIENT_ID, IGDB_CLIENT_SECRET } from '$app/env/private';
import { AÑO_MIN, AÑO_MAX, AÑO_MIN_RETRO, IDS_PLATAFORMAS } from '#lib/juego/constants.js';

/** @typedef {import('#lib/servicios/api.js').Juego} Juego */
/** @typedef {{ id: number, name?: string, first_release_date?: number, cover?: { image_id?: string }, platforms?: number[], total_rating_count?: number, genres?: { name?: string }[], themes?: { name?: string }[] }} JuegoIgdb */
/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */

const URL_TOKEN = 'https://id.twitch.tv/oauth2/token';
const URL_JUEGOS = 'https://api.igdb.com/v4/games';
const URL_IMAGEN = 'https://images.igdb.com/igdb/image/upload/t_cover_big';
const CACHE_JUEGOS_MS = 6 * 60 * 60 * 1000;
const MAX_GENEROS = 5;

// igdb los manda en ingles, los paso a castellano. los que no estan aca salen como vienen
/** @type {Record<string, string>} */
const GENEROS = {
	Action: 'Acción',
	Adventure: 'Aventura',
	'Role-playing (RPG)': 'RPG',
	Shooter: 'Shooter',
	Platform: 'Plataformas',
	Puzzle: 'Puzzle',
	Racing: 'Carreras',
	Sport: 'Deportes',
	Fighting: 'Pelea',
	Strategy: 'Estrategia',
	'Real Time Strategy (RTS)': 'Estrategia en tiempo real',
	'Turn-based strategy (TBS)': 'Estrategia por turnos',
	Tactical: 'Táctico',
	Simulator: 'Simulación',
	"Hack and slash/Beat 'em up": 'Hack and slash',
	'Point-and-click': 'Point and click',
	Music: 'Música',
	Indie: 'Indie',
	Arcade: 'Arcade',
	'Visual Novel': 'Novela visual',
	'Card & Board Game': 'Cartas y tablero',
	'Quiz/Trivia': 'Trivia',
	Pinball: 'Pinball',
	MOBA: 'MOBA',
	Fantasy: 'Fantasía',
	'Science fiction': 'Ciencia ficción',
	Horror: 'Terror',
	Thriller: 'Suspenso',
	Survival: 'Supervivencia',
	Historical: 'Histórico',
	Stealth: 'Sigilo',
	Comedy: 'Comedia',
	Business: 'Negocios',
	Drama: 'Drama',
	'Non-fiction': 'No ficción',
	Sandbox: 'Sandbox',
	Educational: 'Educativo',
	Kids: 'Infantil',
	'Open world': 'Mundo abierto',
	Warfare: 'Bélico',
	Party: 'Party',
	'4X (explore, expand, exploit, and exterminate)': '4X',
	Mystery: 'Misterio',
	Romance: 'Romance'
};
// estos no los muestro
const GENEROS_OCULTOS = new Set(['Erotic']);

// igdb a veces tiene mal el año (toma una version nueva), aca lo corrijo a mano por nombre
/** @type {Record<string, number>} */
const AÑOS_CORREGIDOS = { fortnite: 2018, rust: 2013 };
// juegos que no quiero (repetidos con otro nombre)
const SACADOS = new Set(['overwatch 2']);

// los ids de igdb de cada consola, agrupados por familia (todas las generaciones)
/** @type {Record<Plataforma, number[]>} */
const IDS_IGDB = {
	playstation: [7, 8, 9, 48, 167, 38, 46], // ps1, ps2, ps3, ps4, ps5, psp, vita
	xbox: [11, 12, 49, 169], // xbox, 360, one, series x|s
	pc: [6], // windows
	nintendo: [21, 5, 41, 130, 24, 20, 37] // gamecube, wii, wii u, switch, game boy advance, ds, 3ds
};

// las consolas viejas para el modo retro (juegos de 1980 a 1999)
// nes, snes, n64, game boy, gbc, ps1, mega drive, master system, saturn, dreamcast, arcade, dos, pc, atari 2600
const IDS_RETRO = [18, 19, 4, 33, 22, 7, 29, 64, 32, 23, 52, 13, 6, 59];

export const configurado = Boolean(IGDB_CLIENT_ID && IGDB_CLIENT_SECRET);

/** @type {{ valor: string, vence: number } | null} */
let token = null;

/** @type {{ juegos: Juego[], vence: number } | null} */
let cacheJuegos = null;

async function obtenerToken() {
	if (token && Date.now() < token.vence) return token.valor;

	const params = new URLSearchParams({
		client_id: String(IGDB_CLIENT_ID),
		client_secret: String(IGDB_CLIENT_SECRET),
		grant_type: 'client_credentials'
	});
	const respuesta = await fetch(`${URL_TOKEN}?${params}`, { method: 'POST' });
	if (!respuesta.ok) throw new Error(`Twitch respondió ${respuesta.status} al pedir el token`);

	/** @type {{ access_token: string, expires_in: number }} */
	const datos = await respuesta.json();
	// el token dura unos dias, lo guardo y lo renuevo 1 minuto antes de que venza
	token = { valor: datos.access_token, vence: Date.now() + (datos.expires_in - 60) * 1000 };
	return token.valor;
}

/** @param {Plataforma | 'retro'} plataforma */
function consulta(plataforma) {
	const retro = plataforma === 'retro';
	const desde = Date.UTC(retro ? AÑO_MIN_RETRO : AÑO_MIN, 0, 1) / 1000;
	const hasta = retro ? Date.UTC(AÑO_MIN, 0, 1) / 1000 : Math.min(Date.now(), Date.UTC(AÑO_MAX + 1, 0, 1)) / 1000;
	const ids = retro ? IDS_RETRO : IDS_IGDB[plataforma];
	// los 500 juegos mas votados de esa plataforma desde el 2000 hasta hoy, sin remasters ni dlcs
	return `
		fields name, first_release_date, cover.image_id, platforms, genres.name, themes.name, total_rating_count;
		where first_release_date >= ${desde} & first_release_date < ${Math.floor(hasta)}
			& cover != null & version_parent = null & parent_game = null
			& total_rating_count >= 50 & platforms = (${ids.join(',')});
		sort total_rating_count desc;
		limit 500;
	`;
}

/** @param {Plataforma | 'retro'} plataforma @param {boolean} reintentar @returns {Promise<Juego[]>} */
async function pedirJuegos(plataforma, reintentar = true) {
	const respuesta = await fetch(URL_JUEGOS, {
		method: 'POST',
		headers: {
			'Client-ID': String(IGDB_CLIENT_ID),
			Authorization: `Bearer ${await obtenerToken()}`,
			Accept: 'application/json'
		},
		body: consulta(plataforma)
	});
	if (respuesta.status === 401 && reintentar) {
		token = null;
		return pedirJuegos(plataforma, false);
	}
	if (!respuesta.ok) throw new Error(`IGDB respondió ${respuesta.status}: ${await respuesta.text()}`);

	/** @type {JuegoIgdb[]} */
	const datos = await respuesta.json();
	return datos.map(normalizar).filter((j) => j !== null);
}

/**
 * @param {JuegoIgdb} juego
 * @returns {Juego | null}
 */
function normalizar(juego) {
	const imageId = juego.cover?.image_id;
	if (!juego.name || !juego.first_release_date || !imageId) return null;
	// la fecha viene en segundos y en UTC, con la hora de aca el 1 de enero quedaria en el año anterior
	if (SACADOS.has(juego.name.toLowerCase())) return null;
	const año = AÑOS_CORREGIDOS[juego.name.toLowerCase()] ?? new Date(juego.first_release_date * 1000).getUTCFullYear();
	if (año < AÑO_MIN_RETRO || año > AÑO_MAX) return null;
	// los retro no van a ninguna plataforma (solo salen en el modo retro)
	const retro = año < AÑO_MIN;
	// en que plataformas salio, de las 4 que usa el juego
	const plataformas = retro ? [] : IDS_PLATAFORMAS.filter((p) => juego.platforms?.some((id) => IDS_IGDB[p].includes(id)));
	if (!retro && plataformas.length === 0) return null;
	return { id: juego.id, nombre: juego.name, imagen: `${URL_IMAGEN}/${imageId}.jpg`, año, plataformas, generos: generos(juego), popularidad: juego.total_rating_count ?? 0 };
}

/**
 * los generos y temas del juego en castellano, sin repetir y como mucho 5 (si no hay juegos con 10 y no entran)
 * @param {JuegoIgdb} juego
 */
function generos(juego) {
	// los temas tienen 'Action', lo pongo primero porque es lo que mas se entiende
	const nombres = [...(juego.themes ?? []).filter((t) => t.name === 'Action'), ...(juego.genres ?? []), ...(juego.themes ?? [])]
		.map((g) => g.name)
		.filter((n) => n && !GENEROS_OCULTOS.has(n))
		.map((n) => GENEROS[/** @type {string} */ (n)] ?? n);
	return [...new Set(nombres)].slice(0, MAX_GENEROS);
}

export async function juegosIgdb() {
	// guardo la lista 6 horas en memoria asi no le pego a igdb todo el tiempo
	if (cacheJuegos && Date.now() < cacheJuegos.vence) return cacheJuegos.juegos;
	// una consulta por plataforma (asi xbox no se queda sin juegos) y junto todo sin repetir
	/** @type {Map<number | string, Juego>} */
	const todos = new Map();
	// y una mas para los retro
	for (const plataforma of [...IDS_PLATAFORMAS, /** @type {const} */ ('retro')]) {
		for (const juego of await pedirJuegos(plataforma)) {
			// si el mismo nombre aparece dos veces me quedo con el mas viejo
			const clave = juego.nombre.toLowerCase();
			const antes = todos.get(clave);
			if (!antes || juego.año < antes.año) todos.set(clave, juego);
		}
	}
	const juegos = [...todos.values()];
	cacheJuegos = { juegos, vence: Date.now() + CACHE_JUEGOS_MS };
	return juegos;
}
