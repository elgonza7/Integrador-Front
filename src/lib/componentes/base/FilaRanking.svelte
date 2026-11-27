<script>
	import '../estilos/fila-ranking.css';
	import { formatearTiempo } from '#lib/utilidades/formato.js';

	// una fila del leaderboard, se usa para el top y para "tu posicion"
	/**
	 * @type {{
	 *   posicion: number,
	 *   nombre: string,
	 *   puntos: number,
	 *   tiempo: number,
	 *   podio?: boolean,
	 *   yo?: boolean
	 * }}
	 */
	let { posicion, nombre, puntos, tiempo, podio = false, yo = false } = $props();
</script>

<li class="fila-ranking" class:podio class:yo>
	<span class="pos">{posicion}</span>
	<span class="nombre">{nombre}</span>
	<!-- el tiempo desempata: con los mismos puntos va primero el mas rapido -->
	<span class="tiempo">{formatearTiempo(tiempo)}</span>
	<span class="pts">{puntos}</span>
</li>
