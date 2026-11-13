<script>
	import '../estilos/tabla-pistas.css';
	import AccionesFila from '../base/AccionesFila.svelte';

	/**
	 * @type {{
	 *   años: number[],
	 *   pistas: import('#lib/servicios/pistasAdmin.js').PistasPorAño,
	 *   onEditar: (año: number) => void,
	 *   onBorrar: (año: number) => void
	 * }}
	 */
	let { años, pistas, onEditar, onBorrar } = $props();
</script>

<ul class="tabla-pistas lista-filas">
	{#each años as año, i (año)}
		{@const p = pistas[año]}
		<li style="--i: {i}" class:sin-pistas={!p}>
			<span class="año-grande">{año}</span>
			<span class="texto">{p ? p.capciosa : 'Sin pistas: este año se juega sin ayuda'}</span>
			<span class="botones">
				{#if p}
					<AccionesFila que="las pistas de {año}" onEditar={() => onEditar(año)} onBorrar={() => onBorrar(año)} />
				{:else}
					<button class="btn-texto" onclick={() => onEditar(año)}>+ Agregar</button>
				{/if}
			</span>
		</li>
	{/each}
</ul>
