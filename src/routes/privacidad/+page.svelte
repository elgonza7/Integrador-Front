<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/creditos.css';
</script>

<svelte:head>
	<title>Privacidad · ¿En qué año?</title>
</svelte:head>

<!-- google adsense pide que la pagina tenga una politica de privacidad que explique las cookies -->
<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	<main class="creditos privacidad">
		<h1>Política de privacidad</h1>
		<p class="ayuda-creditos">Qué datos usa el juego y para qué. Corto y sin letra chica.</p>

		<h2>Sin registrarte</h2>
		<p>No pedimos mail, contraseña ni datos personales. Cada navegador entra con un usuario anónimo de Firebase (de Google), que sirve solo para que tus puntajes y votos sean tuyos.</p>

		<h2>Lo que se guarda en la nube</h2>
		<p>El nombre que elijas para el ranking, tus mejores puntajes, tus votos de "Elegí tu favorito" y las partidas online mientras se juegan. Las salas y torneos se borran solos a los pocos días.</p>

		<h2>Lo que se guarda en tu navegador</h2>
		<p>Tu configuración (tema, sonido, modo hardcore), la partida en curso y una copia de la lista de juegos para que cargue más rápido. Lo borrás cuando quieras desde Configuración → "Borrar todos mis datos".</p>

		<h2>Publicidad y cookies</h2>
		<p>
			El sitio puede mostrar anuncios de Google AdSense. Google y sus socios usan cookies para mostrar anuncios según tus visitas a
			este y otros sitios. Podés desactivar los anuncios personalizados en
			<a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">la configuración de anuncios de Google</a>
			y leer más en
			<a href="https://policies.google.com/technologies/ads?hl=es" target="_blank" rel="noopener noreferrer">cómo usa Google las cookies en publicidad</a>.
		</p>

		<h2>Datos de los juegos</h2>
		<p>Los nombres, portadas y fechas vienen de IGDB. No compartimos ni vendemos ningún dato tuyo.</p>
	</main>
</div>
