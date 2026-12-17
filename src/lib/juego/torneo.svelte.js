import { obtenerUid, obtenerMiNombre, elegirNombre, nombreGuardado } from '#lib/servicios/identidad.js';
import {
	crearTorneo,
	unirseATorneo,
	escucharTorneo,
	elegirPlataformasTorneo,
	empezarTorneo,
	cerrarTorneo,
	avisarSiguiente,
	marcarVivo,
	guardarTurno,
	saltarTurno,
	mandarReaccion,
	escucharReacciones,
	MIN_JUGADORES
} from '#lib/servicios/torneos.js';
import { obtenerJuegos } from '#lib/servicios/api.js';
import { mezclar, generarLinea } from './juego.svelte.js';
import { INTENTOS_NORMAL, PUNTOS_POR_INTENTO, esRetro } from './constants.js';

/** @typedef {import('#lib/servicios/torneos.js').Torneo} Torneo */
/** @typedef {import('#lib/servicios/torneos.js').ResultadoTurno} ResultadoTurno */
/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */
/** @typedef {import('./juego.svelte.js').Ronda} Ronda */
/** @typedef {'cargando' | 'sin-nombre' | 'no-existe' | 'lleno' | 'empezado' | 'error' | 'listo'} EstadoConexion */
/** @typedef {'espera' | 'turnos' | 'final'} Pantalla */
/** @typedef {'intro' | 'jugando' | 'revelado'} Fase */
/** @typedef {{ uid: string, nombre: string, puntos: number, tiempo: number, jugados: number, soyYo: boolean }} Posicion */
/** @typedef {{ id: number, emoji: string, x: number, mio: boolean }} EmojiVolando */

