import { leer, guardar, borrarTodo } from '#lib/utilidades/storage.js';
import { precargarImagenes } from '#lib/utilidades/precarga.js';
import { obtenerJuegos, obtenerPistas } from '#lib/servicios/api.js';
import { pistasExtra } from '#lib/datos/ayudas.js';
import { guardarPuntaje, renombrarEnRankings, TIEMPO_MINIMO } from '#lib/servicios/ranking.js';
import { obtenerMiNombre, elegirNombre, nombreGuardado } from '#lib/servicios/identidad.js';
import {
	AÑO_MIN,
	AÑO_MIN_RETRO,
	esRetro,
	AÑO_MAX,
	AÑOS_EN_LINEA,
	JUEGOS_POR_SESION,
	INTENTOS_NORMAL,
	INTENTOS_HARDCORE,
	TIEMPO_HARDCORE_SEGUNDOS,
	PUNTOS_POR_INTENTO,
	MULTIPLICADOR_HARDCORE,
	COSTOS_PISTA,
	IDS_MODOS
} from '#lib/juego/constants.js';

/** @typedef {import('#lib/servicios/api.js').Juego} Juego */
/** @typedef {import('#lib/servicios/api.js').Origen} Origen */
/** @typedef {'jugando' | 'acertado' | 'fallado'} EstadoRonda */
/** @typedef {import('#lib/juego/constants.js').Modo} Plataforma */
// inicio = cuando aparecio la tapa, tiempo = cuanto tardo en resolverla (ms)
/** @typedef {{ juego: Juego, linea: number[], intentos: number[], estado: EstadoRonda, puntos: number, pistasCompradas?: number[], textosPistas?: Record<number, string>, inicio?: number | null, tiempo?: number }} Ronda */
/** @typedef {{ hardcore: boolean, plataforma: Plataforma, rondas: Ronda[], actual: number, guardada: boolean }} Sesion */
/** @typedef {'nada' | 'guardando' | 'error'} EstadoGuardado */

// mezcla la lista (fisher-yates)
/**
 * @template T
 * @param {T[]} lista
 */
export function mezclar(lista) {
	const copia = [...lista];
	for (let i = copia.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copia[i], copia[j]] = [copia[j], copia[i]];
	}
	return copia;
}

// arma los 5 años de la linea, el real queda en cualquier posicion
/**
 * @param {number} año
 */
export function generarLinea(año) {
	// los retro se quedan entre 1980 y 1999, los otros entre 2000 y hoy
	const min = esRetro(año) ? AÑO_MIN_RETRO : AÑO_MIN;
	const max = esRetro(año) ? AÑO_MIN - 1 : AÑO_MAX;
	const desde = Math.max(min, año - AÑOS_EN_LINEA + 1);
	const hasta = Math.min(año, max - AÑOS_EN_LINEA + 1);
	const inicio = desde + Math.floor(Math.random() * (hasta - desde + 1));
	return Array.from({ length: AÑOS_EN_LINEA }, (_, i) => inicio + i);
}

/** @param {unknown} valor @returns {valor is Sesion} */
function esSesionValida(valor) {
	const s = /** @type {Sesion} */ (valor);
	return (
		!!s && Array.isArray(s.rondas) && s.rondas.length > 0 && typeof s.actual === 'number' && IDS_MODOS.includes(s.plataforma)
	);
}

// las pistas salen en este orden, cada vez mas faciles
/** @type {{ clave: 'capciosa' | 'medio' | 'regalada', titulo: string }[]} */
const NIVELES_PISTA = [
	{ clave: 'capciosa', titulo: 'Pista' },
	{ clave: 'medio', titulo: 'Pista' },
	{ clave: 'regalada', titulo: 'Última esperanza' }
];

// numerito corto para acordarme que pistas ya vio, sin guardar el texto entero
/** @param {string} texto */
function huella(texto) {
	let h = 5381;
	for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
	return h.toString(36);
}

