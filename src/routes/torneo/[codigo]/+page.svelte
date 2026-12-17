<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/online.css';
	import '#lib/componentes/estilos/elegir-plataforma.css';
	import '#lib/componentes/estilos/torneo.css';
	import { onMount } from 'svelte';
	import { fade, scale } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { codigoDeLaUrl } from '#lib/utilidades/codigoUrl.js';
	import { TorneoOnline, PLATAFORMAS_TORNEO, RONDAS_TORNEO, SEGUNDOS_TURNO, EMOJIS } from '#lib/juego/torneo.svelte.js';
	import { MIN_JUGADORES, MAX_JUGADORES } from '#lib/servicios/torneos.js';
	import { PLATAFORMAS, INTENTOS_NORMAL } from '#lib/juego/constants.js';
	import { nombrePlataforma } from '#lib/utilidades/formato.js';
	import { formatearTiempo } from '#lib/utilidades/formato.js';
	import JuegoCard from '#lib/componentes/JuegoCard.svelte';
	import LineaTemporal from '#lib/componentes/LineaTemporal.svelte';
	import FormNombre from '#lib/componentes/base/FormNombre.svelte';
	import Confetti from '#lib/componentes/base/Confetti.svelte';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	const torneo = new TorneoOnline();
	/** @param {string} codigo */
	// si se abrio directo desde un link, el router a veces todavia no esta listo y goto falla:
	// en ese caso cambio la direccion a mano (es la misma pagina, no hace falta navegar)
	const alCrear = (codigo) =>
		Promise.resolve()
			.then(() => goto(`/torneo/${codigo}`, { replaceState: true }))
			.catch(() => history.replaceState(history.state, '', `/torneo/${codigo}`));

	onMount(() => {
		torneo.iniciar(codigoDeLaUrl(), alCrear);
		return () => torneo.cerrar();
	});

	const ronda = $derived(torneo.rondaVista);
	const ultimoError = $derived.by(() => {
		if (!ronda || ronda.estado !== 'jugando') return null;
		return ronda.intentos.filter((a) => a !== ronda.juego.año).at(-1) ?? null;
	});
	const jugando = $derived(torneo.pantalla === 'turnos' && torneo.fase !== 'intro' && !!ronda);
	const link = $derived(`${location.origin}/torneo/${torneo.codigo}`);
	const nombreHost = $derived(torneo.torneo ? (torneo.torneo.jugadores[torneo.torneo.host]?.nombre ?? '') : '');
	const gane = $derived(torneo.pantalla === 'final' && torneo.posiciones[0]?.soyYo);

	// cuando termina el torneo suena una sola vez: ganaste o no
	let sonoFinal = false;
	$effect(() => {
		if (torneo.pantalla !== 'final') sonoFinal = false;
		if (torneo.pantalla !== 'final' || sonoFinal) return;
		sonoFinal = true;
		if (gane) sonido.ganar();
		else sonido.perder();
	});
	const medallas = ['🥇', '🥈', '🥉'];

	let copiado = $state(false);
	async function copiar() {
		try {
			await navigator.clipboard.writeText(link);
			copiado = true;
			setTimeout(() => (copiado = false), 1500);
		} catch {
			prompt('Copialo de acá:', link);
		}
	}
	const puedeCompartir = typeof navigator !== 'undefined' && !!navigator.share;
	function compartir() {
		navigator.share({ title: '¿En qué año?', text: `Sumate al torneo. Código: ${torneo.codigo}`, url: link }).catch(() => {});
	}
</script>

