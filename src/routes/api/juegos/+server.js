import { json } from '@sveltejs/kit';
import { configurado, juegosIgdb } from '#lib/server/igdb.js';

export async function GET() {
	if (!configurado) {
		return json({ error: 'Faltan IGDB_CLIENT_ID / IGDB_CLIENT_SECRET en el .env' }, { status: 503 });
	}
	try {
		const juegos = await juegosIgdb();
		return json({ juegos }, {
			// s-maxage: vercel la guarda en su cdn 6 horas, asi casi nunca se le pega a igdb
			headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' }
		});
	} catch (error) {
		console.error('[IGDB]', error);
		return json({ error: 'No se pudo consultar IGDB' }, { status: 502 });
	}
}
