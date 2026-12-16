import { obtenerUid, obtenerMiNombre, elegirNombre, nombreGuardado } from '#lib/servicios/identidad.js';
import { crearSala, unirseASala, escucharSala, elegirPlataformaSala, empezarSala, guardarResultados, pedirRevancha as pedirRevanchaSala, avisarNuevaSala } from '#lib/servicios/salas.js';
import { obtenerJuegos } from '#lib/servicios/api.js';
import { resumenPartido, totalRonda } from './online.js';
import { mezclar, generarLinea } from './juego.svelte.js';
import { anotarPartido, historialCon } from '#lib/utilidades/rivales.js';
import { leer, guardar } from '#lib/utilidades/storage.js';
import { IDS_PLATAFORMAS, INTENTOS_NORMAL, PUNTOS_POR_INTENTO, JUEGOS_POR_RONDA, MAX_RONDAS, TIEMPO_ONLINE_SEGUNDOS } from './constants.js';

/** @typedef {import('#lib/servicios/salas.js').Sala} Sala */
/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('./online.js').Resultado} Resultado */
/** @typedef {import('./juego.svelte.js').Ronda} Ronda */
/** @typedef {import('#lib/servicios/api.js').Juego} Juego */
/** @typedef {'cargando' | 'sin-nombre' | 'no-existe' | 'llena' | 'error' | 'listo'} EstadoConexion */
/** @typedef {'espera' | 'jugando' | 'esperando-rival' | 'resultado-ronda' | 'final'} Pantalla */

// lo que dura el cartel de la plataforma al arrancar cada ronda (igual que la animacion de online.css)
const ESPERA_CARTEL_MS = 1800;
const SEGUNDOS_PARA_AVANZAR = 5;

// todo lo de una partida online 1v1: la sala en vivo y el juego que estoy jugando yo
export class SalaOnline {
	codigo = $state('');
	/** @type {Sala | null} */
	sala = $state.raw(null);
	/** @type {string | null} */
	uid = $state(null);
	/** @type {string | null} */
	nombre = $state(nombreGuardado());
	/** @type {EstadoConexion} */
	conexion = $state('cargando');
	// mis resultados: los de firebase o los que acabo de jugar (lo que sea mas nuevo)
	/** @type {Resultado[]} */
	misResultados = $state([]);
	// el juego que estoy jugando ahora, con la misma forma que una ronda del modo solo
	/** @type {Ronda | null} */
	juegoActual = $state(null);
	// cuantos resultados de ronda ya vi (para mostrar el cartel de cada ronda una sola vez)
	rondasVistas = $state(0);
	// segundos que quedan para contestar el juego actual
	/** @type {number | null} */
	tiempoRestante = $state(null);
	// cuando termina un juego pasa solo al siguiente en estos segundos
	/** @type {number | null} */
	avanceEn = $state(null);
	// si fallo algo de la revancha
	errorRevancha = $state('');

	soyHost = $derived(!!this.sala && this.sala.host === this.uid);
	// revancha: quien la pidio
	quieroRevancha = $derived(!!this.sala && !!(this.soyHost ? this.sala.revanchaHost : this.sala.revanchaInvitado));
	quiereRevancha = $derived(!!this.sala && !!(this.soyHost ? this.sala.revanchaInvitado : this.sala.revanchaHost));
	rivalUid = $derived(this.sala ? (this.soyHost ? this.sala.invitado : this.sala.host) : null);
	rivalNombre = $derived(this.sala ? (this.soyHost ? this.sala.invitadoNombre : this.sala.hostNombre) : null);
	/** @type {Resultado[]} */
	susResultados = $derived(this.sala ? (this.soyHost ? this.sala.resInvitado : this.sala.resHost) : []);
	resumen = $derived(
		this.soyHost
			? resumenPartido(this.misResultados, this.susResultados)
			: resumenPartido(this.susResultados, this.misResultados)
	);
	// el lado mio y el del rival en el resumen
	yo = $derived(this.soyHost ? 'host' : 'invitado');
	misGanadas = $derived(this.soyHost ? this.resumen.ganadasHost : this.resumen.ganadasInvitado);
	susGanadas = $derived(this.soyHost ? this.resumen.ganadasInvitado : this.resumen.ganadasHost);

	indice = $derived(this.misResultados.length);
	// la ronda que se esta jugando. si termine la mia y el rival no, sigo mostrando esa
	rondaActual = $derived.by(() => {
		const r = Math.floor(this.indice / JUEGOS_POR_RONDA);
		const esperando = this.indice > 0 && this.indice % JUEGOS_POR_RONDA === 0 && this.resumen.rondas.length < r;
		return Math.min(esperando ? r - 1 : r, MAX_RONDAS - 1);
	});
	// en que juego de la ronda va el rival y cuantos puntos lleva en esa ronda
	progresoRival = $derived.by(() => {
		const t = totalRonda(this.susResultados, this.rondaActual);
		return { jugados: t.jugados, puntos: t.puntos };
	});
	// la plataforma de la ronda que se esta jugando
	/** @type {Plataforma | null} */
	plataformaRonda = $derived(this.sala?.juegos[this.rondaActual * JUEGOS_POR_RONDA]?.plataforma ?? this.sala?.plataforma ?? null);
	misPuntosRonda = $derived(totalRonda(this.misResultados, this.rondaActual).puntos);