/** @param {Sesion} sesion */
function usaRespaldo(sesion) {
	return sesion.rondas.some((r) => String(r.juego.id).startsWith('local-'));
}

class EstadoJuego {
	/** @type {Sesion | null} */
	sesion = $state(null);
	hardcore = $state(false);
	/** @type {EstadoGuardado} */
	estadoGuardado = $state('nada');
	// la mejor partida guardada en el ranking (puede ser una anterior)
	/** @type {{ puntos: number, tiempo: number } | null} */
	mejorPuntaje = $state(null);
	// el nombre unico del jugador, null si todavia no eligio
	/** @type {string | null} */
	nombre = $state(nombreGuardado());
	cargando = $state(true);
	// aciertos seguidos, sigue de una partida a otra hasta que falla
	racha = $state(leer('racha', 0));
	tiempoRestante = $state(/** @type {number | null} */ (null));
	/** @type {Origen | null} */
	origen = $state(null);
	// las pistas por año, vienen de firestore (o de ayudas.js si falla)
	/** @type {import('#lib/servicios/api.js').PistasPorAño} */
	pistas = $state.raw({});

	/** @type {Juego[]} */
	#pool = [];
	/** @type {ReturnType<typeof setInterval> | null} */
	#temporizador = null;
	/** @type {ReturnType<typeof setTimeout> | null} */
	#avanceProgramado = null;

	ronda = $derived(this.sesion?.rondas[this.sesion.actual] ?? null);
	terminada = $derived(!!this.sesion && this.sesion.actual >= this.sesion.rondas.length);
	intentosMax = $derived(this.sesion?.hardcore ? INTENTOS_HARDCORE : INTENTOS_NORMAL);
	puntosTotales = $derived(this.sesion?.rondas.reduce((total, r) => total + r.puntos, 0) ?? 0);
	// lo que tardo en total, sirve para desempatar en el ranking
	tiempoTotal = $derived(this.sesion?.rondas.reduce((total, r) => total + (r.tiempo ?? 0), 0) ?? 0);
	// sin partida (o despues de "nueva partida") se muestra la pantalla para elegir plataforma
	eligiendoPlataforma = $derived(!this.cargando && !this.sesion);

	// la primera partida de su vida arranca con la animacion del titulo
	introPendiente = $state(false);

	// en hardcore no hay pistas
	hayPistas = $derived(
		!!this.sesion && !this.sesion.hardcore && this.ronda?.estado === 'jugando' && this.#opcionesPista(this.ronda.juego.año, 0).length > 0
	);

