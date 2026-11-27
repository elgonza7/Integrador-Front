<script>
	import './estilos/elegir-plataforma.css';
	import { PLATAFORMAS } from '#lib/juego/constants.js';

	/**
	 * @type {{
	 *   hardcore: boolean,
	 *   ultima: import('#lib/juego/constants.js').Plataforma | null,
	 *   onElegir: (plataforma: import('#lib/juego/constants.js').Plataforma) => void
	 * }}
	 */
	let { hardcore, ultima, onElegir } = $props();
</script>

<section class="elegir-plataforma">
	<h2>¿En qué plataforma jugás?</h2>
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
</section>
