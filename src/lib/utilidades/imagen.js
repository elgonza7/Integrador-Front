// tamaño en que se guardan las portadas, el doble de lo que se ve para que quede nitido en pantallas retina
const ANCHO = 420;
const ALTO = 560;

/**
 * achica la imagen a 420x560 (3:4, como las tapas) y la devuelve en base64 para guardarla en firestore.
 * recorta igual que object-fit: cover, asi no queda estirada
 * @param {File} archivo
 * @returns {Promise<string>} algo como "data:image/webp;base64,UklGR..."
 */
export async function achicarImagen(archivo) {
	if (!archivo.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');

	const bitmap = await createImageBitmap(archivo);
	const canvas = document.createElement('canvas');
	canvas.width = ANCHO;
	canvas.height = ALTO;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('El navegador no pudo procesar la imagen.');

	// agrando hasta cubrir todo el canvas y centro, lo que sobra queda afuera
	const escala = Math.max(ANCHO / bitmap.width, ALTO / bitmap.height);
	const ancho = bitmap.width * escala;
	const alto = bitmap.height * escala;
	ctx.drawImage(bitmap, (ANCHO - ancho) / 2, (ALTO - alto) / 2, ancho, alto);
	bitmap.close();

	// webp pesa menos, si el navegador no lo soporta uso jpg
	let base64 = canvas.toDataURL('image/webp', 0.8);
	if (!base64.startsWith('data:image/webp')) base64 = canvas.toDataURL('image/jpeg', 0.85);
	return base64;
}

/**
 * cuanto pesa el texto base64 en KB, para mostrarlo en el formulario
 * @param {string} base64
 */
export const pesoKb = (base64) => Math.round((base64.length * 3) / 4 / 1024);
