<script>
	import './estilos/resultados.css';
	import { fade } from 'svelte/transition';
	import Portada from './base/Portada.svelte';
	import FormNombre from './base/FormNombre.svelte';
	import { formatearTiempo, nombrePlataforma } from '#lib/utilidades/formato.js';
	import { esMejor } from '#lib/servicios/ranking.js';

	/**
	 * @type {{
	 *   sesion: import('#lib/juego/juego.svelte.js').Sesion,
	 *   puntos: number,
	 *   tiempo: number,
	 *   nombre: string | null,
	 *   estadoGuardado: import('#lib/juego/juego.svelte.js').EstadoGuardado,
	 *   mejorPuntaje: { puntos: number, tiempo: number } | null,
	 *   onPonerNombre: (nombre: string) => Promise<void>,
	 *   onGuardar: () => void,
	 *   onNuevaPartida: () => void,
	 *   onVerRanking: () => void
	 * }}
	 */
	let { sesion, puntos, tiempo, nombre, estadoGuardado, mejorPuntaje, onPonerNombre, onGuardar, onNuevaPartida, onVerRanking } = $props();

	let cambiandoNombre = $state(false);
	const aciertos = $derived(sesion.rondas.filter((r) => r.estado === 'acertado').length);
	const ranking = $derived(`${nombrePlataforma(sesion.plataforma)} ${sesion.hardcore ? 'Hardcore' : 'Normal'}`);
	// si la partida guardada antes era mejor, el ranking se queda con aquella
	const anteriorMejor = $derived(
		!!mejorPuntaje && esMejor(mejorPuntaje, { puntos: Math.max(0, puntos), tiempo: Math.max(1000, Math.round(tiempo)) })
	);
</script>

<section class="resultados" in:fade={{ duration: 250 }}>
	<p class="etiqueta">Partida terminada · {ranking}</p>
	<p class="total">{puntos}<span>pts</span></p>
	<p class="resumen">Acertaste {aciertos} de {sesion.rondas.length} juegos en <strong>{formatearTiempo(tiempo)}</strong></p>

	<ul class="lista lista-filas">
		{#each sesion.rondas as ronda, i (ronda.juego.id)}
			<li style="--i: {i}">
				<Portada juego={ronda.juego} mini />
				<span class="nombre">{ronda.juego.nombre}</span>
				<span class="año">{ronda.juego.año}</span>
				<span class="pts" class:fallado={ronda.puntos <= 0}>
					{ronda.puntos > 0 ? `+${ronda.puntos}` : ronda.puntos}
				</span>
			</li>
		{/each}
	</ul>

	{#if sesion.guardada}
		<p class="guardado">
			{#if anteriorMejor && mejorPuntaje}
				Tu mejor partida en {ranking} sigue siendo {mejorPuntaje.puntos} pts en {formatearTiempo(mejorPuntaje.tiempo)}.
			{:else}
				Guardado en el ranking {ranking}.
			{/if}
			<button class="btn-link" onclick={onVerRanking}>Ver leaderboard</button>
		</p>
	{:else if nombre && !cambiandoNombre}
		<div class="guardar">
			<button class="btn-secundario" onclick={onGuardar} disabled={estadoGuardado === 'guardando'}>
				{estadoGuardado === 'guardando' ? 'Guardando…' : `Guardar en el ranking como ${nombre}`}
			</button>
			<button class="btn-link" onclick={() => (cambiandoNombre = true)}>Cambiar nombre</button>
			{#if estadoGuardado === 'error'}
				<p class="error-form">No se pudo guardar. Revisá tu conexión y probá de nuevo.</p>
			{/if}
		</div>
	{:else}
		<!-- la primera vez elige su nombre unico y ahi mismo se guarda la partida -->
		<FormNombre
			actual={nombre}
			texto={nombre ? 'Cambiar' : 'Guardar'}
			onGuardar={async (n) => {
				await onPonerNombre(n);
				cambiandoNombre = false;
				onGuardar();
			}}
		/>
	{/if}

	<button class="btn-primario" onclick={onNuevaPartida}>Nueva partida</button>
</section>
