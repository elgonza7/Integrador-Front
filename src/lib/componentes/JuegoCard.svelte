<script>
	import './estilos/juego-card.css';
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import Portada from './base/Portada.svelte';
	import Confetti from './base/Confetti.svelte';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/**
	 * @type {{
	 *   juego: import('#lib/servicios/api.js').Juego,
	 *   estado: import('#lib/juego/juego.svelte.js').Ronda['estado'],
	 *   puntos?: number,
	 *   fallos?: number,
 *   racha?: number,
 *   children?: import('svelte').Snippet
	 * }}
	 */
	let { juego, estado, puntos = 0, fallos = 0, racha = 0, children } = $props();

	// acerto sin errar: festejo grande
	const primera = $derived(estado === 'acertado' && fallos === 0);
	// cada 4 aciertos seguidos (4, 8, 12...) va el festejo mas grande
	const rachaRedonda = $derived(estado === 'acertado' && racha > 0 && racha % 4 === 0);
	const festejoGrande = $derived(primera || rachaRedonda);

	const revelado = $derived(estado !== 'jugando');

	/** @type {HTMLElement} */
	let marco;

	// cuantas veces erro mientras miraba. sirve de key para que el WRONG y el brillo rojo se repitan
	let errores = $state(0);
	let fallosVistos = -1; // -1 para no animar al cargar una partida guardada
	let estadoVisto = untrack(() => estado);

	// el confetti sale solo si acerto mientras miraba, no al recargar con la ronda ya resuelta
	let festejo = $state(false);
	let origen = $state({ x: 0, y: 0 });

	function sacudir() {
		errores++;
		sonido.error();
		marco?.animate(
			[
				{ transform: 'translateX(0)' },
				{ transform: 'translateX(-10px) rotate(-1.5deg)' },
				{ transform: 'translateX(8px) rotate(1deg)' },
				{ transform: 'translateX(-5px)' },
				{ transform: 'translateX(0)' }
			],
			{ duration: 420, easing: 'ease-out' }
		);
	}

	$effect(() => {
		const nuevoFallo = fallosVistos >= 0 && fallos > fallosVistos;
		// en hardcore se puede perder sin sumar fallos (se acabo el tiempo)
		const perdioSinFallo = estadoVisto === 'jugando' && estado === 'fallado' && !nuevoFallo;
		if (nuevoFallo || perdioSinFallo) sacudir();
		if (estadoVisto === 'jugando' && estado === 'acertado') {
			const r = marco.getBoundingClientRect();
			origen = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
			festejo = true;
			sonido.acierto(fallos === 0);
			if (racha >= 2) sonido.racha(racha);
		}
		fallosVistos = fallos;
		estadoVisto = estado;
	});
</script>

<article class="juego-card" in:fade={{ duration: 250 }}>
	<!-- la racha va arriba del nombre. el lugar queda reservado asi el titulo no salta -->
	<div class="lugar-racha">
		{#if racha >= 2}
			{#key racha}
				<span class="racha" class:redonda={rachaRedonda}>🔥 Racha x{racha}</span>
			{/key}
		{/if}
	</div>
	<h2 class="titulo" title={juego.nombre}>{juego.nombre}</h2>
	<!-- los juegos del admin o de respaldo no traen generos -->
	{#if juego.generos?.length}
		<ul class="generos" aria-label="Géneros">
			{#each juego.generos as genero (genero)}<li>{genero}</li>{/each}
		</ul>
	{/if}
	<!-- intentos y boton de pista, los pone la pagina -->
	{@render children?.()}
	<div class="marco" class:acierto={estado === 'acertado'} class:fallado={estado === 'fallado'} bind:this={marco}>
		<Portada {juego}>
			{#key errores}
				{#if errores > 0 && estado !== 'acertado'}
					<span class="brillo-rojo" aria-hidden="true"></span>
					<span class="sello wrong" aria-hidden="true">WRONG</span>
				{/if}
			{/key}
			{#if estado === 'acertado'}
				<span class="brillo-verde" aria-hidden="true"></span>
				<span class="sello correcto" aria-hidden="true">¡CORRECTO!</span>
			{/if}
			{#if revelado}
				<span class="año">{juego.año}</span>
			{/if}
		</Portada>
		{#if estado === 'acertado' && puntos > 0}
			<span class="puntos-flotantes" class:grande={festejoGrande} aria-hidden="true">+{puntos}</span>
		{/if}
	</div>
</article>

{#if festejo}
	<!-- a la primera: explosion grande y un flash. si no, unos pocos papelitos -->
	<Confetti x={origen.x} y={origen.y} cantidad={rachaRedonda ? 320 : primera ? 220 : 45} fuerza={festejoGrande ? 1.5 : 0.8} />
	{#if festejoGrande}<div class="flash" aria-hidden="true"></div>{/if}
{/if}
