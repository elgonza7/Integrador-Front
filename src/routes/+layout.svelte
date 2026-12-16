<script>
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/componentes/estilos/base.css';
	import '#lib/componentes/estilos/botones.css';
	import '#lib/componentes/estilos/comunes.css';
	import '#lib/componentes/estilos/animaciones.css';
	import { page } from '$app/state';
	import Publicidad from '#lib/componentes/Publicidad.svelte';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';

	/** @type {{children: import('svelte').Snippet}} */
	let { children } = $props();

	// ruidito al pasar el mouse y al clickear cualquier boton o link
	// los que tienen su propio sonido al clickear llevan data-sin-click
	const CLICKEABLE = 'button:not(:disabled), a[href], [role="button"]';
	/** @type {Element | null} */
	let ultimoHover = null;
	let ultimaVez = 0;
	let ultimoX = -1;
	let ultimoY = -1;

	/** @param {PointerEvent} e */
	function alPasar(e) {
		if (e.pointerType !== 'mouse' || !(e.target instanceof Element)) return;
		const el = e.target.closest(CLICKEABLE);
		if (el === ultimoHover) return;
		ultimoHover = el;
		// si el mouse no se movio es que el boton se movio solo (animaciones, cuenta regresiva):
		// eso no cuenta como pasar el mouse. tampoco con el boton apretado, ni mas de uno cada 90ms
		const quieto = e.clientX === ultimoX && e.clientY === ultimoY;
		ultimoX = e.clientX;
		ultimoY = e.clientY;
		const ahora = performance.now();
		if (!el || quieto || e.buttons !== 0 || ahora - ultimaVez < 90) return;
		ultimaVez = ahora;
		sonido.hover();
	}

	/** @param {MouseEvent} e */
	function alClickear(e) {
		if (!(e.target instanceof Element)) return;
		const el = e.target.closest(CLICKEABLE);
		if (el && !el.closest('[data-sin-click]')) sonido.click();
	}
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

<svelte:document onpointerover={alPasar} onclick={alClickear} />

{@render children()}

<!-- en el admin no van -->
{#if !page.url.pathname.startsWith('/admin')}
	<Publicidad lado="izquierda" />
	<Publicidad lado="derecha" />
{/if}
