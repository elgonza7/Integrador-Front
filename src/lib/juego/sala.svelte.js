import { obtenerUid, obtenerMiNombre, elegirNombre, nombreGuardado } from '#lib/servicios/identidad.js';
import { crearSala, unirseASala, escucharSala, elegirPlataformaSala, empezarSala, guardarResultados } from '#lib/servicios/salas.js';
import { obtenerJuegos } from '#lib/servicios/api.js';
import { resumenPartido, totalRonda } from './online.js';
import { mezclar, generarLinea } from './juego.svelte.js';
import { anotarPartido, historialCon } from '#lib/utilidades/rivales.js';
import { leer, guardar } from '#lib/utilidades/storage.js';
import { INTENTOS_NORMAL, PUNTOS_POR_INTENTO, JUEGOS_POR_RONDA, MAX_RONDAS } from './constants.js';

/** @typedef {import('#lib/servicios/salas.js').Sala} Sala */
/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('./online.js').Resultado} Resultado */
/** @typedef {import('./juego.svelte.js').Ronda} Ronda */
/** @typedef {'cargando' | 'sin-nombre' | 'no-existe' | 'llena' | 'error' | 'listo'} EstadoConexion */
/** @typedef {'espera' | 'jugando' | 'esperando-rival' | 'resultado-ronda' | 'final'} Pantalla */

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

	soyHost = $derived(!!this.sala && this.sala.host === this.uid);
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
	}

	/** @param {Plataforma} plataforma */
	async #arrancar(plataforma) {
		if (this.#arrancando) return;
		this.#arrancando = true;
		try {
			const { juegos } = await obtenerJuegos();
			// los del admin tienen la imagen en base64 y harian la sala muy pesada, esos no van
			const pool = juegos.filter((j) => j.plataformas?.includes(plataforma) && (!j.imagen || j.imagen.startsWith('http')));
			const elegidos = mezclar(pool)
				.slice(0, JUEGOS_POR_RONDA * MAX_RONDAS)
				.map((j) => ({ id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos ?? [], linea: generarLinea(j.año) }));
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
			inicio: Date.now()
		};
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
		r.tiempo = Math.max(1, Date.now() - (r.inicio ?? Date.now()));
		// lo subo al toque asi el rival ve como voy
		this.misResultados = [...this.misResultados, { puntos: r.puntos, tiempo: r.tiempo }];
		guardarResultados(this.codigo, this.soyHost, this.misResultados).catch((e) => console.error('No se pudo subir el resultado:', e));
	}

	siguiente() {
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
		this.#dejarDeEscuchar?.();
		this.#dejarDeEscuchar = null;
	}
}
