import { PLATAFORMAS } from '#lib/juego/constants.js';

/**
 * 12400 -> "12,4 s" y 65000 -> "1:05"
 * @param {number} ms
 */
export function formatearTiempo(ms) {
	const segundos = Math.max(0, ms) / 1000;
	if (segundos < 60) return `${segundos.toFixed(1).replace('.', ',')} s`;
	const minutos = Math.floor(segundos / 60);
	const resto = Math.floor(segundos % 60);
	return `${minutos}:${String(resto).padStart(2, '0')}`;
}

/** @param {import('#lib/juego/constants.js').Modo} id */
export const nombrePlataforma = (id) => (id === 'azar' ? 'Al azar' : id === 'retro' ? 'Retro' : (PLATAFORMAS.find((p) => p.id === id)?.nombre ?? id));
