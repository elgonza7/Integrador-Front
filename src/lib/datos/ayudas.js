// las pistas principales de cada año (son las que se suben a firestore desde el admin)
/** @type {Record<number, { capciosa: string, medio: string, regalada: string }>} */
export const pistas = {
    2000: {
        capciosa: "Martín Palermo, volviendo de una lesión, le hace dos goles al Real Madrid en Japón en los primeros 6 minutos.",
        medio: "El temido error informático del milenio (el Y2K) no pasó, y el mundo cambió el 1 por el 2 al escribir la fecha.",
        regalada: "En este año Sony lanzó al mercado la exitosa consola PlayStation 2."
    },
    2001: {
        capciosa: "Un anillo para gobernarlos a todos llegó por primera vez a los cines.",
        medio: "Arrancó Wikipedia, una enciclopedia en internet que podía editar cualquiera.",
        regalada: "En este año ocurrieron los atentados a las Torres Gemelas de Estados Unidos."
    },
    2002: {
        capciosa: "Un gran poder conllevó una gran taquilla para Marvel, gracias a un adolescente de Queens picado por un bicho.",
        medio: "Los billetes y monedas del euro empezaron a circular por las calles de Europa.",
        regalada: "En este año Brasil ganó su quinto Mundial, el de Corea y Japón."
    },
    2003: {
        capciosa: "Neo vuelve a ponerse los anteojos negros y pelea cuerpo a cuerpo contra cientos de clones del Agente Smith.",
        medio: "Buscando a un pequeño pez payaso, el estudio Pixar rompió todos los récords del cine de animación.",
        regalada: "En este año Néstor Kirchner asumió como presidente de Argentina."
    },
    2004: {
        capciosa: "Un estudiante de Harvard crea un anuario digital para su universidad y termina cambiando la sociedad humana para siempre.",
        medio: "CJ vuelve a su barrio en Los Santos en el juego más icónico de PlayStation 2.",
        regalada: "En este año Mark Zuckerberg fundó la red social Facebook."
    },
    2005: {
        capciosa: "'Me at the zoo', un video de apenas 19 segundos en un zoológico, dio inicio al sitio web de videos más grande del mundo.",
        medio: "Un joven Lionel Messi ganaba su primer gran título con Argentina: el Mundial Sub-20 en Holanda.",
        regalada: "En este año se lanzó la plataforma de videos YouTube."
    },
    2006: {
        capciosa: "Un pajarito azul comenzó a limitar lo que la gente podía opinar en internet a un máximo de 140 caracteres.",
        medio: "Italia gana la final del mundial de fútbol tras el famoso y dramático cabezazo de Zinedine Zidane.",
        regalada: "En este año se lanzó la primera versión de la red social Twitter (hoy X)."
    },
    2007: {
        capciosa: "'Un iPod, un teléfono y un comunicador de internet'... Steve Jobs presentó las tres cosas en un solo dispositivo de cristal y aluminio.",
        medio: "Master Chief termina su lucha en la consola Xbox 360 con el lanzamiento de Halo 3.",
        regalada: "En este año Apple lanzó al mercado su revolucionario primer iPhone."
    },
    2008: {
        capciosa: "Mientras los bancos mundiales colapsaban, nacía un veloz navegador web de colores rojo, amarillo y verde.",
        medio: "Tony Stark decía la frase 'Yo soy Iron Man', dando inicio al inmenso Universo Cinematográfico de Marvel.",
        regalada: "En este año Barack Obama fue elegido presidente de Estados Unidos."
    },
    2009: {
        capciosa: "Un loguito verde con un teléfono blanco adentro empezó a instalarse en los celulares y sepultó para siempre a los SMS.",
        medio: "Minecraft lanza su primera versión 'Classic' de la mano de Notch.",
        regalada: "En este año se lanzó la primera versión de WhatsApp."
    },
    2010: {
        capciosa: "Un filtro fotográfico vintage y un formato cuadrado iniciaron una red social de fotos que luego compraría Mark Zuckerberg.",
        medio: "España gana su primer mundial en Sudáfrica con el icónico gol de Iniesta.",
        regalada: "En este año se lanzó la primera versión de Instagram."
    },
    2011: {
        capciosa: "Fotos que se borraban solas a los 10 segundos crearon un imperio millonario marcado por un fantasmita amarillo.",
        medio: "Un dragón despertó en la helada región de Skyrim y nos robó miles de horas de vida en las consolas y PC.",
        regalada: "En este año River Plate se fue a la B por primera vez en su historia."
    },
    2012: {
        capciosa: "Según un calendario maya, el mundo se terminaba en diciembre. Spoiler: no pasó nada.",
        medio: "El baile del 'Gangnam Style' rompe por primera vez el contador histórico de reproducciones de YouTube.",
        regalada: "En este año se hicieron los Juegos Olímpicos de Londres."
    },
    2013: {
        capciosa: "Seis segundos de video en loop bastaron para crear toda una red social de comedia efímera.",
        medio: "Michael, Franklin y Trevor protagonizaron el juego de mundo abierto más lucrativo de la historia (GTA V).",
        regalada: "En este año el argentino Jorge Bergoglio fue elegido papa: el papa Francisco."
    },
    2014: {
        capciosa: "Un 7 a 1 histórico paralizó el corazón del país anfitrión en las semifinales de un mundial.",
        medio: "Amazon puso una asistente virtual de voz cilíndrica en las casas para que le hiciéramos preguntas.",
        regalada: "En este año Alemania le ganó a Argentina la final del Mundial de Brasil (¡Era por abajo, Palacio!)."
    },
    2015: {
        capciosa: "La empresa de la manzana mordida decidió salir a competirle mano a mano a la plataforma sueca Spotify.",
        medio: "River Plate volvía a ganar la Copa Libertadores después de 19 años de la mano de Marcelo Gallardo.",
        regalada: "En este año Mauricio Macri ganó el balotaje y fue elegido presidente de Argentina."
    },
    2016: {
        capciosa: "Multitudes de personas corrían físicamente por los parques del mundo mirando la pantalla del celular para cazar criaturas virtuales.",
        medio: "Después de años de memes y sufrimiento, Leonardo DiCaprio finalmente ganó su ansiado premio Oscar por 'El Renacido'.",
        regalada: "En este año se lanzó y se volvió un fenómeno mundial el juego móvil Pokémon GO."
    },
    2017: {
        capciosa: "Una cancioncita llamada 'Despacito' se volvió el video más visto de la historia de YouTube.",
        medio: "Link despertó en un mundo abierto enorme en 'Zelda: Breath of the Wild', que salió junto con una consola nueva.",
        regalada: "En este año se lanzó al mercado la consola híbrida Nintendo Switch."
    },
    2018: {
        capciosa: "Caer desde un autobús volador y construir rampas de madera desde el celular se volvió la obsesión de toda una generación.",
        medio: "River le gana a Boca la final de la Copa Libertadores más larga y dramática de la historia en Madrid (9 de diciembre).",
        regalada: "En este año se jugó el Mundial de Rusia y lo ganó Francia."
    },
    2019: {
        capciosa: "La casa del ratón de orejas gigantes decidió lanzar su propio catálogo en internet para destronar a Netflix.",
        medio: "Los Vengadores viajan en el tiempo para deshacer el chasquido de Thanos en la taquillera película 'Endgame'.",
        regalada: "En este año se lanzó la plataforma de streaming Disney+."
    },
    2020: {
        capciosa: "De repente, nos enseñaron a hacer pan de masa madre, lavarnos las manos todo el tiempo y a 'desmutear' el micrófono en las llamadas de Zoom.",
        medio: "Sony y Microsoft lanzaron al mercado la PS5 y la Xbox Series X.",
        regalada: "En este año estalló la pandemia del COVID-19 y el mundo entró en confinamiento."
    },
    2021: {
        capciosa: "Después de 28 años de sequía, un 'Fideo' colgó la pelota por arriba de un arquero en el histórico estadio Maracaná.",
        medio: "Un telescopio dorado con forma de panal de abejas fue lanzado por la NASA para ver los confines del universo (James Webb).",
        regalada: "En este año Argentina le ganó a Brasil la final de la Copa América con un golazo de Di María."
    },
    2022: {
        capciosa: "Una atajada en el minuto 123 con la pierna izquierda de un arquero marplatense detuvo el corazón de 45 millones de personas.",
        medio: "Muchachos, ahora nos volvimos a ilusionar...",
        regalada: "¡En este año Argentina ganó el Mundial de Qatar de la mano de Lionel Messi!"
    },
    2023: {
        capciosa: "Los cines del mundo se tiñeron de color rosa pastel (Barbie) contrastado con el fuego de una bomba atómica (Oppenheimer).",
        medio: "Larian Studios sorprendió al mundo de los videojuegos lanzando Baldur's Gate 3 y llevándose el premio al juego del año.",
        regalada: "En este año Javier Milei ganó las elecciones y fue elegido presidente de Argentina."
    },
    2024: {
        capciosa: "La empresa creadora del iPhone vendió unas antiparras de realidad mixta carísimas que la gente usaba hasta manejando su auto.",
        medio: "Argentina se consagra bicampeón de América tras ganarle a Colombia la final en Estados Unidos.",
        regalada: "En este año Apple lanzó al mercado sus gafas de realidad mixta, las Vision Pro."
    },
    2025: {
        capciosa: "Una inteligencia artificial china (DeepSeek) hizo temblar la bolsa de Estados Unidos en enero.",
        medio: "Nintendo sacó la sucesora de su consola híbrida, con controles que se enganchan con imanes.",
        regalada: "En este año murió el papa Francisco y lo reemplazó León XIV."
    },
    2026: {
        capciosa: "Se cumple exactamente un siglo desde que John Logie Baird logró mostrar la primera imagen difusa en una pantalla de tubo.",
        medio: "Estados Unidos cumplió 250 años de su independencia.",
        regalada: "En este año se jugó el Mundial de Estados Unidos, México y Canadá, el primero con 48 selecciones."
    }
};

