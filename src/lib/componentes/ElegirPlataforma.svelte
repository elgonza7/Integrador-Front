<script>
	import './estilos/elegir-plataforma.css';
	import { PLATAFORMAS } from '#lib/juego/constants.js';
	import { goto } from '$app/navigation';
	import { codigoValido, LARGO_CODIGO } from '#lib/servicios/salas.js';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/** @typedef {import('#lib/juego/constants.js').Modo} Modo */

	/**
	 * @type {{
	 *   hardcore: boolean,
	 *   ultima: Modo | null,
	 *   onElegir: (plataforma: Modo) => void
	 * }}
	 */
	let { hardcore, ultima, onElegir } = $props();

	// las 4 plataformas, "al azar" (juegos de todas) y "retro" (los de antes del 2000)
	/** @type {{ id: Modo, nombre: string }[]} */
	const opciones = [...PLATAFORMAS, { id: 'azar', nombre: 'Al azar' }, { id: 'retro', nombre: 'Retro' }];

	// online: unirse con el codigo que te pasaron (1v1 o torneo)
	let codigo = $state('');
	let codigoTorneo = $state('');
	let errorCodigo = $state('');

	/** @param {SubmitEvent} e @param {string} valor @param {'sala' | 'torneo'} a */
	function unirse(e, valor, a) {
		e.preventDefault();
		const limpio = valor.trim().toUpperCase();
		if (!codigoValido(limpio)) {
			errorCodigo = 'El código son ' + LARGO_CODIGO + ' letras o números.';
			return;
		}
		goto(`/${a}/${limpio}`);
	}
</script>

<section class="elegir-plataforma">
	<h2>Elegí una plataforma</h2>
	<p class="ayuda-plataforma">
		Tu puntaje va al ranking <strong>{hardcore ? 'Hardcore' : 'Normal'}</strong> de la que elijas.
	</p>

	<div class="opciones">
		{#each opciones as p, i (p.id)}
			<button class="opcion-plataforma {p.id}" class:ultima={p.id === ultima} style="--i: {i}" data-sin-click onclick={() => { sonido.elegir(); onElegir(p.id); }}>
				<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
					{#if p.id === 'pc'}
						<!-- monitor -->
						<rect x="6" y="9" width="36" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2.5" />
						<path d="M19 39h10M24 33v6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
					{:else if p.id === 'nintendo'}
						<!-- consola portatil con los dos controles a los costados -->
						<rect x="4" y="12" width="9" height="24" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.5" />
						<rect x="35" y="12" width="9" height="24" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.5" />
						<rect x="13" y="13" width="22" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.5" />
						<circle cx="8.5" cy="19" r="1.8" fill="currentColor" />
						<circle cx="39.5" cy="29" r="1.8" fill="currentColor" />
					{:else if p.id === 'azar'}
						<!-- dado -->
						<rect x="9" y="9" width="30" height="30" rx="6" fill="none" stroke="currentColor" stroke-width="2.5" />
						<circle cx="17" cy="17" r="2.2" fill="currentColor" />
						<circle cx="24" cy="24" r="2.2" fill="currentColor" />
						<circle cx="31" cy="31" r="2.2" fill="currentColor" />
					{:else if p.id === 'retro'}
						<!-- cartucho viejo -->
						<path d="M10 8h28v24l-4 4v4H14v-4l-4-4Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" />
						<rect x="16" y="13" width="16" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.5" />
						<path d="M18 36v4M22 36v4M26 36v4M30 36v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
					{:else}
						<!-- joystick -->
						<path
							d="M14 16h20a8 8 0 0 1 7.8 6.2l2 9.3a4.5 4.5 0 0 1-8 3.4L32 31H16l-3.8 3.9a4.5 4.5 0 0 1-8-3.4l2-9.3A8 8 0 0 1 14 16Z"
							fill="none"
							stroke="currentColor"
							stroke-width="2.5"
							stroke-linejoin="round"
						/>
						<path d="M15 21v6M12 24h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
						<circle cx="32" cy="22" r="1.8" fill="currentColor" />
						<circle cx="35.5" cy="26" r="1.8" fill="currentColor" />
					{/if}
				</svg>
				<span class="nombre-plataforma">{p.nombre}</span>
				{#if p.id === ultima}<span class="etiqueta-ultima">la última</span>{/if}
			</button>
		{/each}
	</div>

	<!-- abajo, una lista con los otros modos separados por una linea -->
	<ul class="lista-modos">
		<li class="fila-modo" style="--i: 5">
			<strong class="nombre-modo">Online 1 vs 1</strong>
			<div class="acciones-modo">
				<a class="btn-primario crear" href="/sala/nueva">Crear partida</a>
				<form class="unirse" onsubmit={(e) => unirse(e, codigo, 'sala')}>
					<input
						class="input"
						bind:value={codigo}
						oninput={() => (errorCodigo = '')}
						maxlength={LARGO_CODIGO}
						placeholder="Código"
						aria-label="Código de la sala 1 vs 1"
						autocomplete="off"
					/>
					<button class="btn-secundario" type="submit">Unirse</button>
				</form>
			</div>
		</li>
		<li class="fila-modo" style="--i: 6">
			<strong class="nombre-modo">Torneo <small>3 a 5 amigos</small></strong>
			<div class="acciones-modo">
				<a class="btn-primario crear" href="/torneo/nuevo">Armar torneo</a>
				<form class="unirse" onsubmit={(e) => unirse(e, codigoTorneo, 'torneo')}>
					<input
						class="input"
						bind:value={codigoTorneo}
						oninput={() => (errorCodigo = '')}
						maxlength={LARGO_CODIGO}
						placeholder="Código"
						aria-label="Código del torneo"
						autocomplete="off"
					/>
					<button class="btn-secundario" type="submit">Unirse</button>
				</form>
			</div>
		</li>
		<li class="fila-modo" style="--i: 7">
			<strong class="nombre-modo">Elegí tu favorito</strong>
			<div class="acciones-modo">
				<a class="btn-primario crear" href="/favoritos">Votar</a>
				<a class="btn-secundario crear" href="/favoritos/tops">Ver tops</a>
			</div>
		</li>
		<li class="fila-modo" style="--i: 8">
			<strong class="nombre-modo">Minijuegos</strong>
			<div class="acciones-modo">
				<a class="btn-primario crear" href="/cual-primero">¿Cuál salió primero?</a>
				<a class="btn-secundario crear" href="/linea-de-tiempo">Línea de tiempo</a>
			</div>
		</li>
	</ul>
	{#if errorCodigo}<p class="error-form" role="alert">{errorCodigo}</p>{/if}
</section>
