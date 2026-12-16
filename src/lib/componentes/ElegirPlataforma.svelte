<script>
	import './estilos/elegir-plataforma.css';
	import { PLATAFORMAS } from '#lib/juego/constants.js';
	import { goto } from '$app/navigation';
	import { codigoValido, LARGO_CODIGO } from '#lib/servicios/salas.js';

	/**
	 * @type {{
	 *   hardcore: boolean,
	 *   ultima: import('#lib/juego/constants.js').Plataforma | null,
	 *   onElegir: (plataforma: import('#lib/juego/constants.js').Plataforma) => void
	 * }}
	 */
	let { hardcore, ultima, onElegir } = $props();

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
		Solo salen juegos de esa plataforma y tu puntaje va a su ranking
		<strong>{hardcore ? 'Hardcore' : 'Normal'}</strong>.
	</p>

	<div class="opciones">
		{#each PLATAFORMAS as p, i (p.id)}
			<button class="opcion-plataforma {p.id}" class:ultima={p.id === ultima} style="--i: {i}" onclick={() => onElegir(p.id)}>
				<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
					{#if p.id === 'pc'}
						<!-- monitor -->
						<rect x="6" y="9" width="36" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2.5" />
						<path d="M19 39h10M24 33v6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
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
				{#if p.id === ultima}<span class="etiqueta-ultima">la última que jugaste</span>{/if}
			</button>
		{/each}
	</div>

	<!-- abajo, lado a lado: online a la izquierda y favoritos a la derecha -->
	<div class="modos-extra">
		<div class="tarjeta-modo online" style="--i: 3">
			<h3>Online</h3>
			<div class="fila-modo">
				<div class="texto-modo">
					<strong>1 vs 1</strong>
					<small>Al mejor de 3 rondas</small>
				</div>
				<div class="acciones-online">
					<a class="btn-primario crear" href="/sala/nueva">Crear</a>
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
			</div>
			<div class="fila-modo">
				<div class="texto-modo">
					<strong>Torneo</strong>
					<small>De 3 a 5 amigos</small>
				</div>
				<div class="acciones-online">
					<a class="btn-primario crear" href="/torneo/nuevo">Armar</a>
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
			</div>
			{#if errorCodigo}<p class="error-form" role="alert">{errorCodigo}</p>{/if}
		</div>

		<!-- elegi tu favorito: votar el mejor juego de cada año -->
		<div class="tarjeta-modo favoritos-inicio" style="--i: 4">
			<h3>Elegí tu favorito</h3>
			<p class="ayuda-plataforma">8 juegos por año que cambian cada semana. Votá el tuyo y mirá qué eligió la gente.</p>
			<div class="acciones-online">
				<a class="btn-primario crear" href="/favoritos">Votar</a>
				<a class="btn-secundario crear" href="/favoritos/tops">Ver tops</a>
			</div>
		</div>
	</div>
</section>
