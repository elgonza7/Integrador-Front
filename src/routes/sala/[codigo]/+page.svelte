<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/online.css';
	import { onMount } from 'svelte';
	import { fade, scale } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { codigoDeLaUrl } from '#lib/utilidades/codigoUrl.js';
	import { SalaOnline } from '#lib/juego/sala.svelte.js';
	import { historialCon } from '#lib/utilidades/rivales.js';
	import { nombrePlataforma } from '#lib/utilidades/formato.js';
	import JuegoCard from '#lib/componentes/JuegoCard.svelte';
	import LineaTemporal from '#lib/componentes/LineaTemporal.svelte';
	import FormNombre from '#lib/componentes/base/FormNombre.svelte';
	import SalaEspera from '#lib/componentes/online/SalaEspera.svelte';
	import MarcadorOnline from '#lib/componentes/online/MarcadorOnline.svelte';
	import ResultadoOnline from '#lib/componentes/online/ResultadoOnline.svelte';
	import EsperaLarga from '#lib/componentes/online/EsperaLarga.svelte';
	import { INTENTOS_NORMAL, JUEGOS_POR_RONDA } from '#lib/juego/constants.js';

	const sala = new SalaOnline();
	// cuando se crea la sala cambio /sala/nueva por /sala/CODIGO, asi el link se puede compartir
	/** @param {string} codigo */
	// si se abrio directo desde un link, el router a veces todavia no esta listo y goto falla:
	// en ese caso cambio la direccion a mano (es la misma pagina, no hace falta navegar)
	const alCrear = (codigo) =>
		Promise.resolve()
			.then(() => goto(`/sala/${codigo}`, { replaceState: true }))
			.catch(() => history.replaceState(history.state, '', `/sala/${codigo}`));

	onMount(() => {
		sala.iniciar(codigoDeLaUrl(), alCrear);
		return () => sala.cerrar();
	});

	const ronda = $derived(sala.juegoActual);
	const ultimoError = $derived.by(() => {
		if (!ronda || ronda.estado !== 'jugando') return null;
		const errados = ronda.intentos.filter((a) => a !== ronda.juego.año);
		return errados.at(-1) ?? null;
	});

	// las rondas cerradas vistas desde mi lado
	const rondasMias = $derived(
		sala.resumen.rondas.map((r, i) => ({
			mios: sala.soyHost ? r.puntosHost : r.puntosInvitado,
			suyos: sala.soyHost ? r.puntosInvitado : r.puntosHost,
			miTiempo: sala.soyHost ? r.tiempoHost : r.tiempoInvitado,
			suTiempo: sala.soyHost ? r.tiempoInvitado : r.tiempoHost,
			gane: r.ganador === 'empate' ? null : r.ganador === sala.yo,
			// los 3 juegos de la ronda con lo que hizo cada uno
			juegos: (sala.sala?.juegos ?? []).slice(i * JUEGOS_POR_RONDA, (i + 1) * JUEGOS_POR_RONDA).map((juego, k) => ({
				juego,
				mio: sala.misResultados[i * JUEGOS_POR_RONDA + k],
				suyo: sala.susResultados[i * JUEGOS_POR_RONDA + k]
			}))
		}))
	);
	// el juego actual dentro de la ronda (1, 2 o 3)
	const misJugados = $derived(sala.indice - sala.rondaActual * JUEGOS_POR_RONDA);
</script>

