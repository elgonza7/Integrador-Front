// baja las portadas de antes asi cuando pasas de juego ya estan en la cache del navegador
const pedidas = new Set();

/** @param {(string | null | undefined)[]} urls */
export function precargarImagenes(urls) {
	if (typeof window === 'undefined') return;
	for (const url of urls) {
		if (!url || url.startsWith('data:') || pedidas.has(url)) continue;
		pedidas.add(url);
		const img = new Image();
		img.decoding = 'async';
		img.src = url;
	}
}
