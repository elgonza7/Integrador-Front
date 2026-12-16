<script>
	import '#lib/componentes/estilos/pagina.css';
	import { onMount } from 'svelte';
	import { fade, fly, scale } from 'svelte/transition';
	import { juego } from '#lib/juego/juego.svelte.js';
	import Header from '#lib/componentes/Header.svelte';
	import JuegoCard from '#lib/componentes/JuegoCard.svelte';
	import Semaforo from '#lib/componentes/Semaforo.svelte';
	import LineaTemporal from '#lib/componentes/LineaTemporal.svelte';
	import Resultados from '#lib/componentes/Resultados.svelte';
	import Modal from '#lib/componentes/Modal.svelte';
	import Leaderboard from '#lib/componentes/Leaderboard.svelte';
	import PublicidadCelu from '#lib/componentes/PublicidadCelu.svelte';
	import IntroJuego from '#lib/componentes/IntroJuego.svelte';
	import Configuracion from '#lib/componentes/Configuracion.svelte';
	import ElegirPlataforma from '#lib/componentes/ElegirPlataforma.svelte';
	import { leer } from '#lib/utilidades/storage.js';

	let verRanking = $state(false);
	let verConfig = $state(false);

	onMount(() => {
		juego.iniciar();
	});

	const esUltima = $derived(!!juego.sesion && juego.sesion.actual === juego.sesion.rondas.length - 1);
	// si estas en medio de una partida pregunto antes, porque se pierde
	function nuevaDesdeHeader() {
		const enCurso = !!juego.sesion && !juego.terminada;
		if (!enCurso || confirm('Se pierde la partida que estás jugando. ¿Empezar otra?')) juego.nuevaPartida();
	}

	// el logo: vuelve a elegir plataforma (si estaba jugando, pregunta)
	function volverAlInicio() {
		if (!juego.sesion) return;
		nuevaDesdeHeader();
	}

	const cambioPendiente = $derived(
		!!juego.sesion && !juego.terminada && juego.sesion.hardcore !== juego.hardcore
	);
</script>