<div class="app" class:jugando={sala.pantalla === 'jugando' && !!ronda}>
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			{#if sala.plataformaRonda}<span class="badge plataforma">{nombrePlataforma(sala.plataformaRonda)}</span>{/if}
			<span class="badge">Online</span>
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	{#if sala.conexion === 'cargando'}
		<div class="cargando"><span class="spinner"></span>Conectando…</div>
	{:else if sala.conexion === 'sin-nombre'}
		<section class="aviso-online">
			<h2>Antes de jugar, elegí tu nombre</h2>
			<p>Es el que va a ver tu rival.</p>
			<FormNombre actual={null} texto="Entrar" onGuardar={(n) => sala.ponerNombre(n, alCrear)} />
		</section>
	{:else if sala.conexion !== 'listo'}
		<section class="aviso-online">
			<h2>
				{sala.conexion === 'no-existe'
					? 'Esa sala no existe'
					: sala.conexion === 'llena'
						? 'La sala ya está llena'
						: 'No se pudo conectar'}
			</h2>
			<p>
				{sala.conexion === 'error'
					? 'Revisá tu conexión y probá de nuevo.'
					: 'Pedile a tu rival un código nuevo o creá tu propia sala.'}
			</p>
			<a class="btn-primario" href="/">Volver al inicio</a>
		</section>
	{:else if sala.pantalla === 'espera' && sala.sala}
		<SalaEspera
			codigo={sala.codigo}
			soyHost={sala.soyHost}
			hostNombre={sala.sala.hostNombre}
			rivalNombre={sala.rivalNombre}
			plataforma={sala.sala.plataforma}
			historial={sala.historial}
			onElegir={(p) => sala.elegirPlataforma(p)}
		/>
	{:else}
		{#if sala.pantalla === 'jugando' || sala.pantalla === 'esperando-rival'}
		<MarcadorOnline
			yo={sala.nombre ?? 'Vos'}
			rival={sala.rivalNombre ?? 'Rival'}
			misGanadas={sala.misGanadas}
			susGanadas={sala.susGanadas}
			ronda={sala.rondaActual}
			plataforma={sala.plataformaRonda}
			misPuntos={sala.misPuntosRonda}
			{misJugados}
			rivalPuntos={sala.progresoRival.puntos}
			rivalJugados={sala.progresoRival.jugados}
		/>
		{/if}

		{#if sala.pantalla === 'jugando' && ronda}
			<!-- al arrancar cada ronda, cartel grande con la plataforma -->
			{#key sala.rondaActual}
				{#if sala.plataformaRonda}
					<div class="intro-ronda" aria-live="polite">
						<small>Ronda {sala.rondaActual + 1}</small>
						<strong>{nombrePlataforma(sala.plataformaRonda)}</strong>
					</div>
				{/if}
			{/key}
			<main class="tablero solo">
				<section class="centro">
					{#key ronda.juego.id}
						<JuegoCard
							juego={ronda.juego}
							estado={ronda.estado}
							puntos={ronda.puntos}
							fallos={ronda.intentos.filter((a) => a !== ronda.juego.año).length}
						>
							<div class="info-ronda">
								{#if ronda.estado === 'jugando'}
									<div class="fila-intento">
										<p class="intento">Juego {misJugados + 1} de {JUEGOS_POR_RONDA} · Intento {ronda.intentos.length + 1} de {INTENTOS_NORMAL}</p>
										<p class="temporizador" class:urgente={sala.tiempoRestante !== null && sala.tiempoRestante <= 3}>⏱ {sala.tiempoRestante ?? 10}s</p>
									</div>
								{/if}
							</div>
						</JuegoCard>
					{/key}

					<div class="estado" aria-live="polite">
						{#if ronda.estado === 'jugando'}
							{#if ultimoError !== null}
								{#key ultimoError}
									<div class="incorrecto">
										<span class="cruz" aria-hidden="true">✗</span>
										<span class="texto-incorrecto">Incorrecto</span>
										<span class="no-es">no es <strong>{ultimoError}</strong></span>
									</div>
								{/key}
							{/if}
						{:else}
							<p class="veredicto" class:ok={ronda.estado === 'acertado'} in:scale={{ start: 0.7, duration: 300 }}>
								{ronda.estado === 'acertado' ? `¡Correcto! +${ronda.puntos} pts` : `Era ${ronda.juego.año}`}
							</p>
							<button class="btn-primario" in:fade={{ delay: 150, duration: 200 }} onclick={() => sala.siguiente()}>
								Siguiente →{#if sala.avanceEn !== null}<span class="cuenta"> ({sala.avanceEn})</span>{/if}
							</button>
						{/if}
					</div>
				</section>
			</main>

			{#key ronda.juego.id}
				<LineaTemporal {ronda} onElegir={(año) => sala.elegir(año)} />
			{/key}
		{:else if sala.pantalla === 'esperando-rival'}
			<section class="aviso-online" in:fade>
				<span class="spinner grande"></span>
				<h2>Terminaste la ronda {sala.rondaActual + 1}</h2>
				<p>Esperando a que {sala.rivalNombre} termine… va {sala.progresoRival.jugados} de {JUEGOS_POR_RONDA}.</p>
				<EsperaLarga texto="¿Tu rival se fue? Si no vuelve, podés salir." boton="Volver al inicio" />
			</section>
		{:else if sala.pantalla === 'resultado-ronda'}
			{#key sala.rondasVistas}
				<ResultadoOnline
					final={false}
					yo={sala.nombre ?? 'Vos'}
					rival={sala.rivalNombre ?? 'Rival'}
					rondas={rondasMias.slice(0, sala.rondasVistas + 1)}
					misGanadas={rondasMias.slice(0, sala.rondasVistas + 1).filter((r) => r.gane === true).length}
					susGanadas={rondasMias.slice(0, sala.rondasVistas + 1).filter((r) => r.gane === false).length}
					onSeguir={() => sala.verSiguienteRonda()}
				/>
			{/key}
		{:else if sala.pantalla === 'final'}
			<ResultadoOnline
				final={true}
				yo={sala.nombre ?? 'Vos'}
				rival={sala.rivalNombre ?? 'Rival'}
				rondas={rondasMias}
				misGanadas={sala.misGanadas}
				susGanadas={sala.susGanadas}
				historial={sala.rivalUid ? historialCon(sala.rivalUid) : null}
				quieroRevancha={sala.quieroRevancha}
				quiereRevancha={sala.quiereRevancha}
				errorRevancha={sala.errorRevancha}
				onRevancha={() => sala.pedirRevancha()}
				onSeguir={() => {}}
			/>
		{:else}
			<div class="cargando"><span class="spinner"></span>Preparando los juegos…</div>
		{/if}
	{/if}
</div>
