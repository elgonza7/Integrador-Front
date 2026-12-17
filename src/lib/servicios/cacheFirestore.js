import { getDocs, getDocsFromCache } from 'firebase/firestore';
import { leer, guardar } from '#lib/utilidades/storage.js';

/**
 * lee una coleccion que casi no cambia. si la pedi al servidor hace menos de `ttl`,
 * la saco de la cache del navegador (no gasta lecturas de firestore)
 * @param {import('firebase/firestore').Query} consulta
 * @param {string} clave para acordarme cuando la pedi
 * @param {number} ttl en ms
 */
export async function leerConCache(consulta, clave, ttl) {
	const ultima = leer('ultimaLectura:' + clave, 0);
	if (Date.now() - ultima < ttl) {
		try {
			const snap = await getDocsFromCache(consulta);
			if (!snap.empty) return snap;
		} catch {
			// no estaba en la cache, voy al servidor
		}
	}
	const snap = await getDocs(consulta);
	guardar('ultimaLectura:' + clave, Date.now());
	return snap;
}
