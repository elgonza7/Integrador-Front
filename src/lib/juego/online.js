import { JUEGOS_POR_RONDA, RONDAS_PARA_GANAR, MAX_RONDAS } from './constants.js';

/** @typedef {{ puntos: number, tiempo: number, intentos?: number }} Resultado */
/** @typedef {'host' | 'invitado' | 'empate'} Lado */
/** @typedef {{ puntosHost: number, puntosInvitado: number, tiempoHost: number, tiempoInvitado: number, ganador: Lado }} RondaJugada */

/**
 * suma los puntos y el tiempo de una ronda (sus 3 juegos)
 * @param {Resultado[]} resultados @param {number} ronda
 */
export function totalRonda(resultados, ronda) {
	const juegos = resultados.slice(ronda * JUEGOS_POR_RONDA, (ronda + 1) * JUEGOS_POR_RONDA);
	return {
		puntos: juegos.reduce((t, r) => t + r.puntos, 0),
		tiempo: juegos.reduce((t, r) => t + r.tiempo, 0),
		jugados: juegos.length
	};
}

/**
 * como va el partido: rondas terminadas, cuantas gano cada uno y si ya hay ganador.
 * una ronda cuenta cuando los dos jugaron sus 3 juegos. gana el que hizo mas puntos y si empatan el mas rapido
 * @param {Resultado[]} resHost @param {Resultado[]} resInvitado
 */
export function resumenPartido(resHost, resInvitado) {
	/** @type {RondaJugada[]} */
	const rondas = [];
	let ganadasHost = 0;
	let ganadasInvitado = 0;
	for (let r = 0; r < MAX_RONDAS; r++) {
		if (ganadasHost >= RONDAS_PARA_GANAR || ganadasInvitado >= RONDAS_PARA_GANAR) break;
		const h = totalRonda(resHost, r);
		const i = totalRonda(resInvitado, r);
		if (h.jugados < JUEGOS_POR_RONDA || i.jugados < JUEGOS_POR_RONDA) break;
		/** @type {Lado} */
		let ganador = 'empate';
		if (h.puntos !== i.puntos) ganador = h.puntos > i.puntos ? 'host' : 'invitado';
		else if (h.tiempo !== i.tiempo) ganador = h.tiempo < i.tiempo ? 'host' : 'invitado';
		if (ganador === 'host') ganadasHost++;
		if (ganador === 'invitado') ganadasInvitado++;
		rondas.push({ puntosHost: h.puntos, puntosInvitado: i.puntos, tiempoHost: h.tiempo, tiempoInvitado: i.tiempo, ganador });
	}
	const terminado =
		ganadasHost >= RONDAS_PARA_GANAR || ganadasInvitado >= RONDAS_PARA_GANAR || rondas.length === MAX_RONDAS;
	/** @type {Lado | null} */
	let ganador = null;
	if (terminado) ganador = ganadasHost === ganadasInvitado ? 'empate' : ganadasHost > ganadasInvitado ? 'host' : 'invitado';
	return { rondas, ganadasHost, ganadasInvitado, terminado, ganador };
}
