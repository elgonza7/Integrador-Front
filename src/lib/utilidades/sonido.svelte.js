import { leer, guardar } from './storage.js';

// sonidos armados con web audio (osciladores), asi no hay que cargar archivos mp3
class Sonido {
	activo = $state(leer('sonido', true));
	/** @type {AudioContext | null} */
	#ctx = null;

	alternar() {
		this.activo = !this.activo;
		guardar('sonido', this.activo);
	}

	#contexto() {
		if (!this.activo || typeof AudioContext === 'undefined') return null;
		this.#ctx ??= new AudioContext();
		if (this.#ctx.state === 'suspended') this.#ctx.resume();
		return this.#ctx;
	}

	/**
	 * una nota cortita
	 * @param {number} frec en hz
	 * @param {number} desde segundos desde ahora
	 * @param {number} dura segundos
	 * @param {OscillatorType} tipo
	 * @param {number} volumen
	 * @param {number} [frecFinal] si esta, la nota se desliza hasta esa frecuencia
	 */
	#nota(frec, desde, dura, tipo = 'sine', volumen = 0.18, frecFinal) {
		const ctx = this.#contexto();
		if (!ctx) return;
		const t = ctx.currentTime + desde;
		const osc = ctx.createOscillator();
		const gan = ctx.createGain();
		osc.type = tipo;
		osc.frequency.setValueAtTime(frec, t);
		if (frecFinal) osc.frequency.exponentialRampToValueAtTime(frecFinal, t + dura);
		// sube rapido y se apaga suave, asi no hace "click"
		gan.gain.setValueAtTime(0.0001, t);
		gan.gain.exponentialRampToValueAtTime(volumen, t + 0.015);
		gan.gain.exponentialRampToValueAtTime(0.0001, t + dura);
		osc.connect(gan).connect(ctx.destination);
		osc.start(t);
		osc.stop(t + dura + 0.05);
	}

	// dos notas para arriba. a la primera suena un acorde mas largo
	/** @param {boolean} primera */
	acierto(primera) {
		const notas = primera ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
		notas.forEach((f, i) => this.#nota(f, i * 0.07, primera ? 0.35 : 0.22, 'triangle', 0.16));
	}

	// un "buuu" que baja
	error() {
		this.#nota(220, 0, 0.28, 'sawtooth', 0.07, 110);
		this.#nota(165, 0.02, 0.28, 'square', 0.04, 90);
	}

	// cuanto mas larga la racha, mas aguda
	/** @param {number} n */
	racha(n) {
		const base = 700 + Math.min(n, 8) * 60;
		this.#nota(base, 0.3, 0.12, 'square', 0.06);
		this.#nota(base * 1.5, 0.38, 0.18, 'square', 0.06);
	}

	// fanfarria del record
	record() {
		[523.25, 523.25, 523.25, 698.46, 880, 1046.5].forEach((f, i) =>
			this.#nota(f, [0, 0.12, 0.24, 0.36, 0.6, 0.78][i], i >= 4 ? 0.5 : 0.11, 'triangle', 0.17)
		);
	}
}

export const sonido = new Sonido();
