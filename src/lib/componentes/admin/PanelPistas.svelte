<script>
	import { onMount } from 'svelte';
	import { mensajeError } from '#lib/servicios/auth.js';
	import { listarPistas, guardarPistas, borrarPistas, subirPistas } from '#lib/servicios/pistasAdmin.js';
	import { pistas as PISTAS_ARCHIVO } from '#lib/datos/ayudas.js';
	import { AÑO_MIN, AÑO_MAX } from '#lib/juego/constants.js';
	import FormPistas from './FormPistas.svelte';
	import TablaPistas from './TablaPistas.svelte';
	import Modal from '../Modal.svelte';

	/** @typedef {import('#lib/servicios/pistasAdmin.js').Pistas} Pistas */

	/** @type {import('#lib/servicios/pistasAdmin.js').PistasPorAño} */
	let pistas = $state({});
	let cargando = $state(true);
	let subiendo = $state(false);
	let error = $state('');
	/** @type {number | null} */
	let editando = $state(null);

	// todos los años del juego, de 2000 a 2026
	const años = Array.from({ length: AÑO_MAX - AÑO_MIN + 1 }, (_, i) => AÑO_MIN + i);
	const conPistas = $derived(años.filter((a) => pistas[a]).length);
	// los años de ayudas.js que no estan en la base o que en la base estan distintos
	/** @param {Pistas} x @param {Pistas} y */
	const iguales = (x, y) => x.capciosa === y.capciosa && x.medio === y.medio && x.regalada === y.regalada;
	const paraSubir = $derived(años.filter((a) => PISTAS_ARCHIVO[a] && (!pistas[a] || !iguales(pistas[a], PISTAS_ARCHIVO[a]))));

	onMount(cargar);

	async function cargar() {
		cargando = true;
		error = '';
		try {
			pistas = await listarPistas();
		} catch (err) {
			console.error('No se pudieron cargar las pistas:', err);
			error = mensajeError(err);
		} finally {
			cargando = false;
		}
	}

	// pasa a firestore las pistas que estaban escritas en ayudas.js (solo los años que faltan, no pisa lo editado)
	async function subirDelArchivo() {
		subiendo = true;
		error = '';
		try {
			await subirPistas(Object.fromEntries(paraSubir.map((a) => [a, PISTAS_ARCHIVO[a]])));
			await cargar();
		} catch (err) {
			console.error('No se pudieron subir las pistas:', err);
			error = mensajeError(err);
		} finally {
			subiendo = false;
		}
	}

	/** @param {Pistas} datos */
	async function guardar(datos) {
		if (editando === null) return;
		await guardarPistas(editando, datos);
		pistas = { ...pistas, [editando]: datos };
		editando = null;
	}

	/** @param {number} año */
	async function borrar(año) {
		if (!confirm(`¿Borrar las 3 pistas de ${año}? Ese año se va a jugar sin pistas.`)) return;
		try {
			await borrarPistas(año);
			const { [año]: _, ...resto } = pistas;
			pistas = resto;
		} catch (err) {
			console.error('No se pudo borrar:', err);
			error = mensajeError(err);
		}
	}
</script>

<section class="panel">
	<div class="barra">
		<div>
			<h1>Pistas</h1>
			<p class="resumen">{conPistas} de {años.length} años con pistas · 3 por año, de la más difícil a la más fácil</p>
		</div>
	</div>

	{#if !cargando && paraSubir.length > 0}
		<div class="aviso-subir">
			<p>
				Hay {paraSubir.length}
				{paraSubir.length === 1 ? 'año' : 'años'} con pistas en <code>ayudas.js</code> que no están en la base de datos o que están distintas. Si las subís, se pisan las de la base.
			</p>
			<button class="btn-secundario" onclick={subirDelArchivo} disabled={subiendo}>
				{subiendo ? 'Subiendo…' : 'Subir a Firestore'}
			</button>
		</div>
	{/if}

	{#if error}
		<p class="error-form" role="alert">{error}</p>
	{/if}

	{#if cargando}
		<div class="cargando"><span class="spinner"></span>Cargando pistas…</div>
	{:else}
		<TablaPistas {años} {pistas} onEditar={(a) => (editando = a)} onBorrar={borrar} />
	{/if}
</section>

{#if editando !== null}
	<Modal titulo="Pistas de {editando}" onCerrar={() => (editando = null)}>
		<FormPistas pistas={pistas[editando] ?? null} onGuardar={guardar} onCancelar={() => (editando = null)} />
	</Modal>
{/if}
