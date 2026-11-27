<script>
	import './estilos/leaderboard.css';
	import { untrack } from 'svelte';
	import { obtenerRanking } from '#lib/servicios/ranking.js';
	import { PLATAFORMAS } from '#lib/juego/constants.js';
	import FilaRanking from './base/FilaRanking.svelte';
	import Tabs from './base/Tabs.svelte';

	/** @typedef {import('#lib/juego/constants.js').Plataforma} Plataforma */

	// arranca mostrando el ranking de la plataforma y el modo que se esta jugando
	/** @type {{ plataformaInicial: Plataforma, hardcoreInicial: boolean }} */
	let { plataformaInicial, hardcoreInicial } = $props();

	/** @type {Plataforma} */
	let plataforma = $state(untrack(() => plataformaInicial));
	let verHardcore = $state(untrack(() => hardcoreInicial));

	/** @type {Awaited<ReturnType<typeof obtenerRanking>> | null} */
	let datos = $state(null);
	let error = $state(false);

	$effect(() => {
		const p = plataforma;
		const modo = verHardcore;
		let vigente = true;
		datos = null;
		error = false;
		obtenerRanking(p, modo)
			.then((r) => vigente && (datos = r))
			.catch((e) => {
				console.error('No se pudo leer el ranking:', e);
				if (vigente) error = true;
			});
		// si cambio de pestaña antes de que llegue la respuesta, ignoro la vieja
		return () => (vigente = false);
	});

	const yoEnTop = $derived.by(() => {
		const d = datos;
		return !!d?.yo && d.top.some((f) => f.id === d.yo?.id);
	});
</script>

<div class="leaderboard">
	<Tabs
		opciones={PLATAFORMAS.map((p) => ({ valor: p.id, texto: p.nombre }))}
		actual={plataforma}
		onCambiar={(valor) => (plataforma = /** @type {Plataforma} */ (valor))}
	/>
	<div class="modos">
		<Tabs
			opciones={[
				{ valor: 'normal', texto: 'Normal' },
				{ valor: 'hardcore', texto: 'Hardcore' }
			]}
			actual={verHardcore ? 'hardcore' : 'normal'}
			onCambiar={(valor) => (verHardcore = valor === 'hardcore')}
		/>
	</div>

	{#if error}
		<p class="vacio">No se pudo cargar el ranking. Probá de nuevo en un rato.</p>
	{:else if !datos}
		<p class="vacio">Cargando ranking…</p>
	{:else if datos.top.length === 0}
		<p class="vacio">Todavía no hay puntajes en este ranking. ¡Sé el primero!</p>
	{:else}
		<ol class="tabla lista-filas">
			{#each datos.top as fila, i (fila.id)}
				<FilaRanking
					posicion={i + 1}
					nombre={fila.nombre}
					puntos={fila.puntos}
					tiempo={fila.tiempo}
					podio={i === 0}
					yo={fila.id === datos.yo?.id}
				/>
			{/each}

			{#if datos.yo && !yoEnTop}
				<li class="separador" aria-hidden="true">···</li>
				<FilaRanking posicion={datos.yo.posicion} nombre={datos.yo.nombre} puntos={datos.yo.puntos} tiempo={datos.yo.tiempo} yo />
			{/if}
		</ol>
		<p class="nota-desempate">Con los mismos puntos va primero el que tardó menos.</p>
	{/if}
</div>
