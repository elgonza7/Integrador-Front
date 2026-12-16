<script>
	import './estilos/publicidad.css';

	// barras de publicidad a los costados. por ahora son espacios reservados:
	// cuando haya un proveedor (ej. google adsense) va su codigo adentro de .espacio-anuncio
	/** @type {{ lado: 'izquierda' | 'derecha' }} */
	let { lado } = $props();
</script>

<aside class="publicidad {lado}" aria-label="Publicidad">
	<small>Publicidad</small>
	<div class="espacio-anuncio">
		<span>Tu anuncio acá</span>
		<small>160 × 600</small>
	</div>
</aside>