	// todas las pistas posibles de ese año y nivel: la de firestore y las extra del archivo, sin repetir
	/** @param {number} año @param {number} nivel */
	#opcionesPista(año, nivel) {
		const clave = NIVELES_PISTA[nivel]?.clave;
		if (!clave) return [];
		const todas = [this.pistas[año]?.[clave], ...(pistasExtra[año]?.[clave] ?? [])];
		return [...new Set(todas.filter((t) => typeof t === 'string' && t.trim() !== ''))];
	}

	// elige una al azar, primero entre las que nunca vio. si ya vio todas, vuelve a empezar
	/** @param {number} año @param {number} nivel */
	#sortearPista(año, nivel) {
		const opciones = this.#opcionesPista(año, nivel);
		if (opciones.length === 0) return null;
		/** @type {string[]} */
		let vistas = leer('pistasVistas', []);
		let nuevas = opciones.filter((t) => !vistas.includes(huella(t)));
		if (nuevas.length === 0) {
			const deEsteNivel = new Set(opciones.map(huella));
			vistas = vistas.filter((h) => !deEsteNivel.has(h));
			nuevas = opciones;
		}
		const texto = nuevas[Math.floor(Math.random() * nuevas.length)];
		// con 300 alcanza y sobra, asi no crece para siempre
		guardar('pistasVistas', [...vistas, huella(texto)].slice(-300));
		return texto;
	}

	// cada intento tiene su pista: intento 1 la capciosa, intento 2 la media, intento 3 la regalada
	nivelPista = $derived(this.ronda?.intentos.length ?? 0);

	// se muestra la ultima que compro, que es la mas facil
	pistaActual = $derived.by(() => {
		const ronda = this.ronda;
		const compradas = ronda?.pistasCompradas ?? [];
		if (!this.hayPistas || !ronda || compradas.length === 0) return null;
		const n = Math.max(...compradas);
		const nivel = NIVELES_PISTA[n];
		const texto = ronda.textosPistas?.[n] ?? this.pistas[ronda.juego.año]?.[nivel.clave] ?? this.#opcionesPista(ronda.juego.año, n)[0];
		return texto ? { titulo: nivel.titulo, texto } : null;
	});

	// lo que cuesta la pista de este intento, o null si ya la compro
	costoProximaPista = $derived.by(() => {
		if (!this.hayPistas || !this.ronda) return null;
		if ((this.ronda.pistasCompradas ?? []).includes(this.nivelPista)) return null;
		return COSTOS_PISTA[this.nivelPista] ?? null;
	});

	ultimoError = $derived.by(() => {
		const ronda = this.ronda;
		if (!ronda || ronda.estado !== 'jugando' || ronda.intentos.length === 0) return null;
		return ronda.intentos[ronda.intentos.length - 1];
	});

	async iniciar() {
		this.hardcore = leer('hardcore', false);

		// juegos y pistas se piden al mismo tiempo
		const [{ juegos, origen }, pistas] = await Promise.all([obtenerJuegos(), obtenerPistas()]);
		this.#pool = juegos;
		this.origen = origen;
		this.pistas = pistas;

		const guardada = /** @type {unknown} */ (leer('sesion', null));
		const enCurso = esSesionValida(guardada) && guardada.actual < guardada.rondas.length;
		// si la partida guardada se armo con los juegos de respaldo y ahora igdb anda, arranco una nueva con portadas
		const descartar = enCurso && origen !== 'respaldo' && usaRespaldo(guardada);
		// solo retomo una partida a medio jugar. si ya habia terminado, arranca en el inicio
		this.sesion = enCurso && !descartar ? guardada : null;
		precargarImagenes(this.sesion?.rondas.map((r) => r.juego.imagen) ?? []);
		this.cargando = false;
		this.#persistir();
		this.#marcarInicio();
		this.#iniciarTemporizador();
		// el nombre se busca aparte, no hace falta esperarlo para jugar
		obtenerMiNombre().then((n) => (this.nombre = n));
	}

	nuevaPartida() {
		this.#detenerTemporizador();
		this.sesion = null;
		this.estadoGuardado = 'nada';
		this.mejorPuntaje = null;
		this.#persistir();
	}

	/** @param {Plataforma} plataforma */
	empezar(plataforma) {
		this.#detenerTemporizador();
		this.sesion = this.#crearSesion(plataforma);
		precargarImagenes(this.sesion.rondas.map((r) => r.juego.imagen));
		this.estadoGuardado = 'nada';
		this.mejorPuntaje = null;
		guardar('plataforma', plataforma);
		this.#persistir();
		this.#marcarInicio();
		this.#iniciarTemporizador();
	}

	/** @param {number} año */
	elegir(año) {
		const sesion = this.sesion;
		const ronda = this.ronda;
		if (!sesion || !ronda || ronda.estado !== 'jugando' || ronda.intentos.includes(año)) return;

		// si acierta suma segun el intento, si se queda sin intentos pierde la ronda
		ronda.intentos.push(año);
		if (año === ronda.juego.año) {
			const base = PUNTOS_POR_INTENTO[ronda.intentos.length - 1];
			// += porque ya pueden estar restadas las pistas que pidio
			ronda.puntos += base * (sesion.hardcore ? MULTIPLICADOR_HARDCORE : 1);
			ronda.estado = 'acertado';
		} else if (ronda.intentos.length >= this.intentosMax) {
			ronda.estado = 'fallado';
		}
		if (ronda.estado !== 'jugando') {
			this.#detenerTemporizador();
			this.#marcarFin(ronda);
			this.#contarRacha(ronda);
		}
		this.#persistir();
	}

	pedirPista() {
		const ronda = this.ronda;
		const costo = this.costoProximaPista;
		if (!ronda || costo === null) return;
		const texto = this.#sortearPista(ronda.juego.año, this.nivelPista);
		if (texto) ronda.textosPistas = { ...(ronda.textosPistas ?? {}), [this.nivelPista]: texto };
		ronda.pistasCompradas = [...(ronda.pistasCompradas ?? []), this.nivelPista];
		ronda.puntos -= costo;
		this.#persistir();
	}

	siguiente() {
		if (!this.sesion || !this.ronda || this.ronda.estado === 'jugando') return;
		this.#detenerTemporizador();
		this.sesion.actual += 1;
		this.#marcarInicio();
		this.#persistir();
		this.#iniciarTemporizador();
	}

	async guardarEnRanking() {
		const sesion = this.sesion;
		const nombre = this.nombre;
		if (!sesion || sesion.guardada || !this.terminada || !nombre || this.estadoGuardado === 'guardando') return;

		this.estadoGuardado = 'guardando';
		try {
			// si gasto mas en pistas de lo que gano queda negativo, al ranking va 0
			this.mejorPuntaje = await guardarPuntaje({
				nombre,
				puntos: Math.max(0, this.puntosTotales),
				// redondeo a ms enteros y como minimo 1 segundo
				tiempo: Math.max(TIEMPO_MINIMO, Math.round(this.tiempoTotal)),
				plataforma: sesion.plataforma,
				hardcore: sesion.hardcore
			});
			sesion.guardada = true;
			this.estadoGuardado = 'nada';
			this.#persistir();
		} catch (error) {
			console.error('No se pudo guardar en Firebase:', error);
			this.estadoGuardado = 'error';
		}
	}

	/** @param {string} nombre */
	async ponerNombre(nombre) {
		const anterior = this.nombre;
		this.nombre = await elegirNombre(nombre);
		if (anterior && anterior !== this.nombre) renombrarEnRankings(this.nombre).catch((e) => console.warn('No se pudo renombrar en los rankings:', e));
	}

	/** @param {boolean} valor */
	setHardcore(valor) {
		this.hardcore = valor;
		guardar('hardcore', valor);
	}

	borrarDatos() {
		borrarTodo();
		this.hardcore = false;
		this.racha = 0;
		this.nuevaPartida();
	}

	// primera partida: los 2 primeros juegos salen de los 30 mas famosos de la plataforma.
	// el 1ro de los 15 mas conocidos y el 2do de los otros 15 (un poco mas raros).
	// como son pocos, dos amigos que entran a la vez casi seguro les tocan los mismos
	/** @param {Juego[]} pool @param {Juego[]} elegidos @returns {Juego[]} */
	#paraNovato(pool, elegidos) {
		const famosos = [...pool].sort((a, b) => (b.popularidad ?? 0) - (a.popularidad ?? 0)).slice(0, 30);
		if (famosos.length < 30) return elegidos;
		const primero = mezclar(famosos.slice(0, 15))[0];
		const segundo = mezclar(famosos.slice(15))[0];
		// los otros 2 quedan como siempre, sin repetir los de arriba
		const resto = elegidos.filter((j) => j.id !== primero.id && j.id !== segundo.id);
		return [primero, segundo, ...resto].slice(0, JUEGOS_POR_SESION);
	}

	/** @param {Plataforma} plataforma @returns {Sesion} */
	#crearSesion(plataforma) {
		// al azar: juegos de cualquier plataforma
		// retro: solo los de antes del 2000. al azar: cualquiera del 2000 en adelante
		const pool =
			plataforma === 'retro'
				? this.#pool.filter((j) => esRetro(j.año))
				: plataforma === 'azar'
					? this.#pool.filter((j) => !esRetro(j.año))
					: this.#pool.filter((j) => j.plataformas?.includes(plataforma) && !esRetro(j.año));
		// trato de no repetir juegos que salieron en las ultimas partidas
		// si nunca jugo no hay 'recientes' guardados: es su primera partida
		const primeraVez = leer('recientes', null) === null;
		/** @type {Set<Juego['id']>} */
		const recientes = new Set(leer('recientes', []));
		let candidatos = pool.filter((j) => !recientes.has(j.id));
		if (candidatos.length < JUEGOS_POR_SESION) {
			candidatos = pool;
			recientes.clear();
		}

		let elegidos = mezclar(candidatos).slice(0, JUEGOS_POR_SESION);
		if (primeraVez && !this.hardcore) elegidos = this.#paraNovato(pool, elegidos);
		// la primera vez que juega le muestro la animacion de bienvenida
		if (primeraVez) this.introPendiente = true;
		guardar('recientes', [...recientes, ...elegidos.map((j) => j.id)].slice(-60));

		return {
			hardcore: this.hardcore,
			plataforma,
			actual: 0,
			guardada: false,
			rondas: elegidos.map((juego) => ({
				juego,
				linea: generarLinea(juego.año),
				intentos: [],
				estado: /** @type {EstadoRonda} */ ('jugando'),
				puntos: 0,
				pistasCompradas: [],
				inicio: null
			}))
		};
	}

	// arranca el reloj de la ronda actual (si se recarga la pagina sigue contando desde antes)
	#marcarInicio() {
		const ronda = this.ronda;
		if (ronda && ronda.estado === 'jugando' && !ronda.inicio) ronda.inicio = Date.now();
	}

	/** @param {Ronda} ronda */
	#marcarFin(ronda) {
		if (ronda.tiempo === undefined) ronda.tiempo = ronda.inicio ? Date.now() - ronda.inicio : 0;
	}

	/** @param {Ronda} ronda */
	#contarRacha(ronda) {
		this.racha = ronda.estado === 'acertado' ? this.racha + 1 : 0;
		guardar('racha', this.racha);
	}

	#persistir() {
		guardar('sesion', $state.snapshot(this.sesion));
	}

	#iniciarTemporizador() {
		this.#detenerTemporizador();
		if (!this.sesion?.hardcore || !this.ronda || this.ronda.estado !== 'jugando') return;

		const vence = Date.now() + TIEMPO_HARDCORE_SEGUNDOS * 1000;
		this.tiempoRestante = TIEMPO_HARDCORE_SEGUNDOS;
		this.#temporizador = setInterval(() => {
			const restante = Math.max(0, Math.ceil((vence - Date.now()) / 1000));
			this.tiempoRestante = restante;
			if (restante > 0) return;

			this.#detenerTemporizador();
			const ronda = this.ronda;
			if (!ronda || ronda.estado !== 'jugando') return;
			ronda.estado = 'fallado';
			this.#marcarFin(ronda);
			this.#contarRacha(ronda);
			this.#persistir();
			this.#avanceProgramado = setTimeout(() => {
				this.#avanceProgramado = null;
				this.siguiente();
			}, 700);
		}, 250);
	}

	#detenerTemporizador() {
		if (this.#temporizador !== null) {
			clearInterval(this.#temporizador);
			this.#temporizador = null;
		}
		if (this.#avanceProgramado !== null) {
			clearTimeout(this.#avanceProgramado);
			this.#avanceProgramado = null;
		}
		this.tiempoRestante = null;
	}
}

export const juego = new EstadoJuego();
