<script>
	import '../estilos/online.css';
	import { onMount } from 'svelte';
	import Confetti from '../base/Confetti.svelte';
	import { formatearTiempo } from '#lib/utilidades/formato.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	// el cartel de cuando termina una ronda, o el del final del partido
	/**
	 * @type {{
	 *   final: boolean,
	 *   yo: string,
	 *   rival: string,
	 *   rondas: { mios: number, suyos: number, miTiempo: number, suTiempo: number, gane: boolean | null }[],
	 *   misGanadas: number,
	 *   susGanadas: number,
	 *   historial?: import('#lib/utilidades/rivales.js').Historial | null,
	 *   onSeguir: () => void
	 * }}
	 */
	let { final, yo, rival, rondas, misGanadas, susGanadas, historial = null, onSeguir } = $props();

	// la ronda que muestro (la ultima) y si la gane yo
	const ultima = $derived(rondas[rondas.length - 1]);
	const gane = $derived(final ? (misGanadas === susGanadas ? null : misGanadas > susGanadas) : ultima?.gane ?? null);

	onMount(() => {
		if (gane) sonido.record();
		else if (gane === false) sonido.error();
	});
</script>

<section class="resultado-online" class:gane={gane === true} class:perdi={gane === false}>
	<p class="etiqueta-online">{final ? 'Partido terminado' : `Ronda ${rondas.length}`}</p>
	<h2 class="titular">
		{#if final}
			{gane === null ? '¡Empate!' : gane ? '¡Ganaste el partido! 🏆' : `Ganó ${rival}`}
		{:else}
			{gane === null ? 'Ronda empatada' : gane ? '¡Ganaste la ronda!' : `${rival} ganó la ronda`}
		{/if}
	</h2>

	<div class="rondas-ganadas grande">
		<span class="lado"><small>{yo}</small><b class="mio">{misGanadas}</b></span>
		<span>–</span>
		<span class="lado"><small>{rival}</small><b class="suyo">{susGanadas}</b></span>
	</div>

	<ul class="detalle-rondas">
		{#each rondas as r, i (i)}
			<li class:gane={r.gane === true} class:perdi={r.gane === false} style="--i: {i}">
				<span class="n">Ronda {i + 1}</span>
				<span class="pts" title={formatearTiempo(r.miTiempo)}>{r.mios}</span>
				<span class="vs">vs</span>
				<span class="pts" title={formatearTiempo(r.suTiempo)}>{r.suyos}</span>
				<span class="icono">{r.gane === null ? '=' : r.gane ? '✓' : '✗'}</span>
			</li>
		{/each}
	</ul>
	{#if ultima && ultima.mios === ultima.suyos}
		<p class="desempate">Mismos puntos: ganó el más rápido ({formatearTiempo(ultima.miTiempo)} vs {formatearTiempo(ultima.suTiempo)})</p>
	{/if}

	{#if final && historial}
		<p class="historial">Contra {rival} llevás <strong>{historial.ganadas}</strong> ganadas y <strong>{historial.perdidas}</strong> perdidas</p>
	{/if}

	{#if final}
		<a class="btn-primario" href="/sala/nueva">Revancha (sala nueva)</a>
		<a class="btn-link volver" href="/">Volver al inicio</a>
	{:else}
		<button class="btn-primario" onclick={onSeguir}>Siguiente ronda →</button>
	{/if}
</section>

{#if gane}<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={final ? 300 : 120} fuerza={1.4} />{/if}
