<script>
	import '#lib/componentes/estilos/admin.css';
	import { onMount } from 'svelte';
	import { escucharUsuario, cerrarSesion, ADMIN_UID } from '#lib/servicios/auth.js';
	import LoginAdmin from '#lib/componentes/admin/LoginAdmin.svelte';
	import PanelJuegos from '#lib/componentes/admin/PanelJuegos.svelte';
	import PanelPistas from '#lib/componentes/admin/PanelPistas.svelte';
	import Tabs from '#lib/componentes/base/Tabs.svelte';

	// undefined = todavia no se sabe (firebase esta chequeando), null = nadie logueado
	let usuario = $state.raw(/** @type {import('#lib/servicios/auth.js').Usuario | null | undefined} */ (undefined));
	let seccion = $state('juegos');

	const esAdmin = $derived(usuario?.uid === ADMIN_UID);

	onMount(() => escucharUsuario((u) => (usuario = u)));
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
		<main>
			<Tabs
				opciones={[
					{ valor: 'juegos', texto: 'Juegos' },
					{ valor: 'pistas', texto: 'Pistas' }
				]}
				actual={seccion}
				onCambiar={(valor) => (seccion = valor)}
			/>
			<!-- cada panel carga sus datos cuando aparece -->
			{#if seccion === 'juegos'}
				<PanelJuegos />
			{:else}
				<PanelPistas />
			{/if}
		</main>
	{/if}
</div>
