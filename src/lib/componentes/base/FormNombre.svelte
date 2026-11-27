<script>
	import '../estilos/form-nombre.css';
	import { untrack } from 'svelte';
	import { NombreOcupado } from '#lib/servicios/identidad.js';
	import { mensajeError } from '#lib/servicios/auth.js';

	// para elegir o cambiar el nombre unico. lo usan resultados, configuracion y el multijugador
	/**
	 * @type {{
	 *   actual: string | null,
	 *   texto?: string,
	 *   onGuardar: (nombre: string) => Promise<void>
	 * }}
	 */
	let { actual, texto = 'Guardar', onGuardar } = $props();

	let nombre = $state(untrack(() => actual) ?? '');
	let guardando = $state(false);
	let error = $state('');
	const id = $props.id();

	/** @param {SubmitEvent} e */
	async function enviar(e) {
		e.preventDefault();
		guardando = true;
		error = '';
		try {
			await onGuardar(nombre);
		} catch (err) {
			// nombre ocupado o invalido: el mensaje ya viene armado; si no, lo traduzco segun el error de firebase
			if (err instanceof NombreOcupado || err instanceof RangeError) error = err.message;
			else {
				console.error('No se pudo guardar el nombre:', err);
				error = mensajeError(err);
			}
		} finally {
			guardando = false;
		}
	}
</script>

<form class="form-nombre" onsubmit={enviar}>
	<label for={id}>Tu nombre</label>
	<div class="fila-nombre">
		<input
			class="input"
			{id}
			bind:value={nombre}
			minlength="2"
			maxlength="20"
			placeholder="Ej: Gokin"
			required
			autocomplete="nickname"
		/>
		<button class="btn-secundario" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : texto}</button>
	</div>
	{#if error}
		<p class="error-form" role="alert">{error}</p>
	{:else}
		<p class="nota-nombre">Es único: nadie más puede usarlo. Queda guardado en este navegador.</p>
	{/if}
</form>
