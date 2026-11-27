<script>
	import './estilos/configuracion.css';
	import { tema } from '#lib/utilidades/tema.svelte.js';
	import Switch from './base/Switch.svelte';
	import FormNombre from './base/FormNombre.svelte';
	/**
	 * @type {{
	 *   hardcore: boolean,
	 *   cambioPendiente: boolean,
 *   enCurso: boolean,
	 *   nombre: string | null,
	 *   onPonerNombre: (nombre: string) => Promise<void>,
	 *   onCambiar: (valor: boolean) => void,
	 *   onNuevaPartida: () => void,
	 *   onBorrar: () => void
	 * }}
	 */
	let { hardcore, cambioPendiente, enCurso, nombre, onPonerNombre, onCambiar, onNuevaPartida, onBorrar } = $props();
	let nombreGuardadoOk = $state(false);

	// si estas en medio de una partida pregunto antes, porque se pierde
	function confirmarNueva() {
		if (!enCurso || confirm('Se pierde la partida que estás jugando. ¿Empezar otra?')) onNuevaPartida();
	}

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
		onCambiar={() => onCambiar(!hardcore)}
	/>

	<Switch titulo="Modo oscuro" activo={tema.oscuro} onCambiar={() => tema.alternar()} />

	{#if cambioPendiente}
		<div class="aviso">
			<p>El cambio se aplica en la próxima partida.</p>
			<button class="btn-secundario" onclick={onNuevaPartida}>Empezar ahora</button>
		</div>
	{/if}

	<hr />

	<div class="pie">
		<div class="botones-pie">
			<button class="btn-peligro" onclick={confirmarBorrado}>Borrar todos mis datos</button>
			<!-- vuelve a la pantalla de elegir plataforma -->
			<button class="btn-secundario" onclick={confirmarNueva}>Nueva partida</button>
		</div>
		<a class="btn-link" href="/admin">Panel de admin</a>
	</div>
</div>
