<script>
	import './estilos/juego-card.css';
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import Portada from './base/Portada.svelte';
	import Confetti from './base/Confetti.svelte';

	/**
	 * @type {{
	 *   juego: import('#lib/servicios/api.js').Juego,
	 *   estado: import('#lib/juego/juego.svelte.js').Ronda['estado'],
	 *   puntos?: number,
	 *   fallos?: number
	 * }}
	 */
	let { juego, estado, puntos = 0, fallos = 0 } = $props();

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
		}
		fallosVistos = fallos;
		estadoVisto = estado;
	});
</script>

<figure class="juego-card" in:fade={{ duration: 250 }}>
	<figcaption class="titulo" title={juego.nombre}>{juego.nombre}</figcaption>
	<!-- los juegos del admin o de respaldo no traen generos -->
	{#if juego.generos?.length}
		<ul class="generos" aria-label="Géneros">
			{#each juego.generos as genero (genero)}<li>{genero}</li>{/each}
		</ul>
	{/if}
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
			<span class="puntos-flotantes" aria-hidden="true">+{puntos}</span>
		{/if}
	</div>
</figure>

{#if festejo}<Confetti x={origen.x} y={origen.y} />{/if}
