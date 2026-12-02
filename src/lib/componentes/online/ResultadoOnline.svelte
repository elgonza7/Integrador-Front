<script>
	import '../estilos/online.css';
	import { onMount } from 'svelte';
	import Confetti from '../base/Confetti.svelte';
	import Portada from '../base/Portada.svelte';
	import { formatearTiempo, nombrePlataforma } from '#lib/utilidades/formato.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/** @typedef {import('#lib/juego/online.js').Resultado} Resultado */
	/** @typedef {{ juego: import('#lib/servicios/salas.js').JuegoSala, mio: Resultado | undefined, suyo: Resultado | undefined }} JuegoJugado */
	/** @typedef {{ mios: number, suyos: number, miTiempo: number, suTiempo: number, gane: boolean | null, juegos: JuegoJugado[] }} RondaDetalle */

	// el cartel de cuando termina una ronda, o el del final del partido (con la revancha)
	/**
	 * @type {{
	 *   final: boolean,
	 *   yo: string,
	 *   rival: string,
	 *   rondas: RondaDetalle[],
	 *   misGanadas: number,
	 *   susGanadas: number,
	 *   historial?: import('#lib/utilidades/rivales.js').Historial | null,
	 *   quieroRevancha?: boolean,
	 *   quiereRevancha?: boolean,
	 *   errorRevancha?: string,
 *   onRevancha?: () => void,
	 *   onSeguir: () => void
	 * }}
	 */
	let {
		final,
		yo,
		rival,
		rondas,
		misGanadas,
		susGanadas,
		historial = null,
		quieroRevancha = false,
		quiereRevancha = false,
		errorRevancha = '',
		onRevancha,
		onSeguir
	} = $props();

	const ultima = $derived(rondas[rondas.length - 1]);
	const gane = $derived(final ? (misGanadas === susGanadas ? null : misGanadas > susGanadas) : (ultima?.gane ?? null));

	onMount(() => {
		if (gane) sonido.record();
		else if (gane === false) sonido.error();
	});

	// avisa con un ruidito cuando el rival pide la revancha
	$effect(() => {
		if (quiereRevancha) sonido.racha(2);
	});

	// la notificacion de arriba se puede cerrar y vuelve si el rival la pide de nuevo
	let toastCerrado = $state(false);
	$effect(() => {
		if (!quiereRevancha) toastCerrado = false;
	});

	/** @param {Resultado | undefined} r */
	function textoResultado(r) {
		if (!r) return '—';
		if (r.puntos <= 0) return 'No lo sacó';
		const n = r.intentos ?? (r.puntos >= 100 ? 1 : r.puntos >= 60 ? 2 : 3);
		return n === 1 ? 'A la primera' : `En ${n} intentos`;
	}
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

	<!-- cada ronda abierta, con sus 3 juegos y como le fue a cada uno -->
	<div class="detalle-rondas">
		{#each rondas as r, i (i)}
			<article class="ronda-detalle" class:gane={r.gane === true} class:perdi={r.gane === false} style="--i: {i}">
				<header>
					<span class="n">Ronda {i + 1}{#if r.juegos[0]?.juego.plataforma}<small class="plat-ronda">{nombrePlataforma(r.juegos[0].juego.plataforma)}</small>{/if}</span>
					<span class="marcador-ronda"><b>{r.mios}</b> <small>vs</small> <b>{r.suyos}</b></span>
					<span class="icono">{r.gane === null ? 'Empate' : r.gane ? 'Ganaste ✓' : 'Perdiste ✗'}</span>
				</header>
				<div class="columnas">
					<span></span><span class="quien">{yo}</span><span class="quien">{rival}</span>
				</div>
				{#each r.juegos as j (j.juego.id)}
					<div class="juego-jugado">
						<div class="cual">
							<Portada juego={{ ...j.juego, plataformas: [] }} mini />
							<div>
								<span class="nombre-juego">{j.juego.nombre}</span>
								<span class="año-juego">{j.juego.año}</span>
							</div>
						</div>
						{#each [j.mio, j.suyo] as res, k (k)}
							<div class="res" class:ok={!!res && res.puntos > 0} class:mal={!!res && res.puntos <= 0}>
								<span class="como">{textoResultado(res)}</span>
								{#if res}<span class="cuanto">{res.puntos > 0 ? `+${res.puntos}` : '0'} · {formatearTiempo(res.tiempo)}</span>{/if}
							</div>
						{/each}
					</div>
				{/each}
				{#if r.mios === r.suyos}
					<p class="desempate">Mismos puntos: ganó el más rápido ({formatearTiempo(r.miTiempo)} vs {formatearTiempo(r.suTiempo)})</p>
				{/if}
			</article>
		{/each}
	</div>

	{#if final && historial}
		<p class="historial">Contra {rival} llevás <strong>{historial.ganadas}</strong> ganadas y <strong>{historial.perdidas}</strong> perdidas</p>
	{/if}

	{#if final}
		<!-- revancha: los dos tienen que aceptar -->
		<div class="revancha">
			{#if quieroRevancha && quiereRevancha}
				<p class="estado-revancha listo"><span class="spinner"></span> ¡Revancha! Armando la sala…</p>
			{:else}
				{#if quieroRevancha}
					<p class="estado-revancha"><span class="spinner"></span> Esperando a {rival}…</p>
				{:else}
					<button class="btn-primario" class:latido={quiereRevancha} onclick={onRevancha}>
						{quiereRevancha ? 'Aceptar revancha' : 'Revancha'}
					</button>
				{/if}
				{#if quiereRevancha}
					<p class="pide-revancha">🔁 <strong>{rival}</strong> quiere volver a jugar</p>
				{/if}
			{/if}
		</div>
		{#if errorRevancha}<p class="error-form" role="alert">{errorRevancha}</p>{/if}
		<a class="btn-link volver" href="/">Volver al inicio</a>
	{:else}
		<button class="btn-primario" onclick={onSeguir}>Siguiente ronda →</button>
	{/if}
</section>

{#if gane}<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={final ? 300 : 120} fuerza={1.4} />{/if}

{#if final && quiereRevancha && !quieroRevancha && !toastCerrado}
	<div class="toast-revancha" role="alert">
		<p>🔁 <strong>{rival}</strong> quiere volver a jugar</p>
		<button class="btn-primario" onclick={onRevancha}>Jugar</button>
		<button class="cerrar-toast" aria-label="Cerrar" onclick={() => (toastCerrado = true)}>✕</button>
	</div>
{/if}