	/** @type {Pantalla} */
	pantalla = $derived.by(() => {
		if (!this.sala || this.sala.estado === 'esperando') return 'espera';
		// si estoy viendo como me fue en el juego, lo dejo terminar de ver
		if (this.juegoActual) return 'jugando';
		if (this.resumen.terminado) return 'final';
		const cerradas = this.resumen.rondas.length;
		if (this.rondasVistas < cerradas) return 'resultado-ronda';
		// termine la ronda y el rival todavia no
		if (this.indice > 0 && this.indice % JUEGOS_POR_RONDA === 0 && cerradas < this.indice / JUEGOS_POR_RONDA) {
			return 'esperando-rival';
		}
		return 'jugando';
	});

	historial = $derived(this.rivalUid ? historialCon(this.rivalUid) : null);

	/** @type {(() => void) | null} */
	#dejarDeEscuchar = null;
	#arrancando = false;
	#creandoRevancha = false;
	/** @type {ReturnType<typeof setInterval> | null} */
	#reloj = null;
	/** @type {ReturnType<typeof setInterval> | null} */
	#avance = null;

	/**
	 * entra a la sala del codigo, o crea una nueva si el codigo es 'nueva'
	 * @param {string} codigo
	 * @param {(codigo: string) => void} alCrear para cambiar la url cuando se crea la sala
	 */
	async iniciar(codigo, alCrear) {
		try {
			this.uid = await obtenerUid();
			this.nombre = await obtenerMiNombre();
			if (!this.nombre) {
				this.codigo = codigo;
				this.conexion = 'sin-nombre';
				return;
			}
			await this.#entrar(codigo, alCrear);
		} catch (error) {
			console.error('No se pudo entrar a la sala:', error);
			this.conexion = 'error';
		}
	}

