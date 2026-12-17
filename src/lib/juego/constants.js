export const AÑO_MIN = 2000;
// el modo retro va con los juegos de antes del 2000 (desde este año)
export const AÑO_MIN_RETRO = 1980;
export const AÑO_MAX = 2026;
export const JUEGOS_POR_SESION = 4;
export const AÑOS_EN_LINEA = 5;
export const INTENTOS_NORMAL = 3;
export const INTENTOS_HARDCORE = 1;
export const TIEMPO_HARDCORE_SEGUNDOS = 20;
// puntos segun en que intento acertas (1ro, 2do, 3ro)
export const PUNTOS_POR_INTENTO = [100, 60, 30];
export const MULTIPLICADOR_HARDCORE = 2;
// lo que cuesta cada pista (1ra, 2da, 3ra)
export const COSTOS_PISTA = [5, 10, 20];
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// las 4 plataformas del juego. el id es el que se guarda en firestore y en los rankings
/** @typedef {'playstation' | 'xbox' | 'pc' | 'nintendo'} Plataforma */
/** @type {{ id: Plataforma, nombre: string }[]} */
export const PLATAFORMAS = [
	{ id: 'playstation', nombre: 'PlayStation' },
	{ id: 'xbox', nombre: 'Xbox' },
	{ id: 'pc', nombre: 'PC' },
	{ id: 'nintendo', nombre: 'Nintendo' }
];
/** @type {Plataforma[]} */
export const IDS_PLATAFORMAS = ['playstation', 'xbox', 'pc', 'nintendo'];

// en el modo de un jugador tambien se puede elegir 'azar': juegos de cualquier plataforma (con su propio ranking)
// y 'retro': solo juegos de antes del 2000, de cualquier consola
/** @typedef {Plataforma | 'azar' | 'retro'} Modo */
/** @type {Modo[]} */
export const IDS_MODOS = [...IDS_PLATAFORMAS, 'azar', 'retro'];

/** @param {number} año */
export const esRetro = (año) => año < AÑO_MIN;

// online 1v1: al mejor de 3 rondas, 3 juegos por ronda
export const JUEGOS_POR_RONDA = 3;
export const RONDAS_PARA_GANAR = 2;
export const MAX_RONDAS = 3;
// online: segundos para contestar cada juego
export const TIEMPO_ONLINE_SEGUNDOS = 10;
