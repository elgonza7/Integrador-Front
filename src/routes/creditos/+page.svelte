<script>
	import '#lib/componentes/estilos/pagina.css';
	import '#lib/componentes/estilos/header.css';
	import '#lib/componentes/estilos/creditos.css';

	// todo lo que usamos de otros, con su licencia
	const SONIDOS = [
		{
			pack: 'Interface Sounds',
			autor: 'Kenney',
			link: 'https://kenney.nl/assets/interface-sounds',
			uso: 'hover, clicks, elegir plataforma, interruptores, acierto, error y racha'
		},
		{
			pack: 'Music Jingles (8-Bit)',
			autor: 'Kenney',
			link: 'https://kenney.nl/assets/music-jingles',
			uso: 'cuando ganás, cuando perdés y el récord'
		}
	];
</script>

<svelte:head>
	<title>Créditos · ¿En qué año?</title>
</svelte:head>

<div class="app">
	<header class="cabecera">
		<a class="logo" href="/">¿En qué <span>año</span>?</a>
		<div class="acciones">
			<a class="btn-texto" href="/">Salir</a>
		</div>
	</header>

	<main class="creditos">
		<h1>Créditos</h1>
		<p class="ayuda-creditos">Gracias a la gente que comparte su trabajo gratis. Sin ellos este juego sonaría bastante más aburrido.</p>

		<h2>Sonidos</h2>
		<ul>
			{#each SONIDOS as s (s.pack)}
				<li>
					<strong><a href={s.link} target="_blank" rel="noopener noreferrer">{s.pack}</a></strong>
					<span>por {s.autor} · licencia <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.es" target="_blank" rel="noopener noreferrer">CC0</a></span>
					<small>Lo usamos para: {s.uso}.</small>
				</li>
			{/each}
		</ul>

		<h2>Datos de los juegos</h2>
		<ul>
			<li>
				<strong><a href="https://www.igdb.com" target="_blank" rel="noopener noreferrer">IGDB</a></strong>
				<span>nombres, portadas, años y géneros</span>
			</li>
		</ul>

		<p class="gracias">¡Muchas gracias, Kenney! 💛</p>
	</main>
</div>
