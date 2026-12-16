import { obtenerUid, obtenerMiNombre, elegirNombre, nombreGuardado } from '#lib/servicios/identidad.js';
import {
	crearTorneo,
	unirseATorneo,
	escucharTorneo,
	elegirPlataformasTorneo,
	empezarTorneo,
	cerrarTorneo,
	avisarSiguiente,
	guardarFila,
	MIN_JUGADORES
} from '#lib/servicios/torneos.js';
import { obtenerJuegos } from '#lib/servicios/api.js';
import { mezclar, generarLinea } from './juego.svelte.js';
import { INTENTOS_NORMAL, PUNTOS_POR_INTENTO, TIEMPO_ONLINE_SEGUNDOS } from './constants.js';

/** @typedef {import('#lib/servicios/torneos.js').Torneo} Torneo */
/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('./online.js').Resultado} Resultado */
/** @typedef {import('./juego.svelte.js').Ronda} Ronda */
/** @typedef {'cargando' | 'sin-nombre' | 'no-existe' | 'lleno' | 'empezado' | 'error' | 'listo'} EstadoConexion */
/** @typedef {'espera' | 'jugando' | 'esperando' | 'final'} Pantalla */
/** @typedef {{ uid: string, nombre: string, puntos: number, tiempo: number, jugados: number, soyYo: boolean }} Posicion */

// todos juegan los mismos 6 juegos: 2 de cada una de las 3 plataformas que elige el host
export const JUEGOS_TORNEO = 6;
export const PLATAFORMAS_TORNEO = 3;
const SEGUNDOS_PARA_AVANZAR = 5;

export class TorneoOnline {
	codigo = $state('');
	/** @type {Torneo | null} */
	torneo = $state.raw(null);
	/** @type {string | null} */
	uid = $state(null);
	/** @type {string | null} */
	nombre = $state(nombreGuardado());
	/** @type {EstadoConexion} */
	conexion = $state('cargando');
	/** @type {Resultado[]} */
	misResultados = $state([]);
	/** @type {Ronda | null} */
	juegoActual = $state(null);
	/** @type {number | null} */
	tiempoRestante = $state(null);
	/** @type {number | null} */
	avanceEn = $state(null);
	error = $state('');

	soyHost = $derived(!!this.torneo && this.torneo.host === this.uid);
	cantidad = $derived(this.torneo ? Object.keys(this.torneo.jugadores).length : 0);
	elegidas = $derived(this.torneo?.plataformas ?? []);
	puedeEmpezar = $derived(this.soyHost && this.cantidad >= MIN_JUGADORES && this.elegidas.length === PLATAFORMAS_TORNEO);
	indice = $derived(this.misResultados.length);
	// la plataforma del juego que toca ahora (para el cartelito de arriba)
	plataformaActual = $derived(this.torneo?.juegos[this.indice]?.plataforma ?? null);

	// la tabla: mas puntos arriba, si empatan el mas rapido
	/** @type {Posicion[]} */
	posiciones = $derived.by(() => {
		if (!this.torneo) return [];
		return Object.entries(this.torneo.jugadores)
			.map(([uid, f]) => {
				const res = uid === this.uid ? this.misResultados : f.res;
				return {
					uid,
					nombre: f.nombre,
					puntos: res.reduce((t, r) => t + r.puntos, 0),
					tiempo: res.reduce((t, r) => t + r.tiempo, 0),
					jugados: res.length,
					soyYo: uid === this.uid
				};
			})
			.sort((a, b) => b.puntos - a.puntos || a.tiempo - b.tiempo);
	});

	todosTerminaron = $derived(this.posiciones.length > 0 && this.posiciones.every((p) => p.jugados >= JUEGOS_TORNEO));

	/** @type {Pantalla} */
	pantalla = $derived.by(() => {
		if (!this.torneo || this.torneo.estado === 'esperando') return 'espera';
		if (this.juegoActual) return 'jugando';
		if (this.torneo.estado === 'terminado' || this.todosTerminaron) return 'final';
		if (this.indice >= JUEGOS_TORNEO) return 'esperando';
		return 'jugando';
	});

