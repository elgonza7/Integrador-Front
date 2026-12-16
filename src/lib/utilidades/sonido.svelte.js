import { leer, guardar } from './storage.js';

// sonidos de verdad (de kenney.nl, licencia CC0). estan en static/sonidos
// se cargan con web audio asi suenan al toque y se pueden pisar entre si
const ARCHIVOS = {
	hover: 0.15,
	click: 0.5,
	elegir: 0.6,
	switch: 0.6,
	'hardcore-on': 0.6,
	'hardcore-off': 0.6,
	oscuro: 0.6,
	acierto: 0.7,
	error: 0.6,
	racha: 0.5,
	ganar: 0.5,
	perder: 0.5,
	record: 0.5
};
/** @typedef {keyof typeof ARCHIVOS} NombreSonido */

// todo junto mas bajito, nadie va a ponerse a configurar el volumen
const VOLUMEN_GENERAL = 0.25;

class Sonido {
	activo = $state(leer('sonido', true));
	/** @type {AudioContext | null} */
	#ctx = null;
	/** @type {Map<string, Promise<AudioBuffer | null>>} */
	#buffers = new Map();

	alternar() {
		this.activo = !this.activo;
		guardar('sonido', this.activo);
		// al prenderlo suena, asi sabes que anda
		if (this.activo) this.#tocar('switch');
	}

	#contexto() {
		if (typeof AudioContext === 'undefined') return null;
		this.#ctx ??= new AudioContext();
		if (this.#ctx.state === 'suspended') this.#ctx.resume();
		return this.#ctx;
	}

	/** @param {NombreSonido} nombre */
	#cargar(nombre) {
		const ctx = this.#contexto();
		if (!ctx) return Promise.resolve(null);
		let p = this.#buffers.get(nombre);
		if (!p) {
			p = fetch(`/sonidos/${nombre}.ogg`)
				.then((r) => r.arrayBuffer())
				.then((b) => ctx.decodeAudioData(b))
				// si el navegador no banca ogg (safari viejo) queda mudo y listo
				.catch(() => null);
			this.#buffers.set(nombre, p);
		}
		return p;
	}

	/**
	 * @param {NombreSonido} nombre
	 * @param {number} [demora] segundos
	 */
	async #tocar(nombre, demora = 0) {
		if (!this.activo) return;
		const ctx = this.#contexto();
		const buffer = await this.#cargar(nombre);
		if (!ctx || !buffer) return;
		const fuente = ctx.createBufferSource();
		const gan = ctx.createGain();
		fuente.buffer = buffer;
		gan.gain.value = ARCHIVOS[nombre] * VOLUMEN_GENERAL;
		fuente.connect(gan).connect(ctx.destination);
		fuente.start(ctx.currentTime + demora);
	}

	// interfaz
	hover() { this.#tocar('hover'); }
	click() { this.#tocar('click'); }
	elegir() { this.#tocar('elegir'); }
	/** @param {boolean} prendido */
	hardcore(prendido) { this.#tocar(prendido ? 'hardcore-on' : 'hardcore-off'); }
	oscuro() { this.#tocar('oscuro'); }

	// juego
	/** @param {boolean} _primera */
	acierto(_primera) { this.#tocar('acierto'); }
	error() { this.#tocar('error'); }
	/** @param {number} _n */
	racha(_n) { this.#tocar('racha', 0.25); }
	ganar() { this.#tocar('ganar'); }
	perder() { this.#tocar('perder'); }
	record() { this.#tocar('record'); }
}

export const sonido = new Sonido();