// pistas de mas para cada año. en cada partida sale una al azar (y primero las que no viste),
// asi no te las aprendes de memoria
/** @type {Record<number, { capciosa: string[], medio: string[], regalada: string[] }>} */
export const pistasExtra = {
    2000: {
        capciosa: [
            "Unos muñequitos que comían, dormían y a veces se prendían fuego llegaron a las PC: The Sims.",
            "Russell Crowe gritaba '¿No se divierten?' en una arena romana en 'Gladiador'."
        ],
        medio: [
            "Chacho Álvarez renunció a la vicepresidencia del gobierno de De la Rúa.",
            "Los Juegos Olímpicos se hicieron en Sídney, Australia."
        ],
        regalada: ["En este año arrancó el famoso 'año 2000', el del pánico del Y2K."]
    },
    2001: {
        capciosa: [
            "Un ogro verde que vivía en un pantano se volvió el favorito de chicos y grandes: Shrek.",
            "Apple prometió '1000 canciones en tu bolsillo' con un aparatito blanco con ruedita, el iPod."
        ],
        medio: [
            "Microsoft entró al mundo de las consolas con una caja negra y una X verde.",
            "Estalló la crisis del corralito en Argentina."
        ],
        regalada: [
            "En este año De la Rúa renunció y se fue de la Casa Rosada en helicóptero.",
            "En este año se estrenó la primera película de Harry Potter."
        ]
    },
    2002: {
        capciosa: [
            "Ronaldo se cortó el pelo con un flequillo triangular rarísimo y terminó siendo el goleador del Mundial.",
            "Frodo y Sam siguieron su viaje en 'Las dos torres'."
        ],
        medio: [
            "Argentina quedó afuera del Mundial en primera ronda con Bielsa de técnico.",
            "Se terminó el 1 a 1 y el dólar se disparó en Argentina, con Duhalde de presidente."
        ],
        regalada: ["En este año se jugó el Mundial de Corea y Japón."]
    },
    2003: {
        capciosa: [
            "Un pirata medio borracho y con los ojos delineados, Jack Sparrow, apareció por primera vez en el cine.",
            "Un millonario ruso compró el Chelsea y el fútbol inglés nunca volvió a ser igual."
        ],
        medio: [
            "Estados Unidos invadió Irak.",
            "El transbordador espacial Columbia se desintegró al volver a la Tierra."
        ],
        regalada: [
            "En este año Menem ganó la primera vuelta, pero no se presentó al balotaje.",
            "En este año se estrenó 'Buscando a Nemo'."
        ]
    },
    2004: {
        capciosa: [
            "Un avión se estrella en una isla misteriosa y arranca una serie llena de números raros: Lost.",
            "Argentina ganó por primera vez el oro olímpico en fútbol, y también en básquet."
        ],
        medio: [
            "Nintendo sacó una portátil con dos pantallas, una de ellas táctil.",
            "El 30 de diciembre se incendió el boliche República Cromañón en Buenos Aires."
        ],
        regalada: ["En este año se hicieron los Juegos Olímpicos de Atenas."]
    },
    2005: {
        capciosa: [
            "Batman volvió al cine de la mano de Christopher Nolan en 'Batman Inicia'.",
            "Arrancó la versión yanqui de 'The Office', la serie de la oficina con el peor jefe del mundo."
        ],
        medio: [
            "Microsoft lanzó la Xbox 360, un año antes que la competencia.",
            "El huracán Katrina inundó Nueva Orleans."
        ],
        regalada: ["En este año salió la Xbox 360."]
    },
    2006: {
        capciosa: [
            "Plutón dejó de ser un planeta.",
            "Tu abuela se puso a jugar al bowling moviendo un control con forma de control remoto."
        ],
        medio: [
            "Argentina quedó afuera del Mundial por penales contra Alemania (el papelito de Lehmann).",
            "Sony lanzó la PlayStation 3."
        ],
        regalada: [
            "En este año salieron la Wii y la PlayStation 3.",
            "En este año Italia ganó el Mundial de Alemania."
        ]
    },
    2007: {
        capciosa: [
            "Se publicó el último libro de Harry Potter, 'Las Reliquias de la Muerte'.",
            "Los Simpson tuvieron por fin su película en el cine."
        ],
        medio: [
            "Boca ganó su sexta Copa Libertadores con Riquelme como figura.",
            "Cristina Fernández ganó las elecciones presidenciales por primera vez."
        ],
        regalada: ["En este año Cristina Kirchner fue elegida presidenta por primera vez."]
    },
    2008: {
        capciosa: [
            "El Joker de Heath Ledger dejó a todos helados en 'Batman: El caballero de la noche'.",
            "Apple abrió una tienda para bajar aplicaciones al celular: la App Store."
        ],
        medio: [
            "En Argentina explotó el conflicto con el campo por la resolución 125.",
            "Argentina volvió a ganar el oro olímpico en fútbol, esta vez con Messi y Riquelme."
        ],
        regalada: [
            "En este año se hicieron los Juegos Olímpicos de Pekín.",
            "En este año se lanzó la primera versión de Google Chrome."
        ]
    },
    2009: {
        capciosa: [
            "Unos seres azules y altísimos de un planeta llamado Pandora rompieron la taquilla en 3D.",
            "Por una gripe que venía de los chanchos se suspendieron las clases en invierno."
        ],
        medio: [
            "Maradona era el técnico de la Selección y la clasificó al Mundial sufriendo hasta el final.",
            "Michael Jackson murió en junio y el mundo entero lo despidió."
        ],
        regalada: [
            "En este año murió Michael Jackson.",
            "En este año se estrenó 'Avatar' de James Cameron."
        ]
    },
    2010: {
        capciosa: [
            "Apple presentó una tablet que muchos decían que era 'un iPhone gigante'.",
            "33 mineros quedaron atrapados en Chile y los sacaron con una cápsula después de 69 días."
        ],
        medio: [
            "Argentina cumplió 200 años con un festejo enorme en la avenida 9 de Julio.",
            "Murió Néstor Kirchner, en octubre."
        ],
        regalada: [
            "En este año se jugó el Mundial de Sudáfrica, el de las vuvuzelas.",
            "En este año Argentina festejó el Bicentenario."
        ]
    },
    2011: {
        capciosa: [
            "El último capítulo de Harry Potter llegó a los cines y se terminó la saga.",
            "Un juego de bloques y creepers salió de la beta y tuvo su versión 1.0."
        ],
        medio: [
            "Murió Steve Jobs, el fundador de Apple.",
            "Un terremoto y un tsunami en Japón dañaron la central nuclear de Fukushima."
        ],
        regalada: [
            "En este año Cristina Kirchner fue reelegida con el 54% de los votos.",
            "En este año se lanzó la primera versión de Snapchat."
        ]
    },
    2012: {
        capciosa: [
            "Un paracaidista saltó desde la estratósfera y rompió la barrera del sonido en caída libre.",
            "Los Vengadores se juntaron por primera vez en el cine."
        ],
        medio: [
            "Un robot llamado Curiosity aterrizó en Marte.",
            "Se hundió el crucero Costa Concordia frente a las costas de Italia."
        ],
        regalada: ["En este año se lanzó Google Drive."]
    },
    2013: {
        capciosa: [
            "Todos cantaban 'Libre soy' por culpa de 'Frozen'.",
            "Edward Snowden contó que Estados Unidos espiaba a medio mundo."
        ],
        medio: [
            "Sony y Microsoft lanzaron consolas nuevas casi al mismo tiempo, en noviembre.",
            "Una inundación terrible golpeó a la ciudad de La Plata en abril."
        ],
        regalada: [
            "En este año salieron la PlayStation 4 y la Xbox One.",
            "En este año se lanzó la red social de videos cortos Vine."
        ]
    },
    2014: {
        capciosa: [
            "Medio mundo se tiraba un balde de agua helada en la cabeza y lo subía a las redes.",
            "'Interstellar' nos hizo llorar con agujeros negros y una biblioteca en cinco dimensiones."
        ],
        medio: [
            "San Lorenzo ganó su primera Copa Libertadores.",
            "Rusia se anexó la península de Crimea."
        ],
        regalada: ["En este año se jugó el Mundial de Brasil."]
    },
    2015: {
        capciosa: [
            "Un vestido azul y negro (¿o era blanco y dorado?) dividió a internet.",
            "Volvió Star Wars al cine con 'El despertar de la Fuerza'."
        ],
        medio: [
            "Chile le ganó a Argentina la final de la Copa América por penales.",
            "La marcha 'Ni Una Menos' llenó las calles de Argentina por primera vez."
        ],
        regalada: ["En este año se lanzó Apple Music."]
    },
    2016: {
        capciosa: [
            "Unos chicos en bici, un monstruo y otra dimensión: se estrenó 'Stranger Things'.",
            "El Leicester, un equipo chico, salió campeón de la Premier League."
        ],
        medio: [
            "Los británicos votaron irse de la Unión Europea (el Brexit).",
            "Donald Trump ganó las elecciones de Estados Unidos por primera vez."
        ],
        regalada: [
            "En este año Argentina ganó su primera Copa Davis.",
            "En este año Chile le volvió a ganar a Argentina la final de la Copa América, la del Centenario."
        ]
    },
    2017: {
        capciosa: [
            "Caer en una isla con 99 personas más y ser el último en pie se volvió furor en PC con PUBG.",
            "Un eclipse total de sol cruzó Estados Unidos de costa a costa."
        ],
        medio: [
            "Desapareció el submarino ARA San Juan.",
            "Pixar estrenó 'Coco' y todos lloramos con 'Recuérdame'."
        ],
        regalada: ["En este año salió 'Zelda: Breath of the Wild'."]
    },
    2018: {
        capciosa: [
            "Thanos chasqueó los dedos y medio universo se hizo polvo en 'Infinity War'.",
            "Arthur Morgan cabalgó por el Lejano Oeste en 'Red Dead Redemption 2'."
        ],
        medio: [
            "Argentina perdió 4 a 3 con Francia en octavos del Mundial.",
            "El Senado rechazó la ley del aborto después de la 'marea verde'."
        ],
        regalada: ["En este año se lanzó Fortnite para celulares."]
    },
    2019: {
        capciosa: [
            "Se vio por primera vez una foto real de un agujero negro.",
            "Se quemó el techo de la catedral de Notre Dame, en París."
        ],
        medio: [
            "'Game of Thrones' terminó con un final que no le gustó a casi nadie.",
            "Alberto Fernández ganó las elecciones presidenciales en Argentina."
        ],
        regalada: ["En este año se estrenó 'Avengers: Endgame'."]
    },
    2020: {
        capciosa: [
            "Todos se acusaban de ser 'el impostor' en un jueguito de astronautas.",
            "Unos mapaches te cobraban la hipoteca de tu casa en una isla, y eso nos salvó la cuarentena."
        ],
        medio: [
            "Murió Diego Maradona, en noviembre.",
            "Kobe Bryant murió en un accidente de helicóptero."
        ],
        regalada: ["En este año murió Diego Armando Maradona."]
    },
    2021: {
        capciosa: [
            "Un barco gigante se quedó trabado y bloqueó el canal de Suez.",
            "Una serie coreana de juegos infantiles mortales fue lo más visto de Netflix."
        ],
        medio: [
            "Messi se fue del Barcelona al PSG.",
            "Facebook le cambió el nombre a la empresa: ahora se llama Meta."
        ],
        regalada: ["En este año Messi ganó su primer título con la Selección mayor, la Copa América."]
    },
    2022: {
        capciosa: [
            "Elon Musk compró Twitter.",
            "A fin de año salió una inteligencia artificial que charlaba como una persona: ChatGPT."
        ],
        medio: [
            "Murió la reina Isabel II.",
            "Rusia invadió Ucrania."
        ],
        regalada: ["En este año se jugó el Mundial de Qatar, el primero en noviembre y diciembre."]
    },
    2023: {
        capciosa: [
            "Un plomero bigotudo y su hermano llegaron al cine, y Bowser le cantaba 'Peaches' a la princesa.",
            "Messi se fue a jugar a Estados Unidos, al Inter Miami."
        ],
        medio: [
            "Messi ganó su octavo Balón de Oro.",
            "OpenAI lanzó GPT-4, su modelo más avanzado hasta ese momento."
        ],
        regalada: ["En este año 'Barbie' y 'Oppenheimer' se estrenaron el mismo día."]
    },
    2024: {
        capciosa: [
            "Un mono guerrero salido de una novela china ('Black Myth: Wukong') vendió millones de copias en días.",
            "Un robotito de PlayStation, Astro Bot, se llevó el premio al juego del año."
        ],
        medio: [
            "Donald Trump ganó las elecciones de Estados Unidos por segunda vez.",
            "Los Juegos Olímpicos se hicieron en París."
        ],
        regalada: ["En este año se hicieron los Juegos Olímpicos de París."]
    },
    2025: {
        capciosa: [
            "Se jugó el primer Mundial de Clubes con 32 equipos, en Estados Unidos.",
            "Un juego francés de una expedición y pintores misteriosos, 'Clair Obscur: Expedition 33', arrasó con los premios."
        ],
        medio: [
            "'Hollow Knight: Silksong' salió por fin, después de años de espera.",
            "Rockstar volvió a atrasar GTA VI, que tenía que salir este año."
        ],
        regalada: ["En este año salió la Nintendo Switch 2."]
    },
    2026: {
        capciosa: [
            "Se hicieron los Juegos Olímpicos de invierno en Milán y Cortina d'Ampezzo."
        ],
        medio: [
            "Se cumplieron cien años de la primera demostración de la televisión (1926)."
        ],
        regalada: ["En este año se jugó un Mundial repartido en tres países: México, Canadá y Estados Unidos."]
    }
};
