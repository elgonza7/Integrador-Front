<script>
	import '#lib/componentes/estilos/admin.css';
	import { onMount } from 'svelte';
	import { escucharUsuario, cerrarSesion, mensajeError, ADMIN_UID } from '#lib/servicios/auth.js';
	import { listarJuegos, crearJuego, editarJuego, borrarJuego } from '#lib/servicios/juegosAdmin.js';
	import LoginAdmin from '#lib/componentes/admin/LoginAdmin.svelte';
	import FormJuego from '#lib/componentes/admin/FormJuego.svelte';
	import TablaJuegos from '#lib/componentes/admin/TablaJuegos.svelte';
	import Modal from '#lib/componentes/Modal.svelte';

	/** @typedef {import('#lib/servicios/juegosAdmin.js').JuegoGuardado} JuegoGuardado */

	// undefined = todavia no se sabe (firebase esta chequeando), null = nadie logueado
	let usuario = $state.raw(/** @type {import('#lib/servicios/auth.js').Usuario | null | undefined} */ (undefined));
	/** @type {JuegoGuardado[]} */
	let juegos = $state([]);
	let cargando = $state(false);
	let error = $state('');
	let busqueda = $state('');

	// null = modal cerrado, 'nuevo' = agregando, un juego = editando ese
	/** @type {JuegoGuardado | 'nuevo' | null} */
	let editando = $state(null);

	const esAdmin = $derived(usuario?.uid === ADMIN_UID);
	const filtrados = $derived(
		juegos.filter((j) => j.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()) || String(j.año) === busqueda.trim())
	);

	onMount(() =>
		escucharUsuario((u) => {
			usuario = u;
			if (u?.uid === ADMIN_UID) cargar();
		})
	);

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

<svelte:head>
	<title>Admin · ¿En qué año?</title>
</svelte:head>

<div class="admin">
	<header class="admin-cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>? <small>admin</small></a>
		{#if usuario}
			<div class="sesion">
				<span class="email">{usuario.email}</span>
				<button class="btn-texto" onclick={cerrarSesion}>Salir</button>
			</div>
		{/if}
	</header>

	{#if usuario === undefined}
		<div class="cargando"><span class="spinner"></span>Cargando…</div>
	{:else if usuario === null}
		<LoginAdmin />
	{:else if !esAdmin}
		<div class="sin-permiso">
			<p>Esta cuenta no es la del admin.</p>
			<button class="btn-secundario" onclick={cerrarSesion}>Salir</button>
		</div>
	{:else}
		<main class="panel">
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
		</main>
	{/if}
</div>

{#if editando}
	<Modal titulo={editando === 'nuevo' ? 'Agregar juego' : 'Editar juego'} onCerrar={() => (editando = null)}>
		<FormJuego juego={editando === 'nuevo' ? null : editando} onGuardar={guardar} onCancelar={() => (editando = null)} />
	</Modal>
{/if}
