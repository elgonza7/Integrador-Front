<script>
	import '../estilos/online.css';
	import '../estilos/elegir-plataforma.css';
	import { PLATAFORMAS } from '#lib/juego/constants.js';
	import { nombrePlataforma } from '#lib/utilidades/formato.js';
	import { leer } from '#lib/utilidades/storage.js';

	/**
	 * @type {{
	 *   codigo: string,
	 *   soyHost: boolean,
	 *   hostNombre: string,
	 *   rivalNombre: string | null,
	 *   plataforma: import('#lib/juego/constants.js').Plataforma | null,
	 *   historial: import('#lib/utilidades/rivales.js').Historial | null,
	 *   onElegir: (plataforma: import('#lib/juego/constants.js').Plataforma) => void
	 * }}
	 */
	let { codigo, soyHost, hostNombre, rivalNombre, plataforma, historial, onElegir } = $props();

	const link = $derived(`${location.origin}/sala/${codigo}`);
	const ultima = leer('plataforma', null);
	let copiado = $state('');

	/** @param {string} texto @param {string} que */
	async function copiar(texto, que) {
		try {
			await navigator.clipboard.writeText(texto);
			copiado = que;
			setTimeout(() => (copiado = ''), 1500);
		} catch {
			prompt('Copialo de acá:', texto);
		}
	}

	// en el celu abre el menu de compartir (whatsapp, etc)
	const puedeCompartir = typeof navigator !== 'undefined' && !!navigator.share;
	function compartir() {
		navigator.share({ title: '¿En qué año?', text: `Jugá conmigo 1 vs 1. Código: ${codigo}`, url: link }).catch(() => {});
	}
</script>

<section class="sala-espera">
	{#if soyHost}
		<p class="etiqueta-online">Sala online</p>
		<h2>Pasale este código a tu rival</h2>
		<button class="codigo-grande" onclick={() => copiar(codigo, 'codigo')} title="Copiar código">
			{#each codigo as letra, i (i)}<span style="--i: {i}">{letra}</span>{/each}
		</button>
		<div class="link-sala">
			<input class="input" readonly value={link} aria-label="Link de la sala" onfocus={(e) => e.currentTarget.select()} />
			<button class="btn-secundario" onclick={() => copiar(link, 'link')}>{copiado === 'link' ? '¡Copiado!' : 'Copiar link'}</button>
			{#if puedeCompartir}<button class="btn-secundario" onclick={compartir}>Compartir</button>{/if}
		</div>
		{#if copiado === 'codigo'}<p class="copiado">¡Código copiado!</p>{/if}

		<div class="estado-rival" class:listo={!!rivalNombre}>
			{#if rivalNombre}
				<span class="punto-ok">✓</span> <strong>{rivalNombre}</strong> entró a la sala
			{:else}
				<span class="spinner"></span> Esperando a que entre tu rival…
			{/if}
		</div>

		<h3>Elegí la plataforma</h3>
		<div class="opciones mini-opciones">
			{#each PLATAFORMAS as p, i (p.id)}
				<button
					class="opcion-plataforma {p.id}"
					class:ultima={!plataforma && p.id === ultima}
					class:elegida={p.id === plataforma}
					style="--i: {i}"
					onclick={() => onElegir(p.id)}
				>
					<span class="nombre-plataforma">{p.nombre}</span>
					{#if p.id === plataforma}<span class="etiqueta-ultima">elegida</span>
					{:else if !plataforma && p.id === ultima}<span class="etiqueta-ultima">la última que jugaste</span>{/if}
				</button>
			{/each}
		</div>
		<p class="ayuda-arranque">
			{#if plataforma && rivalNombre}Arrancando…
			{:else if plataforma}Cuando entre tu rival arranca solo.
			{:else}Cuando estén los dos y elijas plataforma, arranca solo.{/if}
		</p>
	{:else}
		<p class="etiqueta-online">Sala {codigo}</p>
		<h2>Estás en la sala de <span class="naranja">{hostNombre}</span></h2>
		<div class="estado-rival listo">
			<span class="spinner"></span>
			{#if plataforma}Va a ser en <strong>{nombrePlataforma(plataforma)}</strong>. Arrancando…
			{:else}Esperando que {hostNombre} elija la plataforma…{/if}
		</div>
	{/if}

	{#if historial && rivalNombre}
		<p class="historial">Contra {rivalNombre}: <strong>{historial.ganadas}</strong> ganadas · <strong>{historial.perdidas}</strong> perdidas</p>
	{/if}
</section>
