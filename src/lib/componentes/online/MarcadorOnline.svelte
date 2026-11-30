<script>
	import '../estilos/online.css';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { JUEGOS_POR_RONDA } from '#lib/juego/constants.js';
	import { nombrePlataforma } from '#lib/utilidades/formato.js';

	// arriba del juego: rondas ganadas de cada uno y como va el rival en esta ronda (en vivo)
	/**
	 * @type {{
	 *   yo: string,
	 *   rival: string,
	 *   misGanadas: number,
	 *   susGanadas: number,
	 *   ronda: number,
 *   plataforma: import('#lib/juego/constants.js').Plataforma | null,
	 *   misPuntos: number,
	 *   misJugados: number,
	 *   rivalPuntos: number,
	 *   rivalJugados: number
	 * }}
	 */
	let { yo, rival, misGanadas, susGanadas, ronda, plataforma, misPuntos, misJugados, rivalPuntos, rivalJugados } = $props();

	const mios = Tween.of(() => misPuntos, { duration: 500, easing: cubicOut });
	const suyos = Tween.of(() => rivalPuntos, { duration: 500, easing: cubicOut });
</script>

<div class="marcador">
	<div class="jugador">
		<span class="nombre-jugador">{yo}</span>
		<span class="pts-ronda">{Math.round(mios.current)} pts</span>
		<span class="pasos">
			{#each { length: JUEGOS_POR_RONDA } as _, i (i)}<i class:hecho={i < misJugados}></i>{/each}
		</span>
	</div>

	<div class="centro-marcador">
		<span class="ronda-n">Ronda {ronda + 1}{#if plataforma} · <b class="plat">{nombrePlataforma(plataforma)}</b>{/if}</span>
		<span class="rondas-ganadas">
			{#key misGanadas}<b class="mio">{misGanadas}</b>{/key}
			<span>–</span>
			{#key susGanadas}<b class="suyo">{susGanadas}</b>{/key}
		</span>
	</div>

	<div class="jugador rival">
		<span class="nombre-jugador">{rival}</span>
		<span class="pts-ronda">{Math.round(suyos.current)} pts</span>
		<span class="pasos">
			{#each { length: JUEGOS_POR_RONDA } as _, i (i)}<i class:hecho={i < rivalJugados}></i>{/each}
		</span>
	</div>
</div>
