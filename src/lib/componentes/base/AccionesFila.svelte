<script>
	import '../estilos/acciones-fila.css';

	// los botones de editar (lapiz) y borrar (tacho) de cada fila, en la tabla de juegos y en la de pistas
	/** @type {{ que: string, onEditar: () => void, onBorrar: () => void }} */
	let { que, onEditar, onBorrar } = $props();
</script>

<span class="acciones-fila">
	<button class="btn-icono" aria-label="Editar {que}" title="Editar" onclick={onEditar}>
		<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
			<path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
		</svg>
	</button>
	<button class="btn-icono borrar" aria-label="Borrar {que}" title="Borrar" onclick={onBorrar}>
		<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
			<path
				d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	</button>
</span>
