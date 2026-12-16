<script>
	import './estilos/intro-juego.css';
	import { onMount } from 'svelte';

	// la primera vez que alguien juega: aparece el titulo grande con la explicacion,
	// y despues el titulo vuela arriba a la izquierda (donde esta el logo) y queda el juego
	/** @type {{ onFin: () => void }} */
	let { onFin } = $props();

	/** @type {HTMLElement | undefined} */
	let titulo = $state();
	/** @type {HTMLElement | undefined} */
	let velo = $state();
	let saliendo = $state(false);
	let termino = false;

	const tranqui = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	/** @type {HTMLElement | null} */
	let logo = null;

	function terminar() {
		if (termino) return;
		termino = true;
		if (logo) logo.style.visibility = '';
		onFin();
	}

	// el titulo se achica y se va hasta donde esta el logo de verdad
	function volar() {
		if (saliendo || !titulo || !velo) return;
		saliendo = true;
		logo = document.querySelector('.cabecera .logo');
		const destino = logo?.getBoundingClientRect();
		const origen = titulo.getBoundingClientRect();
		const dura = tranqui ? 150 : 750;
		velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dura, easing: 'ease-in', fill: 'forwards' });
		if (!destino || destino.height === 0) {
			titulo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dura, fill: 'forwards' }).finished.then(terminar);
			return;
		}
		// el logo de verdad se esconde mientras vuela, asi no se ven dos
		if (logo) logo.style.visibility = 'hidden';
		const escala = destino.height / origen.height;
		const dx = destino.left - origen.left;
		const dy = destino.top - origen.top;
		titulo
			.animate(
				[{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${escala})` }],
				{ duration: dura, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
			)
			.finished.then(terminar);
	}

	onMount(() => {
		const t = setTimeout(volar, tranqui ? 1500 : 2600);
		return () => {
			clearTimeout(t);
			if (logo) logo.style.visibility = '';
		};
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="intro-juego" onclick={volar}>
	<div class="velo" bind:this={velo}>
		<p class="como-se-juega" class:fuera={saliendo}>
			Te mostramos un videojuego.<br />
			<strong>Tocá en la línea el año en que salió.</strong>
		</p>
		<small class="saltar" class:fuera={saliendo}>tocá para empezar</small>
	</div>
	<h1 class="titulo-intro" bind:this={titulo}>¿En qué <span>año</span>?</h1>
</div>
