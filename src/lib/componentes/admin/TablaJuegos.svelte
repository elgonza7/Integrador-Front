<script>
	import '../estilos/tabla-juegos.css';
	import Portada from '../base/Portada.svelte';
	import AccionesFila from '../base/AccionesFila.svelte';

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
			<AccionesFila que={juego.nombre} onEditar={() => onEditar(juego)} onBorrar={() => onBorrar(juego)} />
		</li>
	{/each}
</ul>
