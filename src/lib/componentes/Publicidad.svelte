<script>
	import './estilos/publicidad.css';
	import { onMount } from 'svelte';
	import { ADSENSE_CLIENT, ADSENSE_SLOT_IZQUIERDA, ADSENSE_SLOT_DERECHA } from '$app/env/public';

	// barras de publicidad a los costados. si estan cargados los datos de google adsense
	// (en el .env y en vercel) muestra anuncios de verdad, si no un espacio reservado
	/** @type {{ lado: 'izquierda' | 'derecha' }} */
	let { lado } = $props();

	const slot = $derived(lado === 'izquierda' ? ADSENSE_SLOT_IZQUIERDA : ADSENSE_SLOT_DERECHA);
	const conAnuncio = $derived(!!ADSENSE_CLIENT && !!slot);

	onMount(() => {
		// solo si la barra se ve (pantalla ancha), asi no se piden anuncios que nadie ve
		if (!conAnuncio || !matchMedia('(min-width: 1480px) and (min-height: 700px)').matches) return;
		try {
			// @ts-ignore adsbygoogle lo agrega el script de google
			(window.adsbygoogle = window.adsbygoogle || []).push({});
		} catch (e) {
			console.warn('No se pudo cargar el anuncio:', e);
		}
	});
</script>

<svelte:head>
	{#if conAnuncio && lado === 'izquierda'}
		<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_CLIENT}" crossorigin="anonymous"></script>
	{/if}
</svelte:head>

<aside class="publicidad {lado}" aria-label="Publicidad">
	<small>Publicidad</small>
	{#if conAnuncio}
		<ins class="adsbygoogle" style="display:inline-block;width:160px;height:600px" data-ad-client={ADSENSE_CLIENT} data-ad-slot={slot}></ins>
	{:else}
		<div class="espacio-anuncio">
			<span>Tu anuncio acá</span>
			<small>160 × 600</small>
		</div>
	{/if}
</aside>
