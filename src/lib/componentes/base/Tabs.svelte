<script>
	import '../estilos/tabs.css';

	// pestañas tipo pastilla, las usan el leaderboard (normal / hardcore) y el admin (juegos / pistas)
	/**
	 * @type {{
	 *   opciones: { valor: string, texto: string }[],
	 *   actual: string,
	 *   onCambiar: (valor: string) => void
	 * }}
	 */
	let { opciones, actual, onCambiar } = $props();
</script>

<div class="tabs" role="tablist">
	{#each opciones as opcion (opcion.valor)}
		<button
			role="tab"
			aria-selected={opcion.valor === actual}
			class:activa={opcion.valor === actual}
			onclick={() => onCambiar(opcion.valor)}
		>
			{opcion.texto}
		</button>
	{/each}
</div>
