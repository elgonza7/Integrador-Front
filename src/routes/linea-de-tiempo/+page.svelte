<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/minijuegos.css';
	import { onMount } from 'svelte';
	import Portada from '#lib/componentes/base/Portada.svelte';
	import { cargarMazo, juegosDeAñosDistintos } from '#lib/minijuegos/mazo.js';
	import { leer, guardar } from '#lib/utilidades/storage.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

	// 5 rondas de 4 juegos: los tocas del mas viejo al mas nuevo. 10 puntos por cada uno bien puesto
	const RONDAS = 5;
	const POR_RONDA = 4;
	const PUNTOS = 10;

	let mazo = /** @type {Juego[]} */ ([]);
	let usados = new Set();
	let cargando = $state(true);
	let error = $state('');
	let ronda = $state(0);
	let juegos = $state(/** @type {Juego[]} */ ([]));
	// ids en el orden que los fue tocando
	let orden = $state(/** @type {(number | string)[]} */ ([]));
	let comprobado = $state(false);
	let puntos = $state(0);
	let record = $state(/** @type {number} */ (leer('record-linea-tiempo', 0)));
	let recordNuevo = $state(false);

	const correcto = $derived([...juegos].sort((a, b) => a.año - b.año).map((j) => j.id));
	const aciertosRonda = $derived(orden.filter((id, i) => correcto[i] === id).length);
	const terminado = $derived(ronda >= RONDAS);

	onMount(async () => {
		try {
			mazo = await cargarMazo();
			arrancar();
		} catch {
			error = 'No se pudieron cargar los juegos. Revisá tu conexión.';
		}
		cargando = false;
	});

	function arrancar() {
		usados = new Set();
		ronda = 0;
		puntos = 0;
		recordNuevo = false;
		nuevaRonda();
	}

	function nuevaRonda() {
		juegos = juegosDeAñosDistintos(mazo, POR_RONDA, usados);
		juegos.forEach((j) => usados.add(j.id));
		orden = [];
		comprobado = false;
	}

	/** @param {Juego} j */
	function tocar(j) {
		if (comprobado) return;
		const i = orden.indexOf(j.id);
		// si ya lo habia tocado, lo saco (y a los que vinieron despues)
		if (i >= 0) orden = orden.slice(0, i);
		else {
			orden = [...orden, j.id];
			sonido.click();
		}
	}

	function comprobar() {
		comprobado = true;
		puntos += aciertosRonda * PUNTOS;
		if (aciertosRonda === POR_RONDA) sonido.acierto(true);
		else sonido.error();
	}

	function seguir() {
		ronda++;
		if (ronda < RONDAS) return nuevaRonda();
		if (puntos > record) {
			record = puntos;
			recordNuevo = true;
			guardar('record-linea-tiempo', record);
			sonido.record();
		} else sonido.ganar();
	}

	/** @param {Juego} j */
	const posicion = (j) => orden.indexOf(j.id) + 1;
</script>

<svelte:head>
	<title>Línea de tiempo · ¿En qué año?</title>
</svelte:head>

<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	<main class="minijuego">
		<h1>Línea de tiempo</h1>
		<p class="marcador">
			{#if !terminado}Ronda <strong>{ronda + 1}/{RONDAS}</strong> · {/if}Puntos <strong>{puntos}</strong> · Récord <strong>{record}</strong>
		</p>

		{#if cargando}
			<div class="cargando"><span class="spinner"></span>Cargando juegos…</div>
		{:else if error}
			<p class="error-form" role="alert">{error}</p>
		{:else if terminado}
			<div class="fin-minijuego">
				<p>{recordNuevo ? `¡Nuevo récord: ${puntos} puntos! 🏆` : `Hiciste ${puntos} de ${RONDAS * POR_RONDA * PUNTOS} puntos.`}</p>
				<button class="btn-primario" onclick={arrancar}>Jugar de nuevo</button>
				<a class="btn-secundario" href="/cual-primero">Probar ¿Cuál salió primero?</a>
			</div>
		{:else}
			<p class="ayuda-minijuego">
				{comprobado ? `Pusiste ${aciertosRonda} de ${POR_RONDA} en su lugar.` : 'Tocalos del más viejo al más nuevo. Tocá de nuevo para sacarlo.'}
			</p>
			<div class="grilla-linea">
				{#each juegos as j (j.id)}
					{@const pos = posicion(j)}
					{@const bienPuesto = comprobado && correcto[pos - 1] === j.id}
					<button class="carta" class:bien={bienPuesto} class:mal={comprobado && !bienPuesto} onclick={() => tocar(j)} disabled={comprobado}>
						<Portada juego={j} />
						{#if pos}<span class="numero">{pos}</span>{/if}
						<span class="nombre">{j.nombre}</span>
						<span class="año" class:visible={comprobado}>
							{comprobado ? `${j.año} · iba ${correcto.indexOf(j.id) + 1}°` : '¿?'}
						</span>
					</button>
				{/each}
			</div>
			<div class="acciones-minijuego">
				{#if !comprobado}
					<button class="btn-primario" disabled={orden.length < POR_RONDA} onclick={comprobar}>Comprobar</button>
				{:else}
					<button class="btn-primario" onclick={seguir}>{ronda + 1 < RONDAS ? 'Siguiente' : 'Ver resultado'}</button>
				{/if}
			</div>
		{/if}
	</main>
</div>