	/** @param {string} nombre @param {(codigo: string) => void} alCrear */
	async ponerNombre(nombre, alCrear) {
		this.nombre = await elegirNombre(nombre);
		this.conexion = 'cargando';
		await this.#entrar(this.codigo, alCrear).catch((error) => {
			console.error('No se pudo entrar a la sala:', error);
			this.conexion = 'error';
		});
	}

	/** @param {string} codigo @param {(codigo: string) => void} alCrear */
	async #entrar(codigo, alCrear) {
		const nombre = /** @type {string} */ (this.nombre);
		if (codigo.toLowerCase() === 'nueva') {
			codigo = await crearSala(nombre);
			alCrear(codigo);
		} else {
			const r = await unirseASala(codigo, nombre);
			if (r !== 'ok') {
				this.conexion = r;
				return;
			}
		}
		this.codigo = codigo;
		this.rondasVistas = leer(`vistas:${codigo}`, 0);
		this.#dejarDeEscuchar = escucharSala(
			codigo,
			(sala) => this.#alCambiar(sala),
			(error) => {
				console.error('Se cortó la sala:', error);
				this.conexion = 'error';
			}
		);
	}

	/** @param {Sala | null} sala */
	#alCambiar(sala) {
		if (!sala) {
			this.conexion = 'no-existe';
			return;
		}
		this.sala = sala;
		this.conexion = 'listo';
		const mios = this.soyHost ? sala.resHost : sala.resInvitado;
		if (mios.length >= this.misResultados.length) this.misResultados = mios;

		// el host arranca solo cuando estan los dos y ya eligio plataforma
		if (this.soyHost && sala.estado === 'esperando' && sala.invitado && sala.plataforma) this.#arrancar(sala.plataforma);
		if (sala.estado === 'jugando') this.#prepararJuego();
		this.#anotarSiTermino();

		// revancha: si los dos quieren, el host crea la sala nueva y los dos se van para alla
		if (sala.nuevaSala) {
			this.cerrar();
			location.assign('/sala/' + sala.nuevaSala);
			return;
		}
		if (this.soyHost && sala.revanchaHost && sala.revanchaInvitado) this.#crearRevancha(sala);
	}

	/** @param {Sala} sala */
	async #crearRevancha(sala) {
		if (this.#creandoRevancha || !this.nombre) return;
		this.#creandoRevancha = true;
		try {
			const nueva = await crearSala(this.nombre, sala.plataforma);
			await avisarNuevaSala(this.codigo, nueva);
		} catch (error) {
			console.error('No se pudo armar la revancha:', error);
			this.errorRevancha = 'No se pudo armar la sala de la revancha. ¿Están publicadas las reglas nuevas en Firestore?';
			this.#creandoRevancha = false;
		}
	}

	async pedirRevancha() {
		this.errorRevancha = '';
		await pedirRevanchaSala(this.codigo, this.soyHost).catch((e) => {
			console.error('No se pudo pedir la revancha:', e);
			this.errorRevancha = 'No se pudo pedir la revancha. ¿Están publicadas las reglas nuevas en Firestore?';
		});
	}

	/** @param {Plataforma} plataforma */
	async #arrancar(plataforma) {
		if (this.#arrancando) return;
		this.#arrancando = true;
		try {
			const { juegos } = await obtenerJuegos();
			// la ronda 1 es de la plataforma que eligio el host y las otras dos salen al azar (entre las que quedan)
			const orden = [plataforma, ...mezclar(IDS_PLATAFORMAS.filter((p) => p !== plataforma))].slice(0, MAX_RONDAS);
			/** @type {Set<Juego['id']>} */
			const usados = new Set();
			const elegidos = orden.flatMap((p) => {
				// los del admin tienen la imagen en base64 y harian la sala muy pesada, esos no van
				const pool = juegos.filter(
					(j) => j.plataformas?.includes(p) && !usados.has(j.id) && (!j.imagen || j.imagen.startsWith('http'))
				);
				return mezclar(pool)
					.slice(0, JUEGOS_POR_RONDA)
					.map((j) => {
						usados.add(j.id);
						return { id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos ?? [], linea: generarLinea(j.año), plataforma: p };
					});
			});
			await empezarSala(this.codigo, elegidos);
		} catch (error) {
			console.error('No se pudo arrancar la partida:', error);
			this.#arrancando = false;
		}
	}

	/** @param {Plataforma} plataforma */
	async elegirPlataforma(plataforma) {
		guardar('plataforma', plataforma);
		await elegirPlataformaSala(this.codigo, plataforma);
	}

	// arma el proximo juego si toca jugar
	#prepararJuego() {
		if (this.juegoActual || this.pantalla !== 'jugando' || !this.sala) return;
		const j = this.sala.juegos[this.indice];
		if (!j) return;
		this.juegoActual = {
			juego: { id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos, plataformas: [] },
			linea: j.linea,
			intentos: [],
			estado: 'jugando',
			puntos: 0,
			// el primer juego de cada ronda espera a que se vaya el cartel grande de la plataforma
			inicio: Date.now() + (this.indice % JUEGOS_POR_RONDA === 0 ? ESPERA_CARTEL_MS : 0)
		};
		this.#arrancarReloj(this.indice % JUEGOS_POR_RONDA === 0 ? ESPERA_CARTEL_MS : 0);
	}

	// 10 segundos por juego. si se acaba, cuenta como que no lo saco
	/** @param {number} espera ms antes de que empiece a correr */
	#arrancarReloj(espera = 0) {
		this.#pararReloj();
		const vence = Date.now() + espera + TIEMPO_ONLINE_SEGUNDOS * 1000;
		this.tiempoRestante = TIEMPO_ONLINE_SEGUNDOS;
		this.#reloj = setInterval(() => {
			const quedan = Math.min(TIEMPO_ONLINE_SEGUNDOS, Math.max(0, Math.ceil((vence - Date.now()) / 1000)));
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
		if (r.estado === 'jugando') return;
		this.#terminarJuego(r);
	}

	/** @param {Ronda} r */
	#terminarJuego(r) {
		this.#pararReloj();
		r.tiempo = Math.min(TIEMPO_ONLINE_SEGUNDOS * 1000, Math.max(1, Date.now() - (r.inicio ?? Date.now())));
		// lo subo al toque asi el rival ve como voy. intentos = cuantos años probo
		this.misResultados = [...this.misResultados, { puntos: r.puntos, tiempo: r.tiempo, intentos: r.intentos.length }];
		this.#avanzarSolo();
		guardarResultados(this.codigo, this.soyHost, this.misResultados).catch((e) => console.error('No se pudo subir el resultado:', e));
	}

	// 5 segundos para ver como le fue y pasa solo, asi nadie se queda trabado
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
		this.#anotarSiTermino();
	}

	verSiguienteRonda() {
		this.rondasVistas++;
		guardar(`vistas:${this.codigo}`, this.rondasVistas);
		this.#prepararJuego();
	}

	#anotarSiTermino() {
		const r = this.resumen;
		if (!r.terminado || !this.rivalUid || !this.rivalNombre) return;
		const resultado = r.ganador === 'empate' ? 'empate' : r.ganador === this.yo ? 'gane' : 'perdi';
		anotarPartido(this.codigo, this.rivalUid, this.rivalNombre, resultado);
	}

	cerrar() {
		this.#pararReloj();
		this.#pararAvance();
		this.#dejarDeEscuchar?.();
		this.#dejarDeEscuchar = null;
	}
}