// por turnos: 3 rondas (una por plataforma elegida) y en cada ronda cada jugador tiene su juego.
// mientras uno responde, los demas miran en vivo y le tiran emojis
export const RONDAS_TORNEO = 3;
export const PLATAFORMAS_TORNEO = 3;
export const SEGUNDOS_TURNO = 15;
export const EMOJIS = ['😂', '🔥', '😱', '👏', '💀'];
// "turno de" en el medio y despues se va a la esquina
const MS_INTRO = 2300;
// lo que se queda mostrando como le fue antes de pasar al siguiente
const MS_REVELADO = 3200;
// si el del turno no contesta en este tiempo (cerro la pagina), se salta
const MS_SALTAR = (SEGUNDOS_TURNO + 15) * 1000;
// los emojis se juntan y se mandan de a tandas, asi no es una escritura por toque
const MS_TANDA_EMOJIS = 800;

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
	error = $state('');

	// el turno que estoy mostrando (puede ir atrasado del real mientras termina la animacion)
	turnoMostrado = $state(-1);
	/** @type {Fase} */
	fase = $state('intro');
	/** @type {number[] | null} mis respuestas cuando es mi turno */
	misIntentos = $state(null);
	/** @type {ResultadoTurno[]} lo mio, asi no espero a firestore para ver el resultado */
	misResultados = $state([]);
	/** @type {number | null} */
	tiempoRestante = $state(null);
	/** @type {EmojiVolando[]} */
	volando = $state([]);

	soyHost = $derived(!!this.torneo && this.torneo.host === this.uid);
	cantidad = $derived(this.torneo ? Object.keys(this.torneo.jugadores).length : 0);
	elegidas = $derived(this.torneo?.plataformas ?? []);
	puedeEmpezar = $derived(this.soyHost && this.cantidad >= MIN_JUGADORES && this.elegidas.length === PLATAFORMAS_TORNEO);
	orden = $derived(this.torneo?.orden ?? []);
	totalTurnos = $derived(this.torneo?.juegos.length ?? 0);

	// todos los resultados por turno: t -> { uid, res } (res null = lo saltaron)
	/** @type {Map<number, { uid: string, res: ResultadoTurno | null }>} */
	resultados = $derived.by(() => {
		const mapa = new Map();
		if (!this.torneo) return mapa;
		for (const t of this.torneo.saltados ?? []) mapa.set(t, { uid: this.orden[t % this.orden.length], res: null });
		for (const [uid, fila] of Object.entries(this.torneo.jugadores)) {
			const res = uid === this.uid && this.misResultados.length > fila.res.length ? this.misResultados : fila.res;
			for (const r of res) if (typeof r.t === 'number') mapa.set(r.t, { uid, res: r });
		}
		return mapa;
	});

	// el primer turno que todavia nadie jugo
	turnoActual = $derived.by(() => {
		let t = 0;
		while (t < this.totalTurnos && this.resultados.has(t)) t++;
		return t;
	});

	// lo del turno que se muestra
	juegoTurno = $derived(this.torneo?.juegos[this.turnoMostrado] ?? null);
	uidTurno = $derived(this.orden.length ? this.orden[this.turnoMostrado % this.orden.length] : null);
	nombreTurno = $derived((this.uidTurno && this.torneo?.jugadores[this.uidTurno]?.nombre) || '');
	esMiTurno = $derived(!!this.uidTurno && this.uidTurno === this.uid);
	rondaTurno = $derived(this.orden.length ? Math.floor(this.turnoMostrado / this.orden.length) : 0);
	resultadoTurno = $derived(this.resultados.get(this.turnoMostrado) ?? null);

	// la ronda armada para la tarjeta y la linea: si es mi turno mis respuestas, si no las que van llegando
	/** @type {Ronda | null} */
	rondaVista = $derived.by(() => {
		const j = this.juegoTurno;
		if (!j) return null;
		const vivo = this.torneo?.vivo;
		const intentos =
			this.esMiTurno && this.misIntentos
				? this.misIntentos
				: (this.resultadoTurno?.res?.años ?? (vivo && vivo.t === this.turnoMostrado ? vivo.intentos : []));
		const acerto = intentos.includes(j.año);
		/** @type {Ronda['estado']} */
		let estado = 'jugando';
		if (acerto) estado = 'acertado';
		else if (intentos.length >= INTENTOS_NORMAL || (this.fase === 'revelado' && !acerto)) estado = 'fallado';
		return {
			juego: { id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos, plataformas: [] },
			linea: j.linea,
			intentos: [...intentos],
			estado,
			puntos: this.resultadoTurno?.res?.puntos ?? (acerto ? PUNTOS_POR_INTENTO[intentos.indexOf(j.año)] : 0)
		};
	});

	// la tabla: mas puntos arriba, si empatan el mas rapido
	/** @type {Posicion[]} */
	posiciones = $derived.by(() => {
		if (!this.torneo) return [];
		/** @type {Map<string, Posicion>} */
		const tabla = new Map(
			Object.entries(this.torneo.jugadores).map(([uid, f]) => [uid, { uid, nombre: f.nombre, puntos: 0, tiempo: 0, jugados: 0, soyYo: uid === this.uid }])
		);
		for (const [t, { uid, res }] of this.resultados) {
			const p = tabla.get(uid);
			// mientras se muestra el turno que acaba de terminar, sus puntos todavia no suben (sorpresa)
			if (!p || (t === this.turnoMostrado && this.fase !== 'revelado')) continue;
			p.jugados++;
			p.puntos += res?.puntos ?? 0;
			p.tiempo += res?.tiempo ?? 0;
		}
		return [...tabla.values()].sort((a, b) => b.puntos - a.puntos || a.tiempo - b.tiempo);
	});

	/** @type {Pantalla} */
	pantalla = $derived.by(() => {
		if (!this.torneo || this.torneo.estado === 'esperando') return 'espera';
		if (this.torneo.estado === 'terminado' || (this.totalTurnos > 0 && this.turnoMostrado >= this.totalTurnos)) return 'final';
		return 'turnos';
	});

	/** @type {(() => void) | null} */
	#dejarDeEscuchar = null;
	/** @type {(() => void) | null} */
	#dejarEmojis = null;
	#arrancando = false;
	#creandoOtro = false;
	/** @type {ReturnType<typeof setTimeout> | null} */
	#paso = null;
	/** @type {ReturnType<typeof setTimeout> | null} */
	#saltar = null;
	/** @type {ReturnType<typeof setInterval> | null} */
	#reloj = null;
	#inicioTurno = 0;
	/** @type {Record<string, number>} */
	#tanda = {};
	/** @type {ReturnType<typeof setTimeout> | null} */
	#envioTanda = null;
	#idEmoji = 0;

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
		// el host armo otro torneo: nos vamos todos para alla
		if (torneo.siguiente) {
			this.cerrar();
			location.assign('/torneo/' + torneo.siguiente);
			return;
		}
		if (torneo.estado === 'jugando') {
			this.#dejarEmojis ??= escucharReacciones(this.codigo, (r) => {
				// los mios ya salieron cuando los toque
				if (r.uid !== this.uid) this.#lanzar(r.emoji, Math.min(r.n, 10), false);
			});
			this.#sincronizar();
		}
	}

	// mira si hay que pasar de fase segun lo que llego de firestore
	#sincronizar() {
		if (this.turnoMostrado < 0) {
			this.#mostrarTurno(this.turnoActual);
			return;
		}
		// el turno que estoy mostrando ya termino (contesto, se le acabo el tiempo o lo saltaron)
		if (this.fase === 'jugando' && this.resultados.has(this.turnoMostrado)) this.#revelar();
	}

	/** @param {number} t */
	#mostrarTurno(t) {
		this.#pararTodo();
		this.turnoMostrado = t;
		this.misIntentos = null;
		this.tiempoRestante = null;
		if (t >= this.totalTurnos) return;
		this.fase = 'intro';
		this.#paso = setTimeout(() => this.#empezarJugada(), MS_INTRO);
	}

	#empezarJugada() {
		this.fase = 'jugando';
		const t = this.turnoMostrado;
		if (this.resultados.has(t)) {
			this.#revelar();
			return;
		}
		this.#inicioTurno = Date.now();
		if (this.esMiTurno) this.misIntentos = [];
		// el reloj lo ven todos. al del turno, si llega a 0, se le termina
		const vence = this.#inicioTurno + SEGUNDOS_TURNO * 1000;
		this.tiempoRestante = SEGUNDOS_TURNO;
		this.#reloj = setInterval(() => {
			const quedan = Math.max(0, Math.ceil((vence - Date.now()) / 1000));
			this.tiempoRestante = quedan;
			if (quedan === 0 && this.esMiTurno) this.#terminarMiTurno();
		}, 200);
		// si el del turno se fue, despues de un rato cualquiera lo salta
		if (!this.esMiTurno) {
			this.#saltar = setTimeout(() => {
				if (!this.resultados.has(t)) saltarTurno(this.codigo, t).catch((e) => console.warn('No se pudo saltar el turno:', e));
			}, MS_SALTAR);
		}
	}

	#revelar() {
		this.#pararTodo();
		this.fase = 'revelado';
		this.#paso = setTimeout(() => this.#mostrarTurno(this.turnoActual), MS_REVELADO);
	}

	/** @param {number} año */
	elegir(año) {
		const intentos = this.misIntentos;
		const j = this.juegoTurno;
		if (!this.esMiTurno || this.fase !== 'jugando' || !intentos || !j || !this.uid) return;
		if (intentos.includes(año) || intentos.includes(j.año) || intentos.length >= INTENTOS_NORMAL) return;
		intentos.push(año);
		const termino = año === j.año || intentos.length >= INTENTOS_NORMAL;
		if (termino) this.#terminarMiTurno();
		else marcarVivo(this.codigo, { uid: this.uid, t: this.turnoMostrado, intentos: [...intentos] }).catch((e) => console.warn('No se pudo mandar la jugada:', e));
	}

	#terminarMiTurno() {
		const intentos = this.misIntentos;
		const j = this.juegoTurno;
		const t = this.turnoMostrado;
		if (!intentos || !j || !this.uid || this.resultados.has(t)) return;
		const pos = intentos.indexOf(j.año);
		/** @type {ResultadoTurno} */
		const res = {
			t,
			puntos: pos >= 0 ? PUNTOS_POR_INTENTO[pos] : 0,
			tiempo: Math.min(SEGUNDOS_TURNO * 1000, Math.max(1, Date.now() - this.#inicioTurno)),
			intentos: intentos.length,
			años: [...intentos]
		};
		const anteriores = this.torneo?.jugadores[this.uid]?.res ?? [];
		this.misResultados = [...(this.misResultados.length > anteriores.length ? this.misResultados : anteriores), res];
		const fila = { nombre: this.torneo?.jugadores[this.uid]?.nombre ?? /** @type {string} */ (this.nombre), res: this.misResultados };
		guardarTurno(this.codigo, this.uid, fila, { uid: this.uid, t, intentos: [...intentos] }).catch((e) =>
			console.error('No se pudo subir el resultado:', e)
		);
		this.#revelar();
	}

	// ---------- emojis ----------

	/** el que mira toca un emoji: sale al toque aca y se junta para mandarlo @param {string} emoji */
	reaccionar(emoji) {
		if (this.esMiTurno || !EMOJIS.includes(emoji)) return;
		this.#lanzar(emoji, 1, true);
		this.#tanda[emoji] = (this.#tanda[emoji] ?? 0) + 1;
		this.#envioTanda ??= setTimeout(() => {
			for (const [e, n] of Object.entries(this.#tanda)) {
				mandarReaccion(this.codigo, e, Math.min(n, 10)).catch((err) => console.warn('No se pudo mandar el emoji:', err));
			}
			this.#tanda = {};
			this.#envioTanda = null;
		}, MS_TANDA_EMOJIS);
	}

	/** @param {string} emoji @param {number} n @param {boolean} mio */
	#lanzar(emoji, n, mio) {
		for (let i = 0; i < n; i++) {
			setTimeout(() => {
				// con muchos a la vez dejo los ultimos 40, si no se traba el celu
				const id = ++this.#idEmoji;
				this.volando = [...this.volando.slice(-39), { id, emoji, x: Math.round(Math.random() * 60), mio }];
				setTimeout(() => (this.volando = this.volando.filter((e) => e.id !== id)), 2400);
			}, i * 120);
		}
	}

	// ---------- sala de espera y final ----------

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

	// el host arranca: sortea el orden y un juego por turno (ronda 1 con la 1ra plataforma, etc)
	async empezar() {
		const plataformas = this.elegidas;
		if (!this.puedeEmpezar || this.#arrancando || !this.torneo) return;
		this.#arrancando = true;
		this.error = '';
		try {
			const { juegos } = await obtenerJuegos();
			const orden = mezclar(Object.keys(this.torneo.jugadores));
			// los del admin tienen la imagen en base64 y harian el doc muy pesado, esos no van
			const sirve = (/** @type {any} */ j) => (!j.imagen || j.imagen.startsWith('http')) && !esRetro(j.año);
			/** @type {import('#lib/servicios/salas.js').JuegoSala[]} */
			const elegidos = [];
			const usados = new Set();
			for (const plataforma of plataformas.slice(0, RONDAS_TORNEO)) {
				const pool = mezclar(juegos.filter((j) => j.plataformas?.includes(plataforma) && sirve(j) && !usados.has(j.id)));
				for (const j of pool.slice(0, orden.length)) {
					usados.add(j.id);
					elegidos.push({ id: j.id, nombre: j.nombre, imagen: j.imagen, año: j.año, generos: j.generos ?? [], linea: generarLinea(j.año), plataforma });
				}
			}
			if (elegidos.length !== orden.length * RONDAS_TORNEO) throw new Error('No alcanzan los juegos');
			await empezarTorneo(this.codigo, elegidos, orden);
		} catch (error) {
			console.error('No se pudo arrancar el torneo:', error);
			this.error = 'No se pudo arrancar el torneo. Probá de nuevo.';
			this.#arrancando = false;
		}
	}

	async terminarYa() {
		await cerrarTorneo(this.codigo).catch((e) => console.error('No se pudo cerrar el torneo:', e));
	}

	// el host arma otro torneo con las mismas plataformas y avisa a todos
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

	#pararTodo() {
		if (this.#paso !== null) clearTimeout(this.#paso);
		if (this.#saltar !== null) clearTimeout(this.#saltar);
		if (this.#reloj !== null) clearInterval(this.#reloj);
		this.#paso = this.#saltar = this.#reloj = null;
	}

	cerrar() {
		this.#pararTodo();
		this.#dejarDeEscuchar?.();
		this.#dejarEmojis?.();
		this.#dejarDeEscuchar = this.#dejarEmojis = null;
	}
}