<div class="app" class:jugando={!juego.cargando && !juego.terminada && !!juego.ronda}>
	<Header
		puntos={juego.puntosTotales}
		hardcore={juego.sesion?.hardcore ?? false}
		plataforma={juego.sesion?.plataforma ?? null}
		onInicio={volverAlInicio}
		onRanking={() => (verRanking = true)}
		onConfig={() => (verConfig = true)}
		onNuevaPartida={juego.sesion ? nuevaDesdeHeader : null}
	/>

	{#if juego.cargando}
		<div class="cargando"><span class="spinner"></span>Cargando juegos…</div>
	{:else if juego.eligiendoPlataforma}
		<ElegirPlataforma hardcore={juego.hardcore} ultima={leer('plataforma', null)} onElegir={(p) => juego.empezar(p)} />
	{:else if juego.sesion && juego.terminada}
		<Resultados
			sesion={juego.sesion}
			puntos={juego.puntosTotales}
			tiempo={juego.tiempoTotal}
			nombre={juego.nombre}
			estadoGuardado={juego.estadoGuardado}
			mejorPuntaje={juego.mejorPuntaje}
			onPonerNombre={(n) => juego.ponerNombre(n)}
			onGuardar={() => juego.guardarEnRanking()}
			onJugarDeNuevo={() => juego.sesion && juego.empezar(juego.sesion.plataforma)}
			onInicio={() => juego.nuevaPartida()}
			onVerRanking={() => (verRanking = true)}
		/>
	{:else if juego.sesion && juego.ronda}
		{@const ronda = juego.ronda}
		<main class="tablero">
			<section class="centro">
				{#key ronda.juego.id}
					<JuegoCard
						juego={ronda.juego}
						estado={ronda.estado}
						puntos={ronda.puntos}
						racha={juego.racha}
						fallos={ronda.intentos.filter((a) => a !== ronda.juego.año).length}
					>
						<!-- abajo del nombre: los intentos y abajo la pista -->
						<div class="info-ronda">
							{#if ronda.estado === 'jugando' && juego.sesion}
								<div class="fila-intento">
									<p class="intento">Intento {ronda.intentos.length + 1} de {juego.intentosMax}</p>
									{#if juego.sesion.hardcore}
										<p class="temporizador" class:urgente={juego.tiempoRestante !== null && juego.tiempoRestante <= 5}>
											⏱ {juego.tiempoRestante ?? 20}s
										</p>
									{/if}
								</div>
								{#if juego.costoProximaPista !== null}
									<button class="btn-pista" onclick={() => juego.pedirPista()}>
										Pedir pista <span>−{juego.costoProximaPista} pts</span>
									</button>
								{/if}
							{/if}
						</div>
					</JuegoCard>
				{/key}

				<div class="estado" aria-live="polite">
					<PublicidadCelu oculto={ronda.estado !== 'jugando' || !!juego.pistaActual || juego.ultimoError !== null} />
					{#if ronda.estado === 'jugando'}
						{#if juego.ultimoError !== null}
							{#key juego.ultimoError}
								<div class="incorrecto">
									<span class="cruz" aria-hidden="true">✗</span>
									<span class="texto-incorrecto">Incorrecto</span>
									<span class="no-es">no es <strong>{juego.ultimoError}</strong></span>
								</div>
							{/key}
						{/if}
						{#if juego.pistaActual}
							{#key juego.pistaActual.texto}
								<p class="ayuda" in:fly={{ y: 8, duration: 250 }}>
									<span class="ayuda-titulo">{juego.pistaActual.titulo}</span>
									{juego.pistaActual.texto}
								</p>
							{/key}
						{/if}
					{:else}
						<p class="veredicto" class:ok={ronda.estado === 'acertado'} in:scale={{ start: 0.7, duration: 300 }}>
							{ronda.estado === 'acertado' ? `¡Correcto! +${ronda.puntos} pts` : `Era ${ronda.juego.año}`}
						</p>
						<button class="btn-primario" in:fade={{ delay: 150, duration: 200 }} onclick={() => juego.siguiente()}>
							{esUltima ? 'Ver resultados ' : 'Siguiente juego →'}
						</button>
					{/if}
				</div>
			</section>

			<aside class="lateral">
				<Semaforo rondas={juego.sesion.rondas} actual={juego.sesion.actual} />
			</aside>
		</main>

		<!-- key para que los años vuelvan a entrar animados con cada juego -->
		{#key ronda.juego.id}
			<LineaTemporal {ronda} onElegir={(año) => juego.elegir(año)} />
		{/key}
	{/if}
</div>

<!-- primera partida: el titulo grande explica como se juega y vuela al logo -->
{#if juego.introPendiente && juego.sesion}
	<IntroJuego onFin={() => (juego.introPendiente = false)} />
{/if}

{#if verRanking}
	<Modal titulo="Leaderboard" ancho onCerrar={() => (verRanking = false)}>
		<Leaderboard
			plataformaInicial={juego.sesion?.plataforma ?? leer('plataforma', 'playstation')}
			hardcoreInicial={juego.sesion?.hardcore ?? juego.hardcore}
		/>
	</Modal>
{/if}

{#if verConfig}
	<Modal titulo="Configuración" onCerrar={() => (verConfig = false)}>
		<Configuracion
			hardcore={juego.hardcore}
			{cambioPendiente}
			nombre={juego.nombre}
			onPonerNombre={(n) => juego.ponerNombre(n)}
			onCambiar={(valor) => juego.setHardcore(valor)}
			onNuevaPartida={() => {
				juego.nuevaPartida();
				verConfig = false;
			}}
			onBorrar={() => {
				juego.borrarDatos();
				verConfig = false;
			}}
		/>
	</Modal>
{/if}
