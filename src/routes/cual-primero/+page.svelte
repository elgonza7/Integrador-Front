<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/minijuegos.css';
	import { onMount } from 'svelte';
	import Portada from '#lib/componentes/base/Portada.svelte';
	import { cargarMazo, alAzar, rivalPara } from '#lib/minijuegos/mazo.js';
	import { leer, guardar } from '#lib/utilidades/storage.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/** @typedef {import('#lib/servicios/api.js').Juego} Juego */

	// racha infinita: dos portadas, tocas la que salio antes. el de la derecha pasa a la izquierda
	const MS_MOSTRAR = 1300;

	let mazo = /** @type {Juego[]} */ ([]);
	let cargando = $state(true);
	let error = $state('');
	let izq = $state(/** @type {Juego | null} */ (null));
	let der = $state(/** @type {Juego | null} */ (null));
	let racha = $state(0);
	let record = $state(/** @type {number} */ (leer('record-cual-primero', 0)));
	/** @type {'eligiendo' | 'bien' | 'mal'} */
	let estado = $state('eligiendo');
	let elegido = $state(/** @type {'izq' | 'der' | null} */ (null));
	let recordNuevo = $state(false);

	const cartas = $derived(
		izq && der ? /** @type {{ lado: 'izq' | 'der', j: Juego }[]} */ ([{ lado: 'izq', j: izq }, { lado: 'der', j: der }]) : []
	);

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
		racha = 0;
		recordNuevo = false;
		izq = alAzar(mazo);
		der = rivalPara(mazo, izq, 0);
		estado = 'eligiendo';
		elegido = null;
	}

	/** @param {'izq' | 'der'} lado */
	function elegir(lado) {
		if (estado !== 'eligiendo' || !izq || !der) return;
		elegido = lado;
		const viejo = izq.año < der.año ? 'izq' : 'der';
		if (lado === viejo) {
			estado = 'bien';
			racha++;
			sonido.acierto(true);
			if (racha > record) {
				record = racha;
				recordNuevo = true;
				guardar('record-cual-primero', record);
			}
			setTimeout(siguiente, MS_MOSTRAR);
		} else {
			estado = 'mal';
			if (recordNuevo) sonido.record();
			else sonido.perder();
		}
	}

	function siguiente() {
		if (!der) return;
		izq = der;
		der = rivalPara(mazo, izq, racha);
		estado = 'eligiendo';
		elegido = null;
	}
</script>

<svelte:head>
	<title>¿Cuál salió primero? · ¿En qué año?</title>
</svelte:head>

<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	<main class="minijuego">
		<h1>¿Cuál salió primero?</h1>
		<p class="marcador">Racha <strong>{racha}</strong> · Récord <strong>{record}</strong></p>

		{#if cargando}
			<div class="cargando"><span class="spinner"></span>Cargando juegos…</div>
		{:else if error}
			<p class="error-form" role="alert">{error}</p>
		{:else if izq && der}
			<div class="duelo">
				{#each cartas as { lado, j } (j.id)}
					{@const esViejo = j.año === Math.min(izq.año, der.año)}
					<button
						class="carta"
						class:bien={estado !== 'eligiendo' && esViejo}
						class:mal={estado === 'mal' && elegido === lado}
						disabled={estado !== 'eligiendo'}
						onclick={() => elegir(lado)}
					>
						<Portada juego={j} />
						<span class="nombre">{j.nombre}</span>
						<span class="año" class:visible={estado !== 'eligiendo'}>{estado !== 'eligiendo' ? j.año : '¿?'}</span>
					</button>
					{#if lado === 'izq'}<span class="vs">vs</span>{/if}
				{/each}
			</div>

			{#if estado === 'mal'}
				<div class="fin-minijuego">
					<p>{recordNuevo ? `¡Nuevo récord: ${racha}! 🏆` : `Perdiste con ${racha} de racha.`}</p>
					<button class="btn-primario" onclick={arrancar}>Jugar de nuevo</button>
					<a class="btn-secundario" href="/linea-de-tiempo">Probar Línea de tiempo</a>
				</div>
			{:else}
				<p class="ayuda-minijuego">Tocá el juego que salió antes.</p>
			{/if}
		{/if}
	</main>
</div>