	/** @type {(() => void) | null} */
	#dejarDeEscuchar = null;
	#arrancando = false;
	#creandoOtro = false;
	/** @type {ReturnType<typeof setInterval> | null} */
	#reloj = null;
	/** @type {ReturnType<typeof setInterval> | null} */
	#avance = null;

	/** @param {string} codigo @param {(codigo: string) => void} alCrear */
	async iniciar(codigo, alCrear) {
		try {
			this.uid = await obtenerUid();
			this.nombre = await obtenerMiNombre();
			this.codigo = codigo;
			if (!this.nombre) {
				this.conexion = 'sin-nombre';
				return;
			}
			await this.#entrar(codigo, alCrear);
		} catch (error) {
			console.error('No se pudo entrar al torneo:', error);
			this.conexion = 'error';
		}
	}

	/** @param {string} nombre @param {(codigo: string) => void} alCrear */
	async ponerNombre(nombre, alCrear) {
		this.nombre = await elegirNombre(nombre);
		this.conexion = 'cargando';
		await this.#entrar(this.codigo, alCrear).catch((error) => {
			console.error('No se pudo entrar al torneo:', error);
			this.conexion = 'error';
		});
	}

	/** @param {string} codigo @param {(codigo: string) => void} alCrear */
	async #entrar(codigo, alCrear) {
		const nombre = /** @type {string} */ (this.nombre);
		if (codigo.toLowerCase() === 'nuevo') {
			codigo = await crearTorneo(nombre);
			alCrear(codigo);
		} else {
			const r = await unirseATorneo(codigo, nombre);
			if (r !== 'ok') {
				this.conexion = r;
				return;
			}
		}
		this.codigo = codigo;
		this.#dejarDeEscuchar = escucharTorneo(
			codigo,
			(t) => this.#alCambiar(t),
			(error) => {
				console.error('Se cortó el torneo:', error);
				this.conexion = 'error';
			}
		);
	}

	/** @param {Torneo | null} torneo */
	#alCambiar(torneo) {
		if (!torneo) {
			this.conexion = 'no-existe';
			return;
		}
		this.torneo = torneo;
		this.conexion = 'listo';
		const mios = (this.uid && torneo.jugadores[this.uid]?.res) || [];
		if (mios.length >= this.misResultados.length) this.misResultados = mios;
		if (torneo.estado === 'jugando') this.#prepararJuego();
		// el host armo otro torneo: nos vamos todos para alla
		if (torneo.siguiente) {
			this.cerrar();
			location.assign('/torneo/' + torneo.siguiente);
		}
	}

	// tocar una la suma al final (hasta 3), tocarla de nuevo la saca
	/** @param {Plataforma} plataforma */
	async elegirPlataforma(plataforma) {
		const actuales = this.elegidas;
		let nuevas;
		if (actuales.includes(plataforma)) nuevas = actuales.filter((p) => p !== plataforma);
		else if (actuales.length < PLATAFORMAS_TORNEO) nuevas = [...actuales, plataforma];
		else return;
		await elegirPlataformasTorneo(this.codigo, nuevas);
	}

	// el host arranca a mano cuando ya estan todos
	async empezar() {
		const plataformas = this.elegidas;
		if (!this.puedeEmpezar || this.#arrancando) return;
		this.#arrancando = true;
		this.error = '';
		try {
			const { juegos } = await obtenerJuegos();
			// los del admin tienen la imagen en base64 y harian el doc muy pesado, esos no van
			const sirve = (/** @type {any} */ j) => !j.imagen || j.imagen.startsWith('http');
			const porPlataforma = JUEGOS_TORNEO / plataformas.length;
			/** @type {import('#lib/servicios/salas.js').JuegoSala[]} */
			const elegidos = [];
			const usados = new Set();
			// en orden: primero los de la 1ra elegida, despues la 2da, despues la 3ra
			for (const plataforma of plataformas) {
				const pool = mezclar(juegos.filter((j) => j.plataformas?.includes(plataforma) && sirve(j) && !usados.has(j.id)));
				for (const j of pool.slice(0, porPlataforma)) {
					usados.add(j.id);
					elegidos.push({ id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos ?? [], linea: generarLinea(j.año), plataforma });
				}
			}
			await empezarTorneo(this.codigo, elegidos);
		} catch (error) {
			console.error('No se pudo arrancar el torneo:', error);
			this.error = 'No se pudo arrancar. ¿Están publicadas las reglas nuevas en Firestore?';
			this.#arrancando = false;
		}
	}

	async terminarYa() {
		await cerrarTorneo(this.codigo).catch((e) => console.error('No se pudo cerrar el torneo:', e));
	}

	// el host arma otro torneo con la misma plataforma y avisa a todos
	async otroTorneo() {
		if (this.#creandoOtro || !this.nombre || !this.soyHost) return;
		this.#creandoOtro = true;
		try {
			const nuevo = await crearTorneo(this.nombre, this.elegidas);
			await avisarSiguiente(this.codigo, nuevo);
		} catch (error) {
			console.error('No se pudo armar otro torneo:', error);
			this.error = 'No se pudo armar otro torneo.';
			this.#creandoOtro = false;
		}
	}

	#prepararJuego() {
		if (this.juegoActual || !this.torneo || this.torneo.estado !== 'jugando') return;
		const j = this.torneo.juegos[this.indice];
		if (!j) return;
		this.juegoActual = {
			juego: { id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos, plataformas: [] },
			linea: j.linea,
			intentos: [],
			estado: 'jugando',
			puntos: 0,
			inicio: Date.now()
		};
		this.#arrancarReloj();
	}

	// 10 segundos por juego, igual que el 1v1
	#arrancarReloj() {
		this.#pararReloj();
		const vence = Date.now() + TIEMPO_ONLINE_SEGUNDOS * 1000;
		this.tiempoRestante = TIEMPO_ONLINE_SEGUNDOS;
		this.#reloj = setInterval(() => {
			const quedan = Math.max(0, Math.ceil((vence - Date.now()) / 1000));
			this.tiempoRestante = quedan;
			if (quedan > 0) return;
			this.#pararReloj();
			const r = this.juegoActual;
			if (r && r.estado === 'jugando') {
				r.estado = 'fallado';
				this.#terminarJuego(r);
			}
		}, 200);
	}

	#pararReloj() {
		if (this.#reloj !== null) clearInterval(this.#reloj);
		this.#reloj = null;
	}

	/** @param {number} año */
	elegir(año) {
		const r = this.juegoActual;
		if (!r || r.estado !== 'jugando' || r.intentos.includes(año)) return;
		r.intentos.push(año);
		if (año === r.juego.año) {
			r.puntos = PUNTOS_POR_INTENTO[r.intentos.length - 1];
			r.estado = 'acertado';
		} else if (r.intentos.length >= INTENTOS_NORMAL) {
			r.estado = 'fallado';
		}
		if (r.estado !== 'jugando') this.#terminarJuego(r);
	}

	/** @param {Ronda} r */
	#terminarJuego(r) {
		this.#pararReloj();
		r.tiempo = Math.min(TIEMPO_ONLINE_SEGUNDOS * 1000, Math.max(1, Date.now() - (r.inicio ?? Date.now())));
		this.misResultados = [...this.misResultados, { puntos: r.puntos, tiempo: r.tiempo, intentos: r.intentos.length }];
		this.#avanzarSolo();
		if (this.uid && this.nombre) {
			const fila = { nombre: this.torneo?.jugadores[this.uid]?.nombre ?? this.nombre, res: this.misResultados };
			guardarFila(this.codigo, this.uid, fila).catch((e) => console.error('No se pudo subir el resultado:', e));
		}
	}

	#avanzarSolo() {
		this.#pararAvance();
		this.avanceEn = SEGUNDOS_PARA_AVANZAR;
		this.#avance = setInterval(() => {
			this.avanceEn = (this.avanceEn ?? 1) - 1;
			if (this.avanceEn <= 0) this.siguiente();
		}, 1000);
	}

	#pararAvance() {
		if (this.#avance !== null) clearInterval(this.#avance);
		this.#avance = null;
		this.avanceEn = null;
	}

	siguiente() {
		this.#pararAvance();
		this.juegoActual = null;
		this.#prepararJuego();
	}

	cerrar() {
		this.#pararReloj();
		this.#pararAvance();
		this.#dejarDeEscuchar?.();
		this.#dejarDeEscuchar = null;
	}
}
