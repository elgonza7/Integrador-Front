<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/online.css';
	import '#lib/componentes/estilos/favoritos.css';
	import { onMount } from 'svelte';
	import { obtenerJuegos } from '#lib/servicios/api.js';
	import { obtenerVotos, miVoto, votar } from '#lib/servicios/votos.js';
	import { mezclar } from '#lib/juego/juego.svelte.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';
	import Portada from '#lib/componentes/base/Portada.svelte';
	import Confetti from '#lib/componentes/base/Confetti.svelte';

	/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

	const POR_AÑO = 8;
	// cuanto tarda en entrar cada tapa
	const PASO_MS = 140;

	/** @type {'cargando' | 'listo' | 'error'} */
	let estado = $state('cargando');
	/** @type {Map<number, Juego[]>} */
	let porAño = new Map();
	/** @type {number[]} */
	let años = $state([]);
	let indice = $state(0);
	/** @type {Juego[]} */
	let juegos = $state.raw([]);
	let listos = $state(false); // ya entraron las 8 tapas
	/** @type {string | null} */
	let elegido = $state(null);
	/** @type {Record<string, number> | null} */
	let votos = $state(null);
	let enviando = $state(false);
	let error = $state('');

	const año = $derived(años[indice]);
	const total = $derived(votos ? juegos.reduce((s, j) => s + (votos?.[String(j.id)] ?? 0), 0) : 0);
	/** @param {Juego} j */
	const porcentaje = (j) => (total ? Math.round(((votos?.[String(j.id)] ?? 0) * 100) / total) : 0);
	// el mas votado (si empatan, el primero)
	const ganador = $derived(votos && total ? juegos.reduce((a, b) => ((votos?.[String(b.id)] ?? 0) > (votos?.[String(a.id)] ?? 0) ? b : a)) : null);
	const acerte = $derived(!!ganador && String(ganador.id) === elegido);

	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let espera;

	onMount(() => {
		cargar();
		return () => clearTimeout(espera);
	});

	async function cargar() {
		try {
			const { juegos: todos } = await obtenerJuegos();
			// los 8 mas populares de cada año (los mas votados en igdb)
			for (const j of todos) {
				if (!porAño.has(j.año)) porAño.set(j.año, []);
				porAño.get(j.año)?.push(j);
			}
			for (const [a, lista] of porAño) {
				lista.sort((x, y) => (y.popularidad ?? 0) - (x.popularidad ?? 0));
				porAño.set(a, lista.slice(0, POR_AÑO));
			}
			años = mezclar([...porAño.keys()].filter((a) => (porAño.get(a)?.length ?? 0) >= POR_AÑO));
			if (años.length === 0) throw new Error('No hay juegos');
			estado = 'listo';
			await mostrarAño();
		} catch (e) {
			console.error(e);
			estado = 'error';
		}
	}

	async function mostrarAño() {
		clearTimeout(espera);
		listos = false;
		elegido = null;
		votos = null;
		error = '';
		// mezclo el orden asi el primero no es siempre el mas famoso
		juegos = mezclar([...(porAño.get(año) ?? [])]);
		espera = setTimeout(() => (listos = true), POR_AÑO * PASO_MS + 400);
		// si ya vote este año muestro directo los resultados
		try {
			const mio = await miVoto(año);
			if (mio) {
				elegido = mio;
				votos = await obtenerVotos(año);
			}
		} catch (e) {
			console.warn('No se pudo ver si ya votaste:', e);
		}
	}

	/** @param {Juego} j */
	async function elegir(j) {
		if (!listos || elegido || enviando) return;
		enviando = true;
		elegido = String(j.id);
		try {
			await votar(año, elegido);
			votos = await obtenerVotos(año);
			const g = ganador;
			if (g && String(g.id) === elegido) sonido.acierto(true);
			else sonido.racha(1);
		} catch (e) {
			console.error(e);
			elegido = null;
			error = 'No se pudo guardar tu voto. Revisá tu conexión o que estén publicadas las reglas nuevas.';
		} finally {
			enviando = false;
		}
	}

	function siguiente() {
		indice = (indice + 1) % años.length;
		mostrarAño();
	}
</script>

<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<span class="badge">Favoritos</span>
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	{#if estado === 'cargando'}
		<div class="cargando"><span class="spinner"></span>Buscando juegos…</div>
	{:else if estado === 'error'}
		<section class="aviso-online">
			<h2>No se pudieron cargar los juegos</h2>
			<a class="btn-primario" href="/">Volver al inicio</a>
		</section>
	{:else}
		<main class="favoritos">
			{#key año}
				<div class="cabeza-año">
					<small>Elegí tu favorito de</small>
					<h1 class="año-grande">{año}</h1>
					<p class="consigna">
						{#if votos}{total} {total === 1 ? 'voto' : 'votos'} en total
						{:else if listos}¿Cuál te gusta más?
						{:else}Mirá los {POR_AÑO} candidatos…{/if}
					</p>
				</div>

				<div class="grilla-favoritos" class:bloqueada={!listos}>
					{#each juegos as j, i (j.id)}
						{@const id = String(j.id)}
						<button
							class="candidato"
							class:mio={elegido === id}
							class:ganador={!!votos && ganador?.id === j.id}
							class:apagado={!!votos && elegido !== id && ganador?.id !== j.id}
							style="--i: {i}; --paso: {PASO_MS}ms"
							disabled={!listos || !!elegido}
							onclick={() => elegir(j)}
						>
							<Portada juego={{ ...j, plataformas: [] }} />
							<span class="nombre-candidato">{j.nombre}</span>
							{#if votos}
								<span class="barra" style="--p: {porcentaje(j)}%"><span></span></span>
								<span class="porcentaje">{porcentaje(j)}%</span>
								{#if ganador?.id === j.id}<span class="corona">👑 Favorito</span>{/if}
								{#if elegido === id}<span class="tu-voto">Tu voto</span>{/if}
							{/if}
						</button>
					{/each}
				</div>

				{#if error}<p class="error-form" role="alert">{error}</p>{/if}

				{#if votos && ganador}
					<div class="veredicto-favorito">
						<p>
							{#if acerte}¡Elegiste el favorito de la gente!
							{:else}El favorito es <strong>{ganador.nombre}</strong> con {porcentaje(ganador)}%{/if}
						</p>
						<button class="btn-primario" onclick={siguiente}>Siguiente año →</button>
					</div>
				{/if}
			{/key}
		</main>
		{#if acerte}<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={160} fuerza={1.2} />{/if}
	{/if}
</div>
