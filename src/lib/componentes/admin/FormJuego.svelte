<script>
	import '../estilos/form-juego.css';
	import { untrack } from 'svelte';
	import Portada from '../base/Portada.svelte';
	import { AÑO_MIN, AÑO_MAX, PLATAFORMAS, IDS_PLATAFORMAS } from '#lib/juego/constants.js';
	import { achicarImagen, pesoKb } from '#lib/utilidades/imagen.js';
	import { mensajeError } from '#lib/servicios/auth.js';

	/**
	 * sirve para crear (juego = null) y para editar (juego = el que se esta editando)
	 * @type {{
	 *   juego: import('#lib/servicios/juegosAdmin.js').JuegoGuardado | null,
	 *   onGuardar: (datos: import('#lib/servicios/juegosAdmin.js').DatosJuego) => Promise<void>,
	 *   onCancelar: () => void
	 * }}
	 */
	let { juego, onGuardar, onCancelar } = $props();

	// arranco con los datos del juego si estoy editando, o vacio si es nuevo.
	// untrack porque solo quiero los valores del principio, despues los cambia el usuario
	const inicial = untrack(() => juego);
	let nombre = $state(inicial?.nombre ?? '');
	/** @type {number | null} */
	let año = $state(inicial?.año ?? null);
	/** @type {string | null} */
	let imagen = $state(inicial?.imagen ?? null);
	// un juego nuevo arranca marcado en las 3, despues se desmarca lo que no corresponde
	/** @type {import('#lib/juego/constants.js').Plataforma[]} */
	let plataformas = $state(inicial?.plataformas ? [...inicial.plataformas] : [...IDS_PLATAFORMAS]);

	let procesando = $state(false);
	let guardando = $state(false);
	let error = $state('');

	// lo que se ve en la vista previa, igual que en el juego
	const vistaPrevia = $derived({ id: 'vista', nombre: nombre || 'Sin nombre', imagen, año: año ?? 0, plataformas });

	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	async function elegirImagen(e) {
		const archivo = e.currentTarget.files?.[0];
		if (!archivo) return;
		procesando = true;
		error = '';
		try {
			imagen = await achicarImagen(archivo);
		} catch (err) {
			error = err instanceof Error ? err.message : 'No se pudo leer la imagen.';
		} finally {
			procesando = false;
		}
	}

	/** @param {SubmitEvent} e */
	async function enviar(e) {
		e.preventDefault();
		const limpio = nombre.trim();
		if (!limpio) return (error = 'Poné el nombre del juego.');
		if (año === null || !Number.isInteger(año) || año < AÑO_MIN || año > AÑO_MAX) {
			return (error = `El año tiene que estar entre ${AÑO_MIN} y ${AÑO_MAX}.`);
		}
		if (plataformas.length === 0) return (error = 'Marcá al menos una plataforma.');
		guardando = true;
		error = '';
		try {
			await onGuardar({ nombre: limpio, año, imagen, plataformas: IDS_PLATAFORMAS.filter((p) => plataformas.includes(p)) });
		} catch (err) {
			console.error('No se pudo guardar el juego:', err);
			error = mensajeError(err);
		} finally {
			guardando = false;
		}
	}
</script>

<form class="form-juego" onsubmit={enviar}>
	<div class="vista">
		{#key imagen}
			<Portada juego={vistaPrevia} />
		{/key}
		{#if imagen}
			<span class="peso">{pesoKb(imagen)} KB</span>
		{/if}
	</div>

	<div class="campos">
		<label class="campo">
			Nombre
			<input class="input" bind:value={nombre} maxlength="80" required placeholder="Ej: Hollow Knight" />
		</label>

		<label class="campo">
			Año de lanzamiento
			<input class="input" type="number" bind:value={año} min={AÑO_MIN} max={AÑO_MAX} required placeholder="Ej: 2017" />
		</label>

		<fieldset class="campo plataformas">
			<legend>Plataformas</legend>
			<div class="opciones">
				{#each PLATAFORMAS as p (p.id)}
					<label class="chip" class:marcado={plataformas.includes(p.id)}>
						<input type="checkbox" value={p.id} bind:group={plataformas} />
						{p.nombre}
					</label>
				{/each}
			</div>
		</fieldset>

		<label class="campo">
			Portada
			<input class="archivo" type="file" accept="image/*" onchange={elegirImagen} disabled={procesando} />
		</label>
		{#if procesando}
			<p class="nota">Achicando imagen…</p>
		{:else if imagen}
			<button type="button" class="btn-peligro" onclick={() => (imagen = null)}>Sacar imagen</button>
		{:else}
			<p class="nota">Sin imagen se muestran las iniciales.</p>
		{/if}

		{#if error}
			<p class="error-form" role="alert">{error}</p>
		{/if}

		<div class="acciones-form">
			<button type="button" class="btn-secundario" onclick={onCancelar}>Cancelar</button>
			<button type="submit" class="btn-primario" disabled={guardando || procesando}>
				{guardando ? 'Guardando…' : juego ? 'Guardar cambios' : 'Agregar juego'}
			</button>
		</div>
	</div>
</form>
