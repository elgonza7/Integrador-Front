<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/online.css';
	import '#lib/componentes/estilos/favoritos.css';
	import { onMount } from 'svelte';
	import { obtenerJuegos } from '#lib/servicios/api.js';
	import { votosHistoricos } from '#lib/servicios/votos.js';
	import { agruparPorAño, calcularTops } from '#lib/juego/favoritos.js';
	import Portada from '#lib/componentes/base/Portada.svelte';

	/** @type {'cargando' | 'listo' | 'error'} */
	let estado = $state('cargando');
	/** @type {import('#lib/juego/favoritos.js').Top[]} */
	let tops = $state.raw([]);

	onMount(() => {
		cargar();
	});

	async function cargar() {
		try {
			const [{ juegos }, historicos] = await Promise.all([obtenerJuegos(), votosHistoricos()]);
			tops = calcularTops(agruparPorAño(juegos), historicos);
			estado = 'listo';
		} catch (e) {
			console.error(e);
			estado = 'error';
		}
	}
</script>

<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<span class="badge">Tops</span>
			<a class="btn-texto" href="/favoritos">Votar</a>
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	{#if estado === 'cargando'}
		<div class="cargando"><span class="spinner"></span>Contando votos…</div>
	{:else if estado === 'error'}
		<section class="aviso-online">
			<h2>No se pudieron cargar los tops</h2>
			<a class="btn-primario" href="/">Volver al inicio</a>
		</section>
	{:else}
		<main class="tops">
			<h1>El favorito de cada año</h1>
			<p class="ayuda-tops">El más votado de todas las semanas. Si casi nadie votó ese año, manda el más popular en IGDB.</p>
			<ol class="lista-tops">
				{#each tops as t, i (t.año)}
					<li class="top" style="--i: {i}">
						<span class="año-top">{t.año}</span>
						<Portada juego={{ ...t.juego, plataformas: [] }} />
						<strong class="nombre-top">{t.juego.nombre}</strong>
						<small class="votos-top">
							{#if t.porIgdb}⭐ según IGDB
							{:else}👑 {t.votos} {t.votos === 1 ? 'voto' : 'votos'} · {Math.round((t.votos * 100) / t.total)}%{/if}
						</small>
					</li>
				{/each}
			</ol>
		</main>
	{/if}
</div>
