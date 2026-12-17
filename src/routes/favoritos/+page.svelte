<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/online.css';
	import '#lib/componentes/estilos/favoritos.css';
	import { onMount } from 'svelte';
	import { obtenerJuegos } from '#lib/servicios/api.js';
	import { obtenerVotos, miVoto, votar, diaActual, horasParaCambio } from '#lib/servicios/votos.js';
	import { POR_AÑO, agruparPorAño, candidatosDelDia } from '#lib/juego/favoritos.js';
	import { esRetro } from '#lib/juego/constants.js';
	import { mezclar } from '#lib/juego/juego.svelte.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';
	import Portada from '#lib/componentes/base/Portada.svelte';
	import Confetti from '#lib/componentes/base/Confetti.svelte';

	/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

	// cuanto tarda en entrar cada tapa
	// cada cuanto cae una carta nueva
	const PASO_MS = 3000;

	/** @type {'cargando' | 'listo' | 'error'} */
	let estado = $state('cargando');
	/** @type {Map<number, Juego[]>} */
	let porAño = new Map();
	/** @type {number[]} */
	let años = $state([]);
	let indice = $state(0);
	/** @type {Juego[]} */
	let juegos = $state.raw([]);
	let visibles = $state(0); // cuantas cartas ya cayeron
	const listos = $derived(visibles >= POR_AÑO);
	/** @type {string | null} */
	let elegido = $state(null);
	/** @type {Record<string, number> | null} */
	let votos = $state(null);
	let enviando = $state(false);
	let votoViejo = $state(false); // ya habia votado este año antes
	// segundos que faltan para pasar solo al año siguiente (null = no cuenta)
	let faltan = $state(/** @type {number | null} */ (null));
	/** @type {ReturnType<typeof setInterval> | undefined} */
	let cuenta;
	const SEGUNDOS_AVANCE = 5;
	let error = $state('');

	const año = $derived(años[indice]);
	const horas = horasParaCambio();
	const total = $derived(votos ? juegos.reduce((s, j) => s + (votos?.[String(j.id)] ?? 0), 0) : 0);
	/** @param {Juego} j */
	const porcentaje = (j) => (total ? Math.round(((votos?.[String(j.id)] ?? 0) * 100) / total) : 0);
	// el mas votado (si empatan, el primero)
	const ganador = $derived(votos && total ? juegos.reduce((a, b) => ((votos?.[String(b.id)] ?? 0) > (votos?.[String(a.id)] ?? 0) ? b : a)) : null);
	const acerte = $derived(!!ganador && String(ganador.id) === elegido);

	/** @type {ReturnType<typeof setInterval> | undefined} */
	let espera;

	onMount(() => {
		cargar();
		return () => {
			clearInterval(espera);
			clearInterval(cuenta);
		};
	});

	async function cargar() {
		try {
			const { juegos: todos } = await obtenerJuegos();
			// cada dia salen otros 8 por año, sorteados entre los mas populares de ese año
			const dia = diaActual();
			for (const [a, lista] of agruparPorAño(todos.filter((j) => !esRetro(j.año)))) {
				if (lista.length >= POR_AÑO) porAño.set(a, candidatosDelDia(lista, a, dia));
			}
			// del 2000 para adelante
			años = [...porAño.keys()].sort((a, b) => a - b);
			if (años.length === 0) throw new Error('No hay juegos');
			estado = 'listo';
			await mostrarAño();
		} catch (e) {
			console.error(e);
			estado = 'error';
		}
	}

	async function mostrarAño() {
		clearInterval(espera);
		visibles = 0;
		elegido = null;
		votos = null;
		votoViejo = false;
		error = '';
		// mezclo el orden asi el primero no es siempre el mas famoso
		juegos = mezclar([...(porAño.get(año) ?? [])]);
		caerCarta();
		espera = setInterval(caerCarta, PASO_MS);
		// si ya vote este año muestro directo los resultados
		try {
			const este = año;
			const mio = await miVoto(este);
			// si mientras tanto cambio de año, esto ya no sirve
			if (este !== año || elegido) return;
			if (mio) {
				clearInterval(espera);
				visibles = POR_AÑO;
				votoViejo = true;
				elegido = mio;
				votos = await obtenerVotos(año);
			}
		} catch (e) {
			console.warn('No se pudo ver si ya votaste:', e);
		}
	}

	// cae una carta mas. en el celu bajo la pantalla para que se vea la nueva
	function caerCarta() {
		if (visibles >= POR_AÑO) return clearInterval(espera);
		visibles++;
		if (visibles >= POR_AÑO) clearInterval(espera);
		if (matchMedia('(max-width: 720px)').matches) {
			requestAnimationFrame(() =>
				document.querySelector(`.candidato[data-i="${visibles - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
			);
		}
	}

	// para no esperar: muestra todas las que faltan
	function mostrarTodas() {
		clearInterval(espera);
		visibles = POR_AÑO;
	}

	/** @param {Juego} j */
	async function elegir(j) {
		if (!listos || elegido || enviando) return;
		enviando = true;
		elegido = String(j.id);
		try {
			const este = año;
			// si ya habia votado este año, queda marcado el voto de antes
			elegido = await votar(este, elegido);
			if (este !== año) return;
			votos = await obtenerVotos(año);
			// en el celu subo para ver el resultado y el boton
			if (matchMedia('(max-width: 720px)').matches) scrollTo({ top: 0, behavior: 'smooth' });
			const g = ganador;
			if (g && String(g.id) === elegido) sonido.acierto(true);
			else sonido.racha(1);
			avanzarSolo();
		} catch (e) {
			console.error(e);
			elegido = null;
			error = 'No se pudo guardar tu voto. Revisá tu conexión y probá de nuevo.';
		} finally {
			enviando = false;
		}
	}

	// despues de votar pasa solo al año siguiente
	function avanzarSolo() {
		clearInterval(cuenta);
		faltan = SEGUNDOS_AVANCE;
		cuenta = setInterval(() => {
			if (faltan !== null && --faltan <= 0) siguiente();
		}, 1000);
	}

	function siguiente() {
		clearInterval(cuenta);
		faltan = null;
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
				<!-- arriba: el año y, despues de votar, el resultado y el boton (asi la grilla no crece y no hay scroll) -->
				<div class="cabeza-año">
					<div class="año-y-progreso">
						<small>Elegí tu favorito de</small>
						<h1 class="año-grande">{año}</h1>
						<small class="cuantos-años">{indice + 1} de {años.length} · cambian en {horas} {horas === 1 ? 'hora' : 'horas'}</small>
					</div>
					<div class="lado-derecho">
						{#if votos && ganador}
							<p class="veredicto-favorito">
								{#if acerte}¡Elegiste el favorito de la gente! 🎉
								{:else}El favorito es <strong>{ganador.nombre}</strong> con {porcentaje(ganador)}%{/if}
								<small>{votoViejo ? 'Ya votaste hoy · ' : ''}{total} {total === 1 ? 'voto' : 'votos'} hoy</small>
							</p>
							<button class="btn-primario" onclick={siguiente}>
								{indice + 1 < años.length ? `Siguiente: ${años[indice + 1]} →` : 'Volver a empezar'}{#if faltan !== null}<span class="cuenta"> ({faltan})</span>{/if}
							</button>
						{:else if listos}
							<p class="consigna">Elegí uno</p>
						{:else}
							<p class="consigna">Van {visibles} de {POR_AÑO}…</p>
							<button class="btn-texto" onclick={mostrarTodas}>Mostrar todos</button>
						{/if}
					</div>
				</div>

				{#if error}<p class="error-form" role="alert">{error}</p>{/if}

				<div class="grilla-favoritos" class:bloqueada={!listos}>
					{#each juegos as j, i (j.id)}
						{@const id = String(j.id)}
						{#if i < visibles}
							<button
								class="candidato"
								class:mio={elegido === id}
								class:ganador={!!votos && ganador?.id === j.id}
								class:apagado={!!votos && elegido !== id && ganador?.id !== j.id}
								data-i={i}
								style="--i: {i}"
								disabled={!listos || !!elegido}
								onclick={() => elegir(j)}
							>
								<Portada juego={{ ...j, plataformas: [] }} />
								<span class="nombre-candidato">{j.nombre}</span>
								<!-- el lugar del resultado esta siempre, asi al votar no se agranda nada -->
								<span class="resultado-candidato" class:visible={!!votos}>
									<span class="barra" style="--p: {votos ? porcentaje(j) : 0}%"><span></span></span>
									<span class="porcentaje">{votos ? porcentaje(j) : 0}%</span>
								</span>
								{#if votos && ganador?.id === j.id}<span class="corona">👑 Favorito</span>{/if}
								{#if votos && elegido === id}<span class="tu-voto">Tu voto</span>{/if}
							</button>
						{:else}
							<div class="hueco" aria-hidden="true">?</div>
						{/if}
					{/each}
				</div>
			{/key}
		</main>
		{#if acerte}<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={160} fuerza={1.2} />{/if}
	{/if}
</div>
