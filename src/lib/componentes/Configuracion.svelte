<script>
	import './estilos/configuracion.css';
	import { tema } from '#lib/utilidades/tema.svelte.js';
	import Switch from './base/Switch.svelte';
	import FormNombre from './base/FormNombre.svelte';
	import { sonido } from '#lib/utilidades/sonido.svelte.js';
	/**
	 * @type {{
	 *   hardcore: boolean,
	 *   cambioPendiente: boolean,
	 *   nombre: string | null,
	 *   onPonerNombre: (nombre: string) => Promise<void>,
	 *   onCambiar: (valor: boolean) => void,
	 *   onNuevaPartida: () => void,
	 *   onBorrar: () => void
	 * }}
	 */
	let { hardcore, cambioPendiente, nombre, onPonerNombre, onCambiar, onNuevaPartida, onBorrar } = $props();
	let nombreGuardadoOk = $state(false);

	function confirmarBorrado() {
		if (confirm('Se borran la partida actual y la configuración de este navegador. Tu nombre y el ranking online no se tocan. ¿Seguro?')) onBorrar();
	}
</script>

<div class="configuracion">
	<!-- el nombre unico de este navegador -->
	<FormNombre
		actual={nombre}
		texto={nombre ? 'Cambiar' : 'Guardar'}
		onGuardar={async (n) => {
			await onPonerNombre(n);
			nombreGuardadoOk = true;
		}}
	/>
	{#if nombreGuardadoOk}<p class="ok-nombre">Listo, ahora sos {nombre}.</p>{/if}

	<hr />

	<Switch
		titulo="Modo Hardcore"
		descripcion="Un solo intento por juego. Cada acierto vale el doble."
		activo={hardcore}
		onCambiar={() => { sonido.hardcore(!hardcore); onCambiar(!hardcore); }}
	/>

	<Switch titulo="Modo oscuro" activo={tema.oscuro} onCambiar={() => tema.alternar()} />

	<Switch titulo="Sonido" descripcion="Los ruiditos al acertar, errar y hacer récord." activo={sonido.activo} onCambiar={() => sonido.alternar()} />

	{#if cambioPendiente}
		<div class="aviso">
			<p>El cambio se aplica en la próxima partida.</p>
			<button class="btn-secundario" onclick={onNuevaPartida}>Empezar ahora</button>
		</div>
	{/if}

	<hr />

	<div class="pie">
		<a class="btn-link" href="/creditos">Créditos</a>
		<a class="btn-link" href="/privacidad">Privacidad</a>
		<button class="btn-peligro" onclick={confirmarBorrado}>Borrar todos mis datos</button>
		<a class="btn-link" href="/admin">Panel de admin</a>
	</div>
</div>
