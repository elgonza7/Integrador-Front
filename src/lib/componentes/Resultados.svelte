<script>
	import './estilos/resultados.css';
	import { fade } from 'svelte/transition';
	import Portada from './base/Portada.svelte';
	import FormNombre from './base/FormNombre.svelte';
	import { formatearTiempo, nombrePlataforma } from '#lib/utilidades/formato.js';
	import { esMejor, TIEMPO_MINIMO } from '#lib/servicios/ranking.js';
	import { onMount } from 'svelte';
	import Confetti from './base/Confetti.svelte';
	import { leer, guardar } from '#lib/utilidades/storage.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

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
	 *   onJugarDeNuevo: () => void,
	 *   onInicio: () => void,
	 *   onVerRanking: () => void
	 * }}
	 */
	let { sesion, puntos, tiempo, nombre, estadoGuardado, mejorPuntaje, onPonerNombre, onGuardar, onJugarDeNuevo, onInicio, onVerRanking } = $props();

	let cambiandoNombre = $state(false);

	// record de este navegador por ranking (plataforma + modo). si lo supera, festejo
	/** @type {number | null} */
	let recordAnterior = $state(null);
	let nuevoRecord = $state(false);
	onMount(() => {
		const clave = 'record:' + sesion.plataforma + '-' + (sesion.hardcore ? 'hardcore' : 'normal');
		const anterior = leer(clave, /** @type {number | null} */ (null));
		recordAnterior = anterior;
		// al recargar los puntos son iguales al record guardado, asi que no festeja de nuevo
		if (puntos > 0 && (anterior === null || puntos > anterior)) {
			guardar(clave, puntos);
			nuevoRecord = true;
			sonido.record();
			return;
		}
		// sin record: si acerto la mitad o mas es que le fue bien
		const bien = sesion.rondas.filter((r) => r.estado === 'acertado').length * 2 >= sesion.rondas.length;
		if (bien) sonido.ganar();
		else sonido.perder();
	});
	const aciertos = $derived(sesion.rondas.filter((r) => r.estado === 'acertado').length);
	const ranking = $derived(`${nombrePlataforma(sesion.plataforma)} ${sesion.hardcore ? 'Hardcore' : 'Normal'}`);
	// si la partida guardada antes era mejor, el ranking se queda con aquella
	const anteriorMejor = $derived(
		!!mejorPuntaje && esMejor(mejorPuntaje, { puntos: Math.max(0, puntos), tiempo: Math.max(TIEMPO_MINIMO, Math.round(tiempo)) })
	);
</script>

<section class="resultados" in:fade={{ duration: 250 }}>
	{#if nuevoRecord}
		<p class="nuevo-record">🏆 ¡Nuevo récord!{#if recordAnterior !== null}<span>antes: {recordAnterior} pts</span>{/if}</p>
		<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={260} fuerza={1.5} />
	{/if}
	<p class="etiqueta">Partida terminada · {ranking}</p>
	<p class="total" class:record={nuevoRecord}>{puntos}<span>pts</span></p>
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

	<!-- otra partida de la misma plataforma, o volver a elegir -->
	<button class="btn-primario" onclick={onJugarDeNuevo}>Jugar de nuevo</button>
	<button class="btn-link" onclick={onInicio}>Volver al inicio</button>
</section>
