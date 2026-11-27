<script>
	import './estilos/juego-card.css';
	import { fade } from 'svelte/transition';
	import Portada from './base/Portada.svelte';

	/** @type {{ juego: import('#lib/servicios/api.js').Juego, revelado: boolean, fallos?: number }} */
	let { juego, revelado, fallos = 0 } = $props();

	// cada vez que falla un año la tarjeta tiembla, la clase se saca cuando termina la animacion
	let temblando = $state(false);
	// arranca en -1 para no temblar al cargar una partida guardada
	let fallosVistos = -1;
	$effect(() => {
		if (fallosVistos >= 0 && fallos > fallosVistos) temblando = true;
		fallosVistos = fallos;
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
	<div class="marco" class:temblando onanimationend={(e) => e.target === e.currentTarget && (temblando = false)}>
		<Portada {juego}>
			{#if revelado}
				<span class="año">{juego.año}</span>
			{/if}
		</Portada>
	</div>
</figure>
