import { page } from '$app/state';

// el codigo de la sala o torneo (lo ultimo de la url). a veces cuando arranca la pagina
// page.params todavia viene vacio, asi que si pasa lo saco directo de la direccion
export function codigoDeLaUrl() {
	const desdeParams = page.params.codigo;
	const codigo = desdeParams || location.pathname.split('/').filter(Boolean).pop() || '';
	return codigo.toUpperCase();
}
