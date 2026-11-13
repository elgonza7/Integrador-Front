<script>
	import '../estilos/login-admin.css';
	import { iniciarSesion, mensajeError } from '#lib/servicios/auth.js';

	let email = $state('');
	let clave = $state('');
	let entrando = $state(false);
	let error = $state('');

	/** @param {SubmitEvent} e */
	async function entrar(e) {
		e.preventDefault();
		entrando = true;
		error = '';
		try {
			// si sale bien no hago nada aca, la pagina se entera sola por escucharUsuario
			await iniciarSesion(email, clave);
		} catch (err) {
			error = mensajeError(err);
		} finally {
			entrando = false;
		}
	}
</script>

<form class="login-admin" onsubmit={entrar}>
	<h2>Panel de admin</h2>
	<p class="ayuda-login">Entrá con el usuario de Firebase para agregar, editar o borrar juegos.</p>

	<label class="campo">
		Email
		<input class="input" type="email" bind:value={email} required autocomplete="username" />
	</label>
	<label class="campo">
		Contraseña
		<input class="input" type="password" bind:value={clave} required autocomplete="current-password" />
	</label>

	{#if error}
		<p class="error-form" role="alert">{error}</p>
	{/if}

	<button class="btn-primario" type="submit" disabled={entrando}>{entrando ? 'Entrando…' : 'Entrar'}</button>
	<a class="btn-link" href="/">← Volver al juego</a>
</form>
