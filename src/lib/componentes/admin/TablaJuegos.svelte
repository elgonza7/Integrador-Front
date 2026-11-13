<script>
	import '../estilos/tabla-juegos.css';
	import Portada from '../base/Portada.svelte';

	/** @typedef {import('#lib/servicios/juegosAdmin.js').JuegoGuardado} JuegoGuardado */
	/**
	 * @type {{
	 *   juegos: JuegoGuardado[],
	 *   onEditar: (juego: JuegoGuardado) => void,
	 *   onBorrar: (juego: JuegoGuardado) => void
	 * }}
	 */
	let { juegos, onEditar, onBorrar } = $props();
</script>

<ul class="tabla-juegos lista-filas">
	{#each juegos as juego, i (juego.id)}
		<li style="--i: {i}">
			<Portada {juego} mini />
			<span class="nombre">{juego.nombre}</span>
			<span class="año">{juego.año}</span>
			<span class="botones">
				<button class="btn-icono" aria-label="Editar {juego.nombre}" title="Editar" onclick={() => onEditar(juego)}>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
						<path
							d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linejoin="round"
						/>
					</svg>
				</button>
				<button class="btn-icono borrar" aria-label="Borrar {juego.nombre}" title="Borrar" onclick={() => onBorrar(juego)}>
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
		</li>
	{/each}
</ul>
