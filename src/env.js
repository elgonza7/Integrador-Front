import { defineEnvVars } from '@sveltejs/kit/env';

/** @param {string | undefined} valor */
const opcional = (valor) => valor || undefined;

// las de firebase son publicas (las usa el navegador) pero no quedan escritas en el codigo,
// se cargan del .env en la compu y de las variables de entorno en vercel
const firebase = { public: true, static: true };

export const variables = defineEnvVars({
	IGDB_CLIENT_ID: { schema: opcional },
	IGDB_CLIENT_SECRET: { schema: opcional },
	FIREBASE_API_KEY: firebase,
	FIREBASE_AUTH_DOMAIN: firebase,
	FIREBASE_PROJECT_ID: firebase,
	FIREBASE_STORAGE_BUCKET: firebase,
	FIREBASE_MESSAGING_SENDER_ID: firebase,
	FIREBASE_APP_ID: firebase,
	// google adsense (opcionales): sin esto las barras muestran el espacio reservado
	FIREBASE_APPCHECK_KEY: { public: true, static: true, schema: opcional },
	ADSENSE_CLIENT: { public: true, static: true, schema: opcional },
	ADSENSE_SLOT_IZQUIERDA: { public: true, static: true, schema: opcional },
	ADSENSE_SLOT_DERECHA: { public: true, static: true, schema: opcional },
	ADSENSE_SLOT_CELU: { public: true, static: true, schema: opcional }
});
