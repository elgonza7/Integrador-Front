<script>
	import { onMount } from 'svelte';
	import { mensajeError } from '#lib/servicios/auth.js';
	import { listarJuegos, crearJuego, editarJuego, borrarJuego } from '#lib/servicios/juegosAdmin.js';
	import FormJuego from './FormJuego.svelte';
	import TablaJuegos from './TablaJuegos.svelte';
	import Modal from '../Modal.svelte';

	/** @typedef {import('#lib/servicios/juegosAdmin.js').JuegoGuardado} JuegoGuardado */

	/** @type {JuegoGuardado[]} */
	let juegos = $state([]);
	let cargando = $state(true);
	let error = $state('');
	let busqueda = $state('');

	// null = modal cerrado, 'nuevo' = agregando, un juego = editando ese
	/** @type {JuegoGuardado | 'nuevo' | null} */
	let editando = $state(null);

	const filtrados = $derived(
		juegos.filter((j) => j.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()) || String(j.año) === busqueda.trim())
	);

	onMount(cargar);

	async function cargar() {
		cargando = true;
		error = '';
		try {
			juegos = await listarJuegos();
		} catch (err) {
			console.error('No se pudieron cargar los juegos:', err);
			error = mensajeError(err);
		} finally {
			cargando = false;
		}
	}

	/** @param {import('#lib/servicios/juegosAdmin.js').DatosJuego} datos */
	async function guardar(datos) {
		// si falla tira el error y lo muestra el formulario
		if (editando === 'nuevo') await crearJuego(datos);
		else if (editando) await editarJuego(editando.id, datos);
		editando = null;
		await cargar();
	}

	/** @param {JuegoGuardado} juego */
	async function borrar(juego) {
		if (!confirm(`¿Borrar "${juego.nombre}"? No se puede deshacer.`)) return;
		try {
			await borrarJuego(juego.id);
			juegos = juegos.filter((j) => j.id !== juego.id);
		} catch (err) {
			console.error('No se pudo borrar:', err);
			error = mensajeError(err);
		}
	}
</script>

<section class="panel">
	<div class="barra">
		<div>
			<h1>Juegos propios</h1>
			<p class="resumen">
				{juegos.length}
				{juegos.length === 1 ? 'juego cargado' : 'juegos cargados'} · se suman a los de IGDB en el juego
			</p>
		</div>
		<button class="btn-primario" onclick={() => (editando = 'nuevo')}>+ Agregar juego</button>
	</div>

	{#if juegos.length > 0}
		<input class="input buscar" type="search" bind:value={busqueda} placeholder="Buscar por nombre o año" />
	{/if}

	{#if error}
		<p class="error-form" role="alert">{error}</p>
	{/if}

	{#if cargando && juegos.length === 0}
		<div class="cargando"><span class="spinner"></span>Cargando juegos…</div>
	{:else if juegos.length === 0}
		<p class="vacio">Todavía no cargaste ningún juego. Tocá "Agregar juego" para empezar.</p>
	{:else if filtrados.length === 0}
		<p class="vacio">Ningún juego coincide con "{busqueda}".</p>
	{:else}
		<TablaJuegos juegos={filtrados} onEditar={(j) => (editando = j)} onBorrar={borrar} />
	{/if}
</section>

{#if editando}
	<Modal titulo={editando === 'nuevo' ? 'Agregar juego' : 'Editar juego'} onCerrar={() => (editando = null)}>
		<FormJuego juego={editando === 'nuevo' ? null : editando} onGuardar={guardar} onCancelar={() => (editando = null)} />
	</Modal>
{/if}
