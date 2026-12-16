<script>
	import './estilos/publicidad.css';
	import { onMount } from 'svelte';
	import { ADSENSE_CLIENT, ADSENSE_SLOT_CELU } from '$app/env/public';

	// banner chiquito para el celu, va en el hueco de abajo de la tapa.
	// cuando aparece una pista o el "incorrecto" se esconde (oculto) y queda atras
	/** @type {{ oculto?: boolean }} */
	let { oculto = false } = $props();

	const conAnuncio = !!ADSENSE_CLIENT && !!ADSENSE_SLOT_CELU;

	onMount(() => {
		// solo en el celu, en la compu estan las barras de los costados
		if (!conAnuncio || !matchMedia('(max-width: 720px)').matches) return;
		try {
			// @ts-ignore adsbygoogle lo agrega el script de google
			(window.adsbygoogle = window.adsbygoogle || []).push({});
		} catch (e) {
			console.warn('No se pudo cargar el anuncio:', e);
		}
	});
</script>

<aside class="publicidad-celu" class:oculto aria-label="Publicidad" aria-hidden={oculto}>
	<small>Publicidad</small>
	{#if conAnuncio}
		<ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOT_CELU}></ins>
	{:else}
		<div class="espacio-anuncio celu"><span>Tu anuncio acá</span><small>320 × 50</small></div>
	{/if}
</aside>
