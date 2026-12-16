<script>
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/componentes/estilos/base.css';
	import '#lib/componentes/estilos/botones.css';
	import '#lib/componentes/estilos/comunes.css';
	import '#lib/componentes/estilos/animaciones.css';
	import { page } from '$app/state';
	import Publicidad from '#lib/componentes/Publicidad.svelte';

	/** @type {{children: import('svelte').Snippet}} */
	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;800&display=swap"
		rel="stylesheet"
	/>
	<title>¿En qué año? · Trivia de videojuegos</title>
</svelte:head>

{@render children()}

<!-- en el admin no van -->
{#if !page.url.pathname.startsWith('/admin')}
	<Publicidad lado="izquierda" />
	<Publicidad lado="derecha" />
{/if}
