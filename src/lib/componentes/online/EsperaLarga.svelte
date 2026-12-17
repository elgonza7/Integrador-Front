<script>
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	// si la espera se hace muy larga (el otro cerro la pagina o se quedo sin internet)
	// aparece una salida, asi nadie queda trabado para siempre
	/**
	 * @type {{
	 *   segundos?: number,
	 *   texto: string,
	 *   boton: string,
	 *   onSalir?: () => void
	 * }}
	 */
	let { segundos = 60, texto, boton, onSalir } = $props();

	let visible = $state(false);
	onMount(() => {
		const t = setTimeout(() => (visible = true), segundos * 1000);
		return () => clearTimeout(t);
	});
</script>

{#if visible}
	<div class="espera-larga" in:fade>
		<p>{texto}</p>
		{#if onSalir}
			<button class="btn-secundario" onclick={onSalir}>{boton}</button>
		{:else}
			<a class="btn-secundario" href="/">{boton}</a>
		{/if}
	</div>
{/if}
