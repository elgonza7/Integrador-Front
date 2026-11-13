<script>
	import '../estilos/form-pistas.css';
	import { untrack } from 'svelte';
	import { COSTOS_PISTA } from '#lib/juego/constants.js';
	import { mensajeError } from '#lib/servicios/auth.js';

	/** @typedef {import('#lib/servicios/pistasAdmin.js').Pistas} Pistas */
	/**
	 * sirve para agregar (pistas = null) y para editar las 3 pistas de un año
	 * @type {{ pistas: Pistas | null, onGuardar: (datos: Pistas) => Promise<void>, onCancelar: () => void }}
	 */
	let { pistas, onGuardar, onCancelar } = $props();

	const MAXIMO = 250;

	// solo uso los valores del principio, despues los cambia el usuario
	const inicial = untrack(() => pistas);
	/** @type {Pistas} */
	let datos = $state({ capciosa: inicial?.capciosa ?? '', medio: inicial?.medio ?? '', regalada: inicial?.regalada ?? '' });
	let guardando = $state(false);
	let error = $state('');

	// las 3 en el orden en que salen en el juego
	/** @type {{ clave: keyof Pistas, titulo: string, ayuda: string }[]} */
	const campos = [
		{ clave: 'capciosa', titulo: 'Intento 1 · capciosa', ayuda: 'La más difícil, que haga pensar' },
		{ clave: 'medio', titulo: 'Intento 2 · media', ayuda: 'Un dato más conocido de ese año' },
		{ clave: 'regalada', titulo: 'Intento 3 · última esperanza', ayuda: 'Casi la respuesta' }
	];

	/** @param {SubmitEvent} e */
	async function enviar(e) {
		e.preventDefault();
		/** @type {Pistas} */
		const limpias = { capciosa: datos.capciosa.trim(), medio: datos.medio.trim(), regalada: datos.regalada.trim() };
		if (!limpias.capciosa || !limpias.medio || !limpias.regalada) return (error = 'Completá las 3 pistas.');
		guardando = true;
		error = '';
		try {
			await onGuardar(limpias);
		} catch (err) {
			console.error('No se pudieron guardar las pistas:', err);
			error = mensajeError(err);
		} finally {
			guardando = false;
		}
	}
</script>

<form class="form-pistas" onsubmit={enviar}>
	{#each campos as campo, i (campo.clave)}
		<label class="campo">
			<span class="titulo-campo">
				{campo.titulo}
				<span class="costo">−{COSTOS_PISTA[i]} pts</span>
			</span>
			<textarea
				class="input area"
				rows="3"
				maxlength={MAXIMO}
				placeholder={campo.ayuda}
				bind:value={datos[campo.clave]}
				required
			></textarea>
			<span class="contador" class:cerca={datos[campo.clave].length > MAXIMO - 20}>{datos[campo.clave].length}/{MAXIMO}</span>
		</label>
	{/each}

	{#if error}
		<p class="error-form" role="alert">{error}</p>
	{/if}

	<div class="acciones-form">
		<button type="button" class="btn-secundario" onclick={onCancelar}>Cancelar</button>
		<button type="submit" class="btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar pistas'}</button>
	</div>
</form>
