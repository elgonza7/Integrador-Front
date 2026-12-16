<script>
	import './estilos/header.css';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { tema } from '#lib/utilidades/tema.svelte.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';
	import { nombrePlataforma } from '#lib/utilidades/formato.js';
	/**
	 * @type {{
	 *   puntos: number,
	 *   hardcore: boolean,
	 *   plataforma: import('#lib/juego/constants.js').Modo | null,
	 *   onInicio: () => void,
	 *   onRanking: () => void,
	 *   onConfig: () => void,
 *   onNuevaPartida: (() => void) | null
	 * }}
	 */
	let { puntos, hardcore, plataforma, onInicio, onRanking, onConfig, onNuevaPartida } = $props();

	// los puntos no saltan de golpe, van contando hasta el numero nuevo
	const contador = Tween.of(() => puntos, { duration: 500, easing: cubicOut });
</script>

<header class="cabecera">
	<!-- tocar el logo siempre lleva al inicio -->
	<h1 class="logo"><button class="logo-boton" onclick={onInicio} title="Volver al inicio">¿En qué <span>año</span>?</button></h1>

	<div class="acciones">
		{#if plataforma}<span class="badge plataforma">{nombrePlataforma(plataforma)}</span>{/if}
		{#if hardcore}<span class="badge">Hardcore</span>{/if}
		<span class="puntos" aria-label="Puntos de la partida: {puntos}">{Math.round(contador.current)} pts</span>
		<button
			class="btn-icono"
			aria-label={tema.oscuro ? 'Pasar a modo claro' : 'Pasar a modo oscuro'}
			title={tema.oscuro ? 'Modo claro' : 'Modo oscuro'}
			data-sin-click
			onclick={() => tema.alternar()}
		>
			{#key tema.oscuro}
				<span class="girar">
					{#if tema.oscuro}
						<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
							<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8" />
							<path
								d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4M18.7 18.7l-1.4-1.4M6.7 6.7 5.3 5.3"
								stroke="currentColor"
								stroke-width="1.8"
								stroke-linecap="round"
							/>
						</svg>
					{:else}
						<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
							<path
								d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
								stroke-linejoin="round"
							/>
						</svg>
					{/if}
				</span>
			{/key}
		</button>
		<!-- mutear al toque, sin entrar a configuracion -->
		<button
			class="btn-icono"
			aria-label={sonido.activo ? 'Silenciar sonido' : 'Activar sonido'}
			aria-pressed={!sonido.activo}
			title={sonido.activo ? 'Silenciar' : 'Activar sonido'}
			data-sin-click
			onclick={() => sonido.alternar()}
		>
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
				<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
				{#if sonido.activo}
					<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
				{:else}
					<path d="m16 9.5 5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
				{/if}
			</svg>
		</button>
		<button class="btn-icono engranaje" aria-label="Configuración" title="Configuración" onclick={onConfig}>
			<!-- engranaje con 8 dientes, distinto al sol que es circulo con rayitas -->
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
				<path
					d="M9.3 5.1L10 2.2h4l.7 2.9.3.1 2.6-1.5 2.7 2.7-1.5 2.6.1.3 2.9.7v4l-2.9.7-.1.3 1.5 2.6-2.7 2.7-2.6-1.5-.3.1-.7 2.9h-4l-.7-2.9-.3-.1-2.6 1.5-2.7-2.7 1.5-2.6-.1-.3-2.9-.7v-4l2.9-.7.1-.3-1.5-2.6 2.7-2.7 2.6 1.5Z"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linejoin="round"
				/>
				<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6" />
			</svg>
		</button>
		<button class="btn-texto ranking" aria-label="Leaderboard" title="Leaderboard" onclick={onRanking}>
			<!-- en el celu se ve solo el trofeo porque el texto no entra -->
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
				<path
					d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4v3h-4z"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
			<span class="texto">Leaderboard</span>
		</button>
		<!-- siempre a mano mientras hay partida. en el celu queda solo la flechita -->
		{#if onNuevaPartida}
			<button class="btn-primario nueva" aria-label="Nueva partida" title="Nueva partida" onclick={onNuevaPartida}>
				<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
					<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
				<span class="texto">Nueva partida</span>
			</button>
		{/if}
	</div>
</header>
