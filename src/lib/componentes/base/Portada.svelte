<script>
	import '../estilos/portada.css';

	// la usan JuegoCard (grande) y Resultados (mini)
	/**
	 * @type {{
	 *   juego: import('#lib/servicios/api.js').Juego,
	 *   mini?: boolean,
	 *   children?: import('svelte').Snippet
	 * }}
	 */
	let { juego, mini = false, children } = $props();

	// con mal internet la imagen puede quedar colgada: a los 8 s reintento una vez y si no, iniciales
	const MS_ESPERA = 8000;

	let fallo = $state(false);
	let cargada = $state(false);
	let intento = $state(0);
	/** @type {HTMLImageElement | undefined} */
	let img = $state();

	const src = $derived(
		juego.imagen && intento > 0 && !juego.imagen.startsWith('data:') ? `${juego.imagen}?r=${intento}` : juego.imagen
	);

	// cuando cambia el juego arranco de cero
	$effect(() => {
		juego.imagen;
		fallo = false;
		cargada = false;
		intento = 0;
	});

	$effect(() => {
		if (!src || cargada || fallo || mini) return;
		const espera = setTimeout(reintentar, MS_ESPERA);
		return () => clearTimeout(espera);
	});

	// si ya estaba en cache puede terminar antes de escuchar el onload
	$effect(() => {
		if (img?.complete && img.naturalWidth > 0) cargada = true;
	});

	function reintentar() {
		if (intento < 1) intento++;
		else fallo = true;
	}

	const iniciales = $derived(
		juego.nombre
			.split(/\s+/)
			.filter((p) => /^[A-Z0-9]/.test(p))
			.slice(0, 2)
			.map((p) => p[0])
			.join('')
	);
</script>

<div class="portada" class:mini class:cargando={!!src && !fallo && !cargada}>
	{#if src && !fallo}
		{#key src}
			<img
				bind:this={img}
				{src}
				alt={mini ? '' : `Imagen de ${juego.nombre}`}
				loading={mini ? 'lazy' : 'eager'}
				fetchpriority={mini ? 'low' : 'high'}
				decoding="async"
				class:lista={cargada}
				onload={() => (cargada = true)}
				onerror={reintentar}
			/>
		{/key}
	{:else}
		<div class="placeholder" aria-hidden="true">{mini ? '' : iniciales}</div>
	{/if}

	{@render children?.()}
</div>