<div class="app" class:jugando>
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			{#if torneo.pantalla === 'turnos' && torneo.juegoTurno?.plataforma}<span class="badge plataforma">{nombrePlataforma(torneo.juegoTurno.plataforma)}</span>{/if}
			<span class="badge">Torneo</span>
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	{#if torneo.conexion === 'cargando'}
		<div class="cargando"><span class="spinner"></span>Conectando…</div>
	{:else if torneo.conexion === 'sin-nombre'}
		<section class="aviso-online">
			<h2>Antes de jugar, elegí tu nombre</h2>
			<p>Es el que van a ver los demás en la tabla.</p>
			<FormNombre actual={null} texto="Entrar" onGuardar={(n) => torneo.ponerNombre(n, alCrear)} />
		</section>
	{:else if torneo.conexion !== 'listo'}
		<section class="aviso-online">
			<h2>
				{torneo.conexion === 'no-existe'
					? 'Ese torneo no existe'
					: torneo.conexion === 'lleno'
						? 'El torneo ya está lleno'
						: torneo.conexion === 'empezado'
							? 'El torneo ya empezó'
							: 'No se pudo conectar'}
			</h2>
			<p>
				{torneo.conexion === 'error'
					? 'Revisá tu conexión y probá de nuevo.'
					: 'Pedile a tus amigos un código nuevo o armá tu propio torneo.'}
			</p>
			<a class="btn-primario" href="/">Volver al inicio</a>
		</section>
	{:else if torneo.pantalla === 'espera' && torneo.torneo}
		<!-- sala de espera: el codigo, quienes entraron y (el host) la plataforma -->
		<section class="sala-espera torneo-espera">
			<p class="etiqueta-online">Torneo · de {MIN_JUGADORES} a {MAX_JUGADORES} jugadores</p>
			{#if torneo.soyHost}
				<h2>Pasales este código a tus amigos</h2>
			{:else}
				<h2>Estás en el torneo de <span class="naranja">{nombreHost}</span></h2>
			{/if}
			<button class="codigo-grande" onclick={copiar} title="Copiar link">
				{#each torneo.codigo as letra, i (i)}<span style="--i: {i}">{letra}</span>{/each}
			</button>
			<div class="link-sala">
				<input class="input" readonly value={link} aria-label="Link del torneo" onfocus={(e) => e.currentTarget.select()} />
				<button class="btn-secundario" onclick={copiar}>{copiado ? '¡Copiado!' : 'Copiar link'}</button>
				{#if puedeCompartir}<button class="btn-secundario" onclick={compartir}>Compartir</button>{/if}
			</div>

			<ol class="lugares">
				{#each Array(MAX_JUGADORES) as _, i (i)}
					{@const p = torneo.posiciones[i]}
					<li class:lleno={!!p} style="--i: {i}">
						{#if p}
							<span class="punto-ok">✓</span><strong>{p.nombre}</strong>
							{#if p.uid === torneo.torneo.host}<small>arma el torneo</small>{:else if p.soyYo}<small>vos</small>{/if}
						{:else}
							<span class="vacio">{i < MIN_JUGADORES ? 'Esperando…' : 'Lugar libre'}</span>
						{/if}
					</li>
				{/each}
			</ol>

			{#if torneo.soyHost}
				<h3>Elegí {PLATAFORMAS_TORNEO} plataformas <small>(se juegan en ese orden)</small></h3>
				<div class="opciones mini-opciones">
					{#each PLATAFORMAS as p, i (p.id)}
						{@const orden = torneo.elegidas.indexOf(p.id)}
						<button
							class="opcion-plataforma {p.id}"
							class:elegida={orden >= 0}
							style="--i: {i}"
							onclick={() => torneo.elegirPlataforma(p.id)}
						>
							<span class="nombre-plataforma">{p.nombre}</span>
							{#if orden >= 0}<span class="etiqueta-ultima">{['Primera', 'Segunda', 'Tercera'][orden]} elegida</span>{/if}
						</button>
					{/each}
				</div>
				<button class="btn-primario empezar-torneo" disabled={!torneo.puedeEmpezar} onclick={() => torneo.empezar()}>
					Empezar torneo
				</button>
				<p class="ayuda-arranque">
					{#if torneo.cantidad < MIN_JUGADORES}Faltan {MIN_JUGADORES - torneo.cantidad} para poder empezar.
					{:else if torneo.elegidas.length < PLATAFORMAS_TORNEO}Elegí {PLATAFORMAS_TORNEO - torneo.elegidas.length} {PLATAFORMAS_TORNEO - torneo.elegidas.length === 1 ? 'plataforma más' : 'plataformas más'} y arrancan.
					{:else}{RONDAS_TORNEO} rondas por turnos: cada uno responde su juego y los demás miran. Gana el que más puntos haga.{/if}
				</p>
				{#if torneo.error}<p class="error-form" role="alert">{torneo.error}</p>{/if}
			{:else}
				<div class="estado-rival listo">
					<span class="spinner"></span> Esperando que {nombreHost} arranque el torneo…
				</div>
				{#if torneo.elegidas.length > 0}
					<p class="ayuda-arranque">Plataformas: {torneo.elegidas.map(nombrePlataforma).join(' → ')}</p>
				{/if}
			{/if}
		</section>
	{:else if torneo.pantalla === 'turnos' && torneo.turnoMostrado >= 0 && ronda}
		<!-- tabla chiquita arriba: el que esta jugando resaltado -->
		<ol class="mini-tabla">
			{#each torneo.posiciones as p, i (p.uid)}
				<li class:yo={p.soyYo} class:de-turno={p.uid === torneo.uidTurno}>
					<span class="pos">{i + 1}</span>
					<span class="quien">{p.nombre}</span>
					<span class="pts">{p.puntos}</span>
				</li>
			{/each}
		</ol>

		{#if torneo.fase === 'intro'}
			<!-- "turno de" grande en el medio, despues se achica y se va arriba a la izquierda -->
			{#key torneo.turnoMostrado}
				<div class="cartel-turno" class:mio={torneo.esMiTurno}>
					<small>Ronda {torneo.rondaTurno + 1} de {RONDAS_TORNEO}{#if torneo.juegoTurno?.plataforma} · {nombrePlataforma(torneo.juegoTurno.plataforma)}{/if}</small>
					<strong>{torneo.esMiTurno ? '¡Te toca!' : `Turno de ${torneo.nombreTurno}`}</strong>
				</div>
			{/key}
		{:else}
			<div class="fila-turno">
				<span class="turno-esquina" class:mio={torneo.esMiTurno}>
					{#if torneo.esMiTurno}<strong>Tu turno</strong>{:else}Turno de <strong>{torneo.nombreTurno}</strong>{/if}
				</span>
				{#if torneo.fase === 'jugando'}
					<span class="temporizador" class:urgente={torneo.tiempoRestante !== null && torneo.tiempoRestante <= 4}>⏱ {torneo.tiempoRestante ?? SEGUNDOS_TURNO}s</span>
				{/if}
			</div>
			<main class="tablero solo">
				<section class="centro">
					{#key torneo.turnoMostrado}
						<div class="aparece-juego">
							<JuegoCard
								juego={ronda.juego}
								estado={ronda.estado}
								puntos={ronda.puntos}
								fallos={ronda.intentos.filter((a) => a !== ronda.juego.año).length}
							>
								<div class="info-ronda">
									{#if ronda.estado === 'jugando'}
										<p class="intento">
											{torneo.esMiTurno ? 'Intento' : `${torneo.nombreTurno} va por el intento`} {ronda.intentos.length + 1} de {INTENTOS_NORMAL}
										</p>
									{/if}
								</div>
							</JuegoCard>
						</div>
					{/key}

					<div class="estado" aria-live="polite">
						{#if torneo.fase === 'revelado'}
							<p class="veredicto" class:ok={ronda.estado === 'acertado'} in:scale={{ start: 0.7, duration: 300 }}>
								{#if torneo.resultadoTurno && !torneo.resultadoTurno.res}{torneo.nombreTurno} no respondió · era {ronda.juego.año}
								{:else if ronda.estado === 'acertado'}{torneo.esMiTurno ? '¡Correcto!' : `¡${torneo.nombreTurno} acertó!`} +{ronda.puntos} pts
								{:else}{torneo.esMiTurno ? 'Uh, no' : `${torneo.nombreTurno} no la sacó`} · era {ronda.juego.año}{/if}
							</p>
						{:else if ultimoError !== null}
							{#key ultimoError}
								<div class="incorrecto">
									<span class="cruz" aria-hidden="true">✗</span>
									<span class="texto-incorrecto">Incorrecto</span>
									<span class="no-es">no es <strong>{ultimoError}</strong></span>
								</div>
							{/key}
						{:else if !torneo.esMiTurno}
							<p class="mirando-texto">Mirá cómo responde {torneo.nombreTurno} 👀</p>
						{/if}
					</div>
				</section>
			</main>
			{#key torneo.turnoMostrado}
				<!-- los que miran ven la linea pero no la pueden tocar -->
				<div class="linea-turno" class:mirando={!torneo.esMiTurno}>
					<LineaTemporal {ronda} onElegir={(año) => torneo.elegir(año)} />
				</div>
			{/key}
		{/if}

		<!-- los emojis que tiran los que miran, suben por el costado -->
		<div class="emojis-volando" aria-hidden="true">
			{#each torneo.volando as e (e.id)}<span class:mio={e.mio} style="--x: {e.x}px">{e.emoji}</span>{/each}
		</div>
		{#if !torneo.esMiTurno}
			<div class="barra-emojis" role="group" aria-label="Mandar emojis">
				{#each EMOJIS as e (e)}
					<button data-sin-click aria-label="Mandar {e}" onclick={() => torneo.reaccionar(e)}>{e}</button>
				{/each}
			</div>
		{/if}
	{:else if torneo.pantalla === 'final'}
		<section class="resultado-torneo" in:fade>
			<p class="etiqueta-online">Torneo terminado</p>
				<h2>{gane ? '¡Ganaste el torneo! 🏆' : `Ganó ${torneo.posiciones[0]?.nombre}`}</h2>
				<!-- podio: el 2do a la izquierda, el 1ro al medio y el 3ro a la derecha -->
				<div class="podio">
					{#each [1, 0, 2] as lugar (lugar)}
						{@const p = torneo.posiciones[lugar]}
						{#if p}
							<div class="escalon lugar-{lugar + 1}" class:yo={p.soyYo} style="--i: {lugar}">
								<span class="medalla">{medallas[lugar]}</span>
								<strong>{p.nombre}</strong>
								<span class="pts">{p.puntos} pts</span>
								<div class="bloque">{lugar + 1}</div>
							</div>
						{/if}
					{/each}
				</div>

			<ol class="tabla-torneo">
				{#each torneo.posiciones as p, i (p.uid)}
					<li class:yo={p.soyYo}>
						<span class="pos">{i + 1}</span>
						<span class="quien">{p.nombre}{p.soyYo ? ' (vos)' : ''}</span>
						<span class="tiempo">{formatearTiempo(p.tiempo)}</span>
						<span class="pts">{p.puntos} pts</span>
					</li>
				{/each}
			</ol>

			{#if torneo.soyHost}
				<button class="btn-primario" onclick={() => torneo.otroTorneo()}>Jugar otro torneo</button>
			{:else}
				<p class="ayuda-arranque">Si {nombreHost} arma otro torneo, entrás solo.</p>
			{/if}
			{#if torneo.error}<p class="error-form" role="alert">{torneo.error}</p>{/if}
		</section>
		{#if gane}<Confetti x={innerWidth / 2} y={innerHeight * 0.3} cantidad={180} fuerza={1.2} />{/if}
	{:else}
		<div class="cargando"><span class="spinner"></span>Preparando los juegos…</div>
	{/if}
</div>
