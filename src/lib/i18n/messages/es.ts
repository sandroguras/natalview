import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.yod',

	'bodies.vesta',
	'bodies.juno',
	'bodies.ceres',
	'form.autoOrb',
	'pair.numbered',
	'signs[0]',
	'signs[4]',
	'signs[5]',
	'signs[6]',
	'form.tropical',
	'bodies.venus',
	'bodies.lilith',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.cardinal',
	'table.modes.mutable',
	'home.single',
	'vedic.d9',
	'vedic.table.nakshatra',
	'vedic.table.pada',
	// "Venus naciente": the planet, then the word for the line, as in English.
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	'dayDashboard.calendar.maya',
	'dayDashboard.eclipses.title',
	'dayDashboard.eclipses.total',
	'dayDashboard.eclipses.penumbral',
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'dayDashboard.observer.east',
	'wheelLayers.vedic'
];

const chartPrivacy =
	'Usamos Claude donde está disponible y DeepSeek en las demás regiones. Las cartas se calculan en tu navegador. Para una lectura con IA, enviamos al proveedor de IA los datos calculados de la carta, sin nombres ni datos de nacimiento. Si haces una pregunta, solo se añade el texto completo de esa pregunta. No guardamos cartas ni lecturas en nuestros servidores. Cualquiera que tenga el enlace de una carta puede ver los datos de nacimiento que contiene.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km al este de la ciudad` : `${km} km al oeste de la ciudad`;

const es: Messages = {
	head: {
		social: '¿En qué signo estaba la Luna cuando naciste? Calcula tu carta natal gratis y descubre también tu ascendente.',
		title: 'Carta natal gratis: calcula tu carta astral | NatalView',
		description:
			'Calcula tu carta natal gratis con tu fecha, hora y lugar de nacimiento. Descubre cómo se interpretan el Sol, la Luna y el ascendente en tu carta astral.'
	},
	notFound: {
		title: 'Página no encontrada',
		heading: 'Esta página no está en el cielo',
		lede: 'Puede que el enlace sea antiguo o tenga un error. Tus cartas guardadas siguen en este navegador.',
		home: 'Volver a tu carta',
		or: 'o abre',
		error: 'Algo salió mal',
		errorLede: 'Inténtalo de nuevo en un momento. Tus cartas guardadas siguen en este navegador.'
	},
	hero: {
		titleBefore: 'El cielo,',
		titleAccent: 'en el momento',
		titleAfter: 'en que llegaste.',
		lede: 'Calcula gratis tu carta natal, con una lectura en palabras sencillas. También puedes descargarla para usarla con tu propia IA.',
		pairTitleBefore: 'Dos cielos,',
		pairTitleAccent: 'uno junto al otro.',
		pairLede: 'Calculadora de sinastría gratis: compara tu carta natal con la de alguien que te importa.'
	},
	home: {
		tabsLabel: 'Carta natal, compatibilidad, carta védica o mapa de astrocartografía',
		otherTools: 'Otras herramientas',
		single: 'Natal',
		pair: 'Pareja',
		vedic: 'Védica',
		map: 'Mapa',
		singleFull: 'Carta natal',
		pairFull: 'Compatibilidad',
		vedicFull: 'Carta védica (Jyotish)',
		mapFull: 'Mapa de astrocartografía'
	},
	header: {
		themeToggle: 'Cambiar entre modo claro y oscuro',
		light: 'Claro',
		dark: 'Oscuro',
		language: 'Idioma',
		blog: 'Blog'
	},
	form: {
		date: 'Fecha',
		dateFormatHint: 'DD.MM.AAAA',
		datePlaceholder: 'DD.MM.AAAA',
		noSuchDate: 'Esa fecha no existe',
		badDay: 'Día: de 01 a 31',
		badMonth: 'Mes: de 01 a 12',
		calendar: 'Elegir la fecha en un calendario',
		calendarTitle: 'Elegir en el calendario',
		time: 'Hora',
		unknownTime: 'No sé la hora de nacimiento',
		future: 'Esa fecha está en el futuro. Introduce una fecha de nacimiento hasta hoy.',
		tooEarly: 'Calculamos cartas para nacimientos desde 1900 en adelante.',
		offsetLabel: 'Diferencia con UTC',
		offsetSave: 'guardar',
		offsetCancel: 'cancelar',
		offsetEdit: 'editar',
		offsetReset: 'restablecer',
		offsetFormatError: 'Usa un formato como +04:00 o -05:30.',
		offsetSetByYou: 'fijada por ti',
		offsetLmt: 'hora media local',
		offsetDst: 'horario de verano',
		pre1970: 'Revisa la diferencia con UTC para nacimientos antes de 1970',
		lmtNote: 'Antes de los husos horarios, los relojes seguían al sol. Para este lugar usamos la hora media local.',
		limitedTesting: 'Este año se ha probado poco. Aun así, las posiciones deberían ser precisas.',
		overlap: (tz: string) =>
			`Esta hora ocurrió dos veces en ${tz} porque se atrasaron los relojes. ¿Cuál de las dos?`,
		overlapFirst: (offset: string) => `La primera (${offset})`,
		overlapSecond: (offset: string) => `La segunda (${offset})`,
		gap: 'Aquí se adelantaron los relojes, así que esta hora no existió.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Introduce una fecha de nacimiento entre el 1 de enero de 1900 y hoy.',
		settings: 'Ajustes',
		advanced: 'Ajustes avanzados',
		resetAdvanced: 'Restablecer',
		orbs: 'Aspectos y orbes',
		orbHint:
			'El orbe es el margen permitido respecto al ángulo exacto. En modo automático se usan los límites habituales para cada par de cuerpos.',
		autoOrb: 'Auto',
		asteroids: 'Asteroides',
		customAdvanced: 'Personalizados',
		zodiac: 'Zodiaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Signos enteros',
			koch: 'Koch',
			equal: 'Iguales',
			porphyry: 'Porfirio',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo verdadero',
		cast: 'Calcular mi carta'
	},
	place: {
		label: 'Lugar de nacimiento',
		placeholder: 'Sevilla o Buenos Aires',
		formerly: (name: string) => `antes ${name}`,
		also: (name: string) => `también ${name}`,
		noMatch: 'Sin resultados. Prueba otra forma de escribirlo o introduce coordenadas.',
		useCoordinates: 'Introducir coordenadas',
		useCity: 'Buscar por ciudad',
		latitude: 'Latitud',
		latitudePlaceholder: 'Latitud, p. ej. 38.72',
		longitude: 'Longitud',
		longitudePlaceholder: 'Longitud, p. ej. -9.14',
		timeZone: 'Zona horaria',
		useThese: 'Usar estas',
		loadError: 'No se pudieron cargar los lugares. Revisa tu conexión o introduce coordenadas.',
		rangeError: 'La latitud debe estar entre −90 y 90, y la longitud entre −180 y 180.'
	},
	blocker: {
		date: 'Introduce tu fecha de nacimiento.',
		time: 'Introduce tu hora de nacimiento o marca “No sé la hora de nacimiento”.',
		place: 'Elige tu lugar de nacimiento entre las sugerencias.'
	},
	errors: {
		engine: 'El motor de cálculo no se ha cargado. Vuelve a cargar la página.',
		linkPlace: 'No hemos encontrado el lugar de este enlace. Introduce los datos abajo.',
		timeZone:
			'No hemos podido determinar la zona horaria de este lugar. Prueba a introducir a mano la diferencia con UTC.',
		calculation: 'Algo salió mal al calcular esta carta. Inténtalo de nuevo.'
	},
	result: {
		sun: 'Sol',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Carta compartida',
		mismatch: 'Algo no cuadra en este cálculo',
		polarHouses: 'Placidus no está definido tan lejos del ecuador, así que se muestran las casas Porfirio.',
		unknownTime:
			'Hora de nacimiento desconocida: la Luna puede variar hasta 7°, y las casas y el Ascendente quedan ocultos.',
		readingFocus: 'Enfoque de la lectura',
		imageError: 'No se pudo crear la imagen. Prueba con el archivo de texto.'
	},
	buttons: {
		download: 'Descargar',
		preparingImage: 'Preparando imagen…',
		share: 'Compartir',
		copyLink: 'Copiar enlace',
		copied: 'Copiado',
		deep: 'Lectura profunda, próximos 12 meses',
		makeOwn: 'Haz tu propia carta',
		editDetails: 'Editar datos',
		gotIt: 'Entendido'
	},
	download: {
		image: 'Imagen',
		imageSub: 'PNG · rueda y tabla',
		text: 'Texto para la IA',
		textSub: '.txt · carta y prompt'
	},
	share: {
		on: (network: string) => `Compartir en ${network}`,
		moreApps: 'Más apps',
		privacy: 'Cualquiera con el enlace ve estos datos de nacimiento.',
		saved: 'Imagen guardada',
		savedDrop: 'Imagen guardada. Arrástrala a tu publicación',
		pasteNote: (keys: string) => `Imagen copiada. Pulsa ${keys} en la publicación`,
		sheetHint: 'Se abrirá el menú para compartir de tu teléfono: elige ahí la app',
		desktopHint: (keys: string) => `La imagen está copiada: pulsa ${keys} en la publicación`,
		formatLabel: 'Formato de imagen',
		formatTall: 'Estándar',
		formatInstagram: '4:5 para Instagram',
		downloadImage: 'Descargar imagen',
		nativeTitle: 'Mi carta natal',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Ocultar datos de nacimiento',
		incognitoHint: 'Sin enlace, fecha, hora ni lugar de nacimiento',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Datos de nacimiento ocultos'
	},
	deep: {
		title: 'Lectura profunda',
		body: 'Próximamente. Estamos viendo si a la gente le interesa. No se te ha cobrado nada.',
		hint: 'Mientras tanto, “Obtener mi lectura” te escribe gratis una lectura aquí mismo.'
	},
	question: {
		button: 'Hazle una pregunta a tu carta',
		buttonOf: (name: string) => `Pregunta sobre la carta de ${name}`,
		left: (n: number) => (n === 1 ? 'Te queda 1 pregunta gratis' : `Te quedan ${n} preguntas gratis`),
		noneLeft: 'Por ahora no te quedan preguntas gratis',
		title: 'Pregúntale a tu carta',
		titleOf: (name: string) => `Pregunta sobre la carta de ${name}`,
		label: 'Tu pregunta',
		placeholder: 'Por ejemplo: ¿por qué me cuesta bajar el ritmo?',
		placeholderOther: 'Por ejemplo: ¿qué ayuda a esta persona a sentirse en paz?',
		examplesLabel: 'O elige una:',
		examples: [
			'¿Qué tipo de trabajo me va bien?',
			'¿Qué necesito en el amor?',
			'¿Cómo recargo mejor las energías?'
		],
		examplesOther: [
			'¿Qué tipo de trabajo le va bien a esta persona?',
			'¿Qué necesita esta persona en el amor?',
			'¿Cómo recarga mejor las energías esta persona?'
		],
		ask: 'Preguntar',
		privacy: {
			claude: 'Tu pregunta y la carta (las posiciones de los planetas, nunca un nombre) se envían a Claude para escribir la respuesta. NatalView no guarda estos datos. No escribas nada que no quieras enviar.',
			deepseek:
				'Tu pregunta y la carta (las posiciones de los planetas, nunca un nombre) se envían a DeepSeek para escribir la respuesta. DeepSeek puede procesar estos datos en China. NatalView no los guarda. No escribas nada que no quieras enviar.'
		},
		notice: 'No guardamos las respuestas. Copia una si quieres conservarla.',
		asked: 'Tu pregunta',
		short: 'En pocas palabras',
		writing: 'Escribiendo la respuesta…',
		limit: 'Ya usaste las 3 preguntas gratis. Puedes hacer otra pregunta gratis 24 horas después de cada respuesta. Mientras tanto, puedes seguir preguntando a nuestro bot de Telegram.',
		limitBot: 'Preguntar en Telegram'
	},
	bot: {
		title: 'Tu carta en Telegram',
		sub: 'Guárdala en nuestro bot y hazle preguntas',
		pairTitle: 'Compatibilidad en Telegram',
		pairSub: 'Una lectura completa de compatibilidad en nuestro bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Lectura',
		year: 'Año',
		free: 'Obtener mi lectura gratis',
		privacy: { claude: 'Cómo usa Claude tu carta', deepseek: 'Cómo usa DeepSeek tu carta' },
		compatibility: 'Ver compatibilidad',
		add: 'Añadir a otra persona',
		telegram: 'Abrir en Telegram',
		edit: 'Editar datos de nacimiento'
	},
	reading: {
		get: 'Obtener mi lectura',
		open: 'Abrir mi lectura',
		getPair: 'Obtener la lectura de compatibilidad',
		openPair: 'Abrir la lectura de compatibilidad',
		sub: (topic: string) => `escrita aquí, solo para ti: ${topic}`,
		privacy: {
			claude: 'Tu carta (las posiciones de los planetas, nunca tu nombre) se envía a Claude para escribir la lectura. NatalView no guarda estos datos.',
			deepseek:
				'Tu carta (las posiciones de los planetas, nunca tu nombre) se envía a DeepSeek para escribir la lectura. DeepSeek puede procesar estos datos en China. NatalView no los guarda.'
		},
		title: (topic: string) => `Tu lectura · ${topic}`,
		titlePair: (topic: string) => `Compatibilidad · ${topic}`,
		close: 'Cerrar',
		notice: 'No guardamos tu lectura. Si sales de esta página o la recargas, se pierde, así que guárdala antes de irte.',
		writing: 'Escribiendo tu lectura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Miramos el Sol, la Luna y los planetas…',
			'Leemos los aspectos entre los planetas…',
			'Vemos cómo se apoyan los planetas entre sí…',
			'Notamos dónde tiran en direcciones opuestas…',
			'Buscamos los temas más fuertes…'
		],
		strengths: 'Fortalezas',
		watchOut: 'A tener en cuenta',
		summary: 'En un párrafo',
		disclaimer: 'Una carta natal es un lenguaje simbólico para reflexionar, no un destino escrito.',
		keep: 'Guarda una copia antes de salir de la página.',
		copy: 'Copiar texto',
		copied: 'Copiado',
		save: 'Guardar como .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiar',
		saveShort: 'Guardar',
		more: 'Lee otra faceta de tu carta',
		morePair: 'Otra faceta de esta relación',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Las lecturas aquí son gratuitas. Si esta te ha servido:',
		busy: 'Ya has pedido muchas lecturas por ahora. Vuelve más tarde.',
		unavailable: 'Las lecturas están descansando ahora mismo. Inténtalo más tarde.',
		stopped: 'La lectura se cortó antes de tiempo.',
		retry: 'Intentar de nuevo',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	patterns: {
		title: 'Patrones de aspectos',
		empty: 'No se encontraron patrones con estos ajustes.',
		minor: 'Orbe de aspectos menores',
		off: 'No',
		method: 'Del Sol a Plutón. Los aspectos mayores usan los ajustes de tu carta. Los ángulos adicionales son 72°, 135°, 144° y 150°.',
		orb: 'Orbe',
		aspect: 'Aspecto',
		grandTrine: 'Gran trígono',
		tSquare: 'T cuadrada',
		grandCross: 'Gran cruz',
		yod: 'Yod',
		kite: 'Cometa',
		mysticRectangle: 'Rectángulo místico',
		pentagram: 'Pentagrama',
		hexagram: 'Hexagrama',
		minorTrine: 'Trígono menor',
		cradle: 'Cuna',
		hammer: 'Martillo de Thor',
		boomerang: 'Bumerán',
		wedge: 'Cuña'
	},
	returns: {
		title: 'Retornos planetarios',
		planet: 'Planeta',
		anchor: 'Buscar en torno a',
		earlier: 'Retornos anteriores',
		later: 'Retornos posteriores',
		searching: 'Buscando retornos…',
		empty: 'No se encontraron retornos en este intervalo.',
		failure: 'No se pudieron calcular los retornos. Prueba con otra fecha.',
		approximate:
			'Hora de nacimiento desconocida. Las horas de los retornos son aproximadas. Las casas y los ángulos están ocultos.',
		method: 'Cada paso marca un retorno a la longitud natal. Las cartas usan el lugar de nacimiento. Las horas están en UTC.',
		direct: 'Movimiento directo',
		retrograde: 'Movimiento retrógrado',
		natal: 'Carta natal',
		both: 'Ambas',
		returned: 'Carta de retorno'
	},
	releasing: {
		earlier: 'Período anterior',
		later: 'Período siguiente',
		title: 'Liberación zodiacal',
		spirit: 'Lote del Espíritu',
		fortune: 'Lote de la Fortuna',
		level: 'Nivel',
		bond: 'Liberación del vínculo',
		year: 'Duración del año',
		days: 'días',
		method: 'Cada fila divide el período seleccionado en la fila superior. Elige un signo para ir a su primer minuto.',
		chart: 'Cielo en el momento seleccionado',
		outside: 'El momento seleccionado está fuera del rango de las efemérides.',
		unknown: 'Introduce una hora de nacimiento para ver los períodos y el cielo en un momento seleccionado.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Nacimiento diurno',
		night: 'Nacimiento nocturno',
		order: 'Orden nocturno',
		early: 'Nodos después de Marte',
		late: 'Nodos después de Mercurio',
		major: 'Período mayor',
		minor: 'Subperíodo',
		method: 'El ciclo se repite cada 75 años. Cada período planetario tiene siete partes iguales. Los nodos lunares no tienen subperíodos.',
		north: 'Nodo Norte',
		south: 'Nodo Sur'
	},
	dayDashboard: {
		calendar: {
			title: 'Calendarios',
			maya: 'Maya',
			more: 'Más calendarios',
			personal: 'Día personal',
			method: 'Cómo se calcula',
			explain:
				'Suma las cifras de tu mes y día de nacimiento a las de la fecha elegida. Repite la suma hasta que quede una sola cifra.',
			numerology: 'Numerología',
			civil: 'Cambio de fecha a medianoche · Calendario islámico civil'
		},
		patterns: {
			rose: 'Rosa planetaria',
			threads: 'Hilos del tiempo',
			earth: 'Tierra',
			sun: 'Sol',
			projection: 'Punto de observación',
			rotation: 'Rotación',
			tilt: 'Inclinación',
			approaches: 'Máximos acercamientos',
			reset: 'Restablecer la vista',
			roseHelp: 'Ocho años de movimiento. Selecciona un acercamiento para mover el reloj a ese momento.',
			threadHelp: 'Arrastra hacia los lados para girar o en vertical para moverte por el tiempo.',
			threadsDate: 'Fecha seleccionada',
			distance: 'Distancia a la Tierra en UA'
		},
		differentHouse: 'Planetas en otra casa',
		birthDate: 'Fecha de nacimiento',
		title: 'Panel del día',
		active: 'Aspectos activos',
		upcoming: 'Tránsitos exactos · de Júpiter a Plutón',
		empty: 'No hay tránsitos exactos en los próximos 365 días.',
		life: 'Días desde el nacimiento',
		illuminated: 'Iluminada',
		balance: 'Equilibrio de aspectos',
		none: 'Ninguno',
		nextYear: 'Próximos 365 días',
		stations: 'Cambios de dirección',
		houses: 'Planetas lentos en las casas natales',
		direct: 'Directo',
		retrograde: 'Retrógrado',
		unknownHouses: 'Se necesita la hora de nacimiento para mostrar las casas natales.',
		noChanges: 'Sin cambios en este período',
		eclipses: {
			title: 'Eclipses',
			note: 'Máximo global · La visibilidad depende del lugar',
			solar: 'Eclipse solar',
			lunar: 'Eclipse lunar',
			total: 'Total',
			partial: 'Parcial',
			annular: 'Anular',
			hybrid: 'Híbrido',
			penumbral: 'Penumbral',
			empty: 'Sin eclipses en este período'
		},
		observer: {
			sky: 'Cielo local',
			place: 'Lugar de la carta',
			hour: 'Hora planetaria',
			rise: 'Salida del sol',
			set: 'Puesta del sol',
			day: 'Día',
			night: 'Noche',
			above: 'Sobre el horizonte',
			below: 'Bajo el horizonte',
			altitude: 'Altura',
			azimuth: 'Acimut',
			north: 'N',
			south: 'S',
			east: 'E',
			west: 'O',
			unavailable: 'Para calcular las horas planetarias, el sol debe salir y ponerse en el ciclo diario.',
			note: 'Horizonte geométrico · Sin refracción ni relieve'
		}
	},
	wheelView: {
		zoomIn: 'Acercar',
		zoomOut: 'Alejar',
		fit: 'Restablecer vista',
		pan: 'Arrastra o usa las flechas del teclado para desplazarte.',
		inward: 'Mover hacia dentro',
		outward: 'Mover hacia fuera',
		order: 'Orden de capas',
		appearance: 'Apariencia',
		classic: 'Clásico',
		luminous: 'Luminoso',
		contrast: 'Contraste'
	},
	wheelLayers: {
		title: 'Capas de la rueda',
		gates: 'Diseño Humano',
		numerology: 'Numerología',
		chinese: 'Zodiaco chino',
		hebrew: 'Meses hebreos',
		vedic: 'Nakshatras',
		tarot: 'Decanatos del tarot',
		reset: 'Quitar capas',
		unavailable: 'No disponible',
		animals: [
			'Tigre',
			'Conejo',
			'Dragón',
			'Serpiente',
			'Caballo',
			'Cabra',
			'Mono',
			'Gallo',
			'Perro',
			'Cerdo',
			'Rata',
			'Buey'
		],
		suits: ['Bastos', 'Oros', 'Espadas', 'Copas']
	},
	timingTools: {
		pin: 'Fijar',
		pinned: 'Fijados',
		pinPanel: 'Fijar panel',
		unpinPanel: 'Desfijar panel',
		iconsOnly: 'Solo iconos',
		paneWidth: 'Ancho del panel principal',
		paneHeight: 'Altura de la vista previa superior',
		paneReset:
			'Arrastra o usa las teclas de flecha para cambiar el tamaño. Haz doble clic o pulsa Intro para restablecerlo.',
		showLabels: 'Mostrar etiquetas',
		tools: 'Herramientas de tiempo',
		settings: 'Ajustes de la carta',
		periods: 'Períodos',
		explore: 'Explorar',
		display: 'Visualización',
		planet: 'Planeta seleccionado'
	},
	timingFocus: {
		title: 'Vista principal',
		all: 'Resumen',
		bands: 'Líneas de tiempo',
		tunnel: 'Túnel',
		wheel: 'Rueda'
	},
	tunnel: {
		title: 'Túnel de tránsitos',
		rotate: 'Girar el túnel',
		reset: 'Restablecer el giro',
		span: 'Intervalo de tiempo',
		help: 'Arrastra para girar. Selecciona un anillo para cambiar la fecha.',
		unavailable: 'El túnel no está disponible para esta fecha.'
	},
	angleTracks: {
		title: 'Ángulos en el lugar de nacimiento',
		earlier: 'Cambio de signo anterior',
		later: 'Siguiente cambio de signo',
		back: 'Retroceder un minuto',
		forward: 'Avanzar un minuto',
		span: 'Intervalo de tiempo',
		local: 'Hora local',
		zoomIn: 'Acercar',
		zoomOut: 'Alejar',
		play: 'Reproducir',
		pause: 'Pausar',
		hide: 'Ocultar líneas de tiempo',
		show: 'Mostrar líneas de tiempo',
		speed: 'Minutos por segundo'
	},
	election: {
		title: 'Buscar un momento',
		help: 'Todas las condiciones deben cumplirse en el lugar de nacimiento. Las horas están en UTC. Los resultados muestran el primer y el último minuto completo que coinciden.',
		sign: 'Signo zodiacal',
		aspect: 'Aspecto',
		motion: 'Movimiento',
		phase: 'Fase lunar',
		horizon: 'Horizonte',
		house: 'Casa de signo entero',
		above: 'Sobre el horizonte',
		below: 'Bajo el horizonte',
		retro: 'Retrógrado',
		direct: 'Directo',
		waxing: 'Creciente',
		waning: 'Menguante',
		body: 'Planeta',
		other: 'Segundo planeta',
		orb: 'Orbe',
		condition: 'Condición',
		remove: 'Quitar',
		add: 'Añadir condición',
		search: 'Buscar',
		cancel: 'Cancelar',
		empty: 'Ningún minuto coincide.',
		failure: 'Revisa las condiciones e inténtalo de nuevo.',
		more: 'Mostrar más',
		days: 'Días',
		start: 'Inicio',
		limit: 'La búsqueda por casas de signo entero está disponible hasta los 60° de latitud.',
		results: 'Momentos coincidentes',
		open: 'Ver el cielo'
	},
	directions: {
		sky: 'Cielo',
		progressed: 'Progresiones secundarias',
		arc: 'Arco solar',
		method: 'Método de la carta',
		progressedInfo:
			'Un día después del nacimiento representa 365,2422 días de vida. Los ángulos usan la hora progresada en el lugar de nacimiento.',
		arcInfo:
			'Cada punto natal y cada cúspide avanza según el cambio de longitud del Sol durante el intervalo progresado.',
		epoch: 'Momento progresado',
		amount: 'Arco solar',
		unknown:
			'Hora de nacimiento desconocida. Las posiciones usan una hora estimada. La Luna puede cambiar de signo. Se omiten los ángulos y las casas.'
	},
	profections: {
		overview: 'Resumen temporal',
		zoom: 'Escala de tiempo',
		title: 'Profecciones anuales',
		age: 'Edad',
		ruler: 'Regente del año',
		months: 'Profecciones mensuales',
		cycle: 'Ciclo de 12 años',
		previous: 'Año anterior',
		next: 'Año siguiente',
		current: 'Año actual',
		unknown: 'Introduce una hora de nacimiento para calcular las profecciones anuales.',
		method: 'En cada cumpleaños se avanza un signo entero desde el Ascendente. El año empieza a la hora de nacimiento en UTC. Los periodos mensuales lo dividen en doce partes iguales.',
		leap: 'En los años sin 29 de febrero, el periodo empieza el 28 de febrero.',
		monthRuler: 'Regente del mes',
		before: 'Las profecciones empiezan en el nacimiento.'
	},
	workspace: {
		invalidLink: 'No se pudo abrir el enlace de la carta. Vuelve a introducir los datos de nacimiento.',
		title: 'Espacio de trabajo de períodos',
		sample: 'Carta de ejemplo',
		edit: 'Editar datos de nacimiento',
		open: 'Abrir el espacio de períodos',
		explorer: 'Explorador del tiempo',
		openExplorer: 'Abrir el explorador del tiempo',
		frameError: 'No se pudo cargar el explorador. Vuelve a cargar la página o abre el espacio de períodos.'
	},
	headings: {
		chartData: 'Datos de la carta',
		toTable: 'Ir a la tabla de datos de la carta'
	},
	table: {
		calculating: 'calculando…',
		retrograde: 'retrógrado',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'punto' : 'puntos'} · ${aspects} ${aspects === 1 ? 'aspecto' : 'aspectos'}`,
		hint: 'Toca el nombre de un planeta o un aspecto para leer un breve significado.',
		inSign: (body: string, sign: string) => `${body} en ${sign}`,
		house: (n: number) => `Casa ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orbe ${orb}°, ${applying ? 'en aplicación' : 'en separación'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementos y modalidades',
		elements: { fire: 'FUE', air: 'AIRE', earth: 'TIE', water: 'AGUA' },
		modes: { cardinal: 'CAR', fixed: 'FIJO', mutable: 'MUT' }
	},
	wheel: {
		label: 'Rueda de la carta natal',
		skipLabel: 'Rueda de la carta natal. Pulsa para saltar la animación.'
	},
	image: {
		title: 'Carta natal',
		chartData: 'Datos de la carta',
		timeUnknown: 'hora desconocida',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Generado en',
		footer: 'Cálculo  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Código abierto (AGPL-3.0)',
		places: 'Lugares: GeoNames (CC BY 4.0)',
		engine: 'Cálculos con',
		siteBy: 'Sitio creado por',
		bot: 'Bot de Telegram'
	},
	ai: {
		intro: [
			'Eres un astrólogo reflexivo y con experiencia. Lee la carta natal de abajo y',
			'explícala con un lenguaje sencillo y cálido para alguien sin conocimientos de astrología.'
		],
		focus: (topic: string) => `Enfoque: ${topic}.`,
		guidelinesTitle: 'Pautas:',
		guidelines: [
			'- Trata la astrología como una herramienta de autoconocimiento, no como una predicción del destino.',
			'- Nada de consejos médicos, legales ni financieros. Nada de predicciones de muerte, enfermedad o desgracias.',
			'- Empieza por el panorama general (Sol, Luna, Ascendente) y luego pasa a los temas más fuertes.',
			'- Menciona las posiciones concretas en las que basas cada punto.',
			'- Termina invitándome a hacer más preguntas.'
		],
		unknownTime:
			'La hora de nacimiento es desconocida: ignora las casas, el Ascendente y el MC, y trata la Luna como aproximada.',
		answerIn: 'Responde en español.'
	},
	topics: {
		personality: 'Personalidad',
		love: 'Amor y relaciones',
		work: 'Trabajo y propósito',
		year: 'Los próximos 12 meses'
	},
	signs: [
		'Aries',
		'Tauro',
		'Géminis',
		'Cáncer',
		'Leo',
		'Virgo',
		'Libra',
		'Escorpio',
		'Sagitario',
		'Capricornio',
		'Acuario',
		'Piscis'
	],
	bodies: {
		sun: 'Sol',
		moon: 'Luna',
		mercury: 'Mercurio',
		venus: 'Venus',
		mars: 'Marte',
		jupiter: 'Júpiter',
		saturn: 'Saturno',
		uranus: 'Urano',
		neptune: 'Neptuno',
		pluto: 'Plutón',
		node: 'Nodo',
		lilith: 'Lilith',
		chiron: 'Quirón',
		ceres: 'Ceres',
		pallas: 'Palas',
		juno: 'Juno',
		vesta: 'Vesta',
		fortune: 'Fortuna',
		vertex: 'Vértice',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'conjunción',
		sextile: 'sextil',
		square: 'cuadratura',
		trine: 'trígono',
		opposition: 'oposición'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Compara dos cartas natales y descubre qué sugiere la sinastría sobre la comunicación en pareja o como amigos.',
			title: 'Sinastría gratis: calcula la compatibilidad | NatalView',
			description:
				'Calculadora de sinastría gratis y sin registro: dos cartas natales una junto a la otra, los aspectos entre ellas y una lectura de compatibilidad en la página.'
		},
		add: 'Compatibilidad: añadir a una segunda persona',
		firstPerson: 'Primera persona',
		samePerson: 'Estos datos de nacimiento coinciden con los de la primera persona. Elige a otra persona.',
		secondTitle: 'Segunda persona',
		next: 'Siguiente: segunda persona',
		edit: 'Editar',
		secondLocal: 'Su carta se calcula en tu navegador. No se guarda nada en ningún servidor.',
		sameSettings: (s: string) => `Los mismos ajustes que la primera carta: ${s}`,
		show: 'Ver la compatibilidad',
		cancel: 'Cancelar',
		blocker: {
			date: 'Introduce su fecha de nacimiento.',
			time: 'Introduce su hora de nacimiento o marca “No sé la hora de nacimiento”.',
			place: 'Elige su lugar de nacimiento entre las sugerencias.'
		},
		and: (a: string, b: string) => `${a} y ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilidad compartida',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${total === 1 ? 'aspecto' : 'aspectos'} entre las dos cartas: ${harmonious} ${harmonious === 1 ? 'armónico' : 'armónicos'}, ${tense} ${tense === 1 ? 'tenso' : 'tensos'}, ${conjunctions} ${conjunctions === 1 ? 'conjunción' : 'conjunciones'}.`,
		closestHead: 'Los aspectos más exactos',
		angles: { asc: 'Ascendente', mc: 'Medio Cielo' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aBody} (${aLabel ?? 'tú'}) · ${aspect} · ${bBody} (${bLabel ?? 'tú'})`,
		noContacts: 'No hay aspectos entre estas cartas dentro de los orbes.',
		unknownTime: (label: string) =>
			`${label}: la hora de nacimiento es desconocida, así que la Luna es aproximada y se omiten el Ascendente y las casas.`,
		timeUnknownCell: 'hora desconocida',
		change: 'Cambiar la segunda persona',
		back: 'Volver a una sola carta',
		privacy: 'Este enlace contiene los datos de nacimiento de dos personas.',
		crossTitle: 'Aspectos entre las cartas',
		crossCount: (n: number) => `${n} ${n === 1 ? 'aspecto' : 'aspectos'}`,
		aspect: 'Aspecto',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Datos de la carta · ${label}`,
		linkPartial: 'No hemos podido abrir la segunda carta desde este enlace.',
		imageTitle: 'Compatibilidad',
		nativeTitle: 'Nuestra compatibilidad'
	},
	pairTopics: {
		love: 'Amor y romance',
		friendship: 'Amistad',
		work: 'Trabajo en común'
	},
	aiPair: {
		intro: [
			'Eres un astrólogo reflexivo y con experiencia.',
			'A continuación hay dos cartas natales, Person A y Person B, y los aspectos entre ellas. Explica con un lenguaje sencillo y cálido cómo encajan estas dos personas.'
		],
		focus: (topic: string) => `Enfoque: ${topic}.`,
		guidelinesTitle: 'Pautas:',
		guidelines: [
			'- Trata la astrología como una herramienta de reflexión, no como el destino. Nunca digas que una relación está condenada o predestinada.',
			'- Nada de consejos médicos, legales ni financieros.',
			'- Empieza por el panorama general de las dos personas (Sol, Luna, Ascendente) y luego pasa a los aspectos más fuertes entre las cartas.',
			'- Menciona los contactos concretos en los que basas cada punto.',
			'- Señala tanto las fortalezas como las fricciones, y cómo manejar esas fricciones.',
			'- Termina invitando a hacer más preguntas.'
		],
		unknownTime: (who: string) =>
			`La hora de nacimiento de ${who} es desconocida: ignora las casas, el Ascendente y el MC de ${who}, y trata la Luna de ${who} como aproximada.`
	},
	people: {
		title: 'Mi gente',
		header: 'Gente',
		edit: 'Editar',
		done: 'Listo',
		close: 'Cerrar',
		save: 'Guardar en Mi gente',
		saveAs: 'Guardar como',
		defaultMe: 'Yo',
		you: 'Tú',
		thisIsMe: 'Soy yo',
		notMe: 'No soy yo',
		meTag: 'yo',
		local: 'La lista guardada en este navegador se queda aquí. No se envía a ningún servidor.',
		cancel: 'Cancelar',
		saveButton: 'Guardar',
		savedAs: (name: string) => `Se guardó como ${name}`,
		getReading: (name: string) => `Obtener la lectura de ${name}`,
		openReading: (name: string) => `Abrir la lectura de ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Lectura de ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Lee otra faceta de la carta de ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Otra faceta de la relación entre ${pair}`,
		rename: 'Renombrar',
		forget: 'Olvidar',
		forgetAsk: (name: string) => `¿Olvidar a ${name}?`,
		forgetAll: 'Olvidar toda la lista',
		forgetAllAsk: '¿Olvidar a todas las personas guardadas en este navegador?',
		storage:
			'Se guardan solo en este navegador, en este dispositivo. Si borras los datos del sitio en el navegador, también se borran.',
		failed: 'Este navegador no permitió guardar. Las ventanas privadas suelen bloquearlo.',
		orSomeoneNew: 'o alguien nuevo',
		newChart: 'Carta nueva',
		timeUnknown: 'hora desconocida'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Explora tu carta natal védica para conocer el nakshatra de la Luna al nacer y el planeta que rige tu dasha actual.',
			title: 'Carta natal védica gratis (Jyotish): calculadora | NatalView',
			description:
				'Carta natal védica (Jyotish) gratis y sin registro: la carta cuadrada, los nakshatras, tu periodo actual (dasha) y una lectura en palabras sencillas.'
		},
		titleBefore: 'Tu carta,',
		titleAccent: 'a la manera védica.',
		lede: 'Calculadora de carta natal védica (Jyotish) gratis: el zodiaco sideral, la carta cuadrada, los nakshatras y los periodos de tu vida.',
		style: { label: 'Estilo de la carta', north: 'Norte de la India', south: 'Sur de la India' },
		d1: 'Carta natal',
		d9: 'Navamsa (D9)',
		d9Note: 'La carta de la novena parte, que se lee junto a la carta natal para ver el lado interior de cada planeta.',
		table: {
			graha: 'Planeta',
			sign: 'Signo',
			degree: 'Grado',
			house: 'Casa',
			nakshatra: 'Nakshatra',
			approx: 'aprox.',
			pada: (n: number) => `pada ${n}`,
			hint: 'Toca el nombre de un planeta para leer un breve significado.',
			or: (a: string, b: string) => `${a} o ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendente',
		sanskrit: {
			sun: 'Surya',
			moon: 'Chandra',
			mars: 'Mangala',
			mercury: 'Budha',
			jupiter: 'Guru',
			venus: 'Shukra',
			saturn: 'Shani',
			rahu: 'Rahu',
			ketu: 'Ketu'
		},
		abbr: {
			lagna: 'As',
			sun: 'Su',
			moon: 'Mo',
			mars: 'Ma',
			mercury: 'Me',
			jupiter: 'Ju',
			venus: 'Ve',
			saturn: 'Sa',
			rahu: 'Ra',
			ketu: 'Ke'
		},
		nakshatras: [
			'Ashwini',
			'Bharani',
			'Krittika',
			'Rohini',
			'Mrigashira',
			'Ardra',
			'Punarvasu',
			'Pushya',
			'Ashlesha',
			'Magha',
			'Purva Phalguni',
			'Uttara Phalguni',
			'Hasta',
			'Chitra',
			'Swati',
			'Vishakha',
			'Anuradha',
			'Jyeshtha',
			'Mula',
			'Purva Ashadha',
			'Uttara Ashadha',
			'Shravana',
			'Dhanishta',
			'Shatabhisha',
			'Purva Bhadrapada',
			'Uttara Bhadrapada',
			'Revati'
		],
		period: {
			now: 'Tu periodo actual',
			terms: 'periodo = mahadasha, subperiodo = antardasha',
			timeline: 'Los periodos de tu vida',
			current: 'ahora',
			subPeriods: 'Subperiodos',
			none: 'Ningún periodo en curso: el ciclo de 120 años contado desde este nacimiento ya terminó.',
			line: (maha: string, antar: string) => `Periodo: ${maha}, subperiodo: ${antar}`,
			until: (name: string, date: string) => `${name} hasta ${date}`
		},
		unknown: {
			chandra: 'Sin hora de nacimiento, las casas se cuentan desde el signo de la Luna (Chandra lagna).',
			noHouses: 'Este día la Luna cambia de signo, así que sin la hora de nacimiento la carta no tiene casas.',
			southOnly: 'Se muestra en el estilo del sur de la India: el del norte necesita una primera casa.',
			noDasha:
				'Los periodos y la navamsa necesitan la hora de nacimiento: una hora de diferencia mueve las fechas varios meses. Añade tu hora de nacimiento para verlos.'
		},
		skipLabel: 'Carta védica. Pulsa para saltar la animación.',
		sharedChart: 'Una carta védica que alguien compartió',
		basis: {
			aspects: (a: string, b: string) => `Aspecto: ${a} sobre ${b}`,
			period: (maha: string, antar: string) => `Periodo ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · carta cuadrada y tabla', textSub: '.txt · carta, periodos y prompt' },
		share: { nativeTitle: 'Mi carta védica' },
		image: { title: 'Carta védica' },
		ai: {
			intro: [
				'Eres un astrólogo védico reflexivo y con experiencia. Lee la carta védica (Jyotish) de abajo y',
				'explícala con un lenguaje sencillo y cálido para alguien sin conocimientos de astrología.'
			],
			guidelines: [
				'- Trata la astrología como una herramienta de autoconocimiento, no como una predicción del destino.',
				'- Nada de consejos médicos, legales ni financieros. Nada de predicciones de muerte, enfermedad o desgracias.',
				'- Empieza por el panorama general (Lagna, signo lunar, nakshatra de la Luna) y luego pasa a los temas más fuertes y al periodo actual.',
				'- Menciona las posiciones concretas en las que basas cada punto.',
				'- Termina invitándome a hacer más preguntas.'
			],
			unknownTime:
				'La hora de nacimiento es desconocida: no hay Lagna ni periodos. Las casas, si aparecen, se cuentan desde la Luna.'
		}
	},
	sky: {
		birthChart: 'Carta natal',
		withSky: 'Con el cielo de hoy',
		date: 'Fecha',
		prevDay: 'Día anterior',
		nextDay: 'Día siguiente',
		play: 'Reproducir',
		pause: 'Pausa',
		today: 'Hoy',
		yourSky: 'Tu cielo',
		strongest: 'Lo más fuerte este día',
		quiet: 'Ningún tránsito importante este día. Una etapa tranquila.',
		next12: 'Los próximos 12 meses',
		moon: (sign: string) => `Luna en ${sign}`,
		moonHouse: (sign: string, house: number) => `Luna en ${sign}, tu casa ${house}`,
		span: (start: string, end: string) => `de ${start} a ${end}`,
		exact: (day: string) => `exacto el ${day}`,
		wasExact: (day: string) => `fue exacto el ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} sobre ${n}`,
			sextile: (t: string, n: string) => `${t} en sextil con ${n}`,
			square: (t: string, n: string) => `${t} en cuadratura con ${n}`,
			trine: (t: string, n: string) => `${t} en trígono con ${n}`,
			opposition: (t: string, n: string) => `${t} en oposición a ${n}`
		},
		natal: {
			sun: 'tu Sol',
			moon: 'tu Luna',
			mercury: 'tu Mercurio',
			venus: 'tu Venus',
			mars: 'tu Marte',
			jupiter: 'tu Júpiter',
			saturn: 'tu Saturno',
			asc: 'tu Ascendente',
			mc: 'tu Medio Cielo'
		},
		theme: {
			jupiter: 'crecimiento y suerte',
			saturn: 'pruebas y estructura',
			uranus: 'cambio repentino',
			neptune: 'sueños y niebla',
			pluto: 'cambio profundo'
		},
		area: {
			sun: 'en quién eres',
			moon: 'en tus emociones',
			mercury: 'en cómo piensas y hablas',
			venus: 'en el amor y el dinero',
			mars: 'en tu impulso y tu enojo',
			jupiter: 'en tus esperanzas y creencias',
			saturn: 'en tus deberes',
			asc: 'en cómo te ven',
			mc: 'en tu carrera y tu reputación'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'General',
		readingToday: 'para tu cielo de hoy',
		readingOn: (date: string) => `para tu cielo del ${date}`,
		viewTitle: (date: string) => `Tu cielo · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: '¿Qué líneas planetarias pasan cerca de tu ciudad? Explora tu mapa de astrocartografía y compara lugares para vivir o viajar.',
			title: 'Astrocartografía gratis: mapa y líneas | NatalView',
			description:
				'Astrocartografía gratis y sin registro: las líneas de tus planetas en el mapa del mundo, las ciudades que mejor te van y las líneas cerca de cualquier ciudad.'
		},
		titleBefore: 'Tus planetas,',
		titleAccent: 'en el mapa del mundo.',
		lede: 'Calculadora de astrocartografía gratis: encuentra, cerca de las líneas de tus planetas, las ciudades que mejor te van para el amor, la carrera, el hogar y más.',
		timeNote: 'El mapa necesita tu hora de nacimiento: cada 4 minutos de error mueven las líneas unos 100 km.',
		needTime:
			'El mapa necesita una hora de nacimiento. La Tierra gira un grado cada cuatro minutos, así que sin ella las líneas podrían pasar por cualquier sitio. Añade la hora, aunque sea aproximada, o mira tu carta sin ella.',
		seeChart: 'Ver mi carta sin la hora',
		showMap: 'Ver mis mejores ciudades',
		/** Read after the planet's name: "Venus naciente", "Saturno en el nadir". */
		kinds: { asc: 'naciente', dsc: 'poniente', mc: 'en el MC', ic: 'en el IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'En general',
			love: 'Amor',
			career: 'Carrera',
			home: 'Hogar y calma',
			luck: 'Suerte y expansión',
			creative: 'Creatividad'
		},
		themesLabel: 'Qué favorecen los lugares',
		map: {
			label: 'Mapa del mundo con tus líneas planetarias y los lugares que te sientan bien',
			zoomIn: 'Acercar',
			zoomOut: 'Alejar',
			credit: 'Datos del mapa',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globo',
			flat: 'Mapa plano'
		},
		places: {
			title: 'Lugares que te sientan bien',
			sub: 'Países ordenados por su mejor ciudad: cuanto más cerca pasan tus líneas de este tema, más arriba.',
			onLine: 'sobre una línea',
			km: (km: string) => `${km} km`,
			back: 'Todos los lugares',
			why: (city: string) => `Por qué ${city}`,
			/** "Venus en el cenit, a 60 km al este de Moscú". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, a ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, que pasa por la ciudad`,
			also: (list: string) => `También cerca: ${list}.`
		},
		city: {
			label: 'Consultar una ciudad',
			placeholder: 'Ciudad, p. ej. Lisboa',
			near: 'Líneas cerca de aquí',
			none: 'No hay líneas a menos de 700 km de aquí.',
			distance: cityDistance,
			strong: 'fuerte aquí',
			felt: 'se nota aquí',
			angles: (rising: string, mc: string) => `Aquí tu Ascendente estaría en ${rising} y tu Medio Cielo en ${mc}.`
		},
		download: {
			text: 'Lugares como texto',
			imageSub: 'PNG · el mapa y tus lugares',
			textSub: '.txt · tus lugares para cada tema'
		},
		share: { nativeTitle: 'Mi mapa de astrocartografía' },
		image: { brand: 'Astrocartografía' },
		reading: {
			more: 'Esta ciudad para otro tema',
			get: 'Obtener mi lectura de la ciudad',
			open: 'Abrir mi lectura de la ciudad',
			privacy: {
				claude: 'Tu carta (las posiciones de los planetas, nunca tu nombre ni tus datos de nacimiento), el nombre de la ciudad, el país si se conoce y las líneas cercanas se envían a Claude para escribir la lectura. NatalView no guarda estos datos.',
				deepseek:
					'Tu carta (las posiciones de los planetas, nunca tu nombre ni tus datos de nacimiento), el nombre de la ciudad, el país si se conoce y las líneas cercanas se envían a DeepSeek para escribir la lectura. DeepSeek puede procesar estos datos en China. NatalView no los guarda.'
			}
		},
		pair: {
			show: 'Ver lugares para los dos',
			title: 'Lugares para los dos',
			sub: 'Países según su mejor ciudad para ambos: cerca de las líneas de cada uno.',
			back: 'Volver a mi mapa'
		},
		reflect:
			'Para el autoconocimiento: las líneas describen tendencias que los astrólogos ven en los lugares, no un consejo para mudarte o viajar.'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Preguntas frecuentes',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Lo que *muestra* tu carta',
				body: [
					'Una carta natal es el cielo en el minuto y el lugar en que naciste: dónde estaban el **Sol, la Luna y los planetas** entre los doce signos, y en cuál de las **doce casas**, las áreas de la vida, cae cada uno.',
					'El **Ascendente** es el signo que asoma por el horizonte este en ese minuto. Cambia más o menos cada dos horas, y por eso importa la hora de nacimiento. Las líneas dentro de la rueda son los **aspectos**, los ángulos entre planetas que muestran cómo trabajan juntos.'
				],
				facts: [
					{ value: '12', label: 'signos del zodiaco' },
					{ value: '12', label: 'casas, una por cada área de la vida' },
					{ value: '~2', label: 'horas que dura un Ascendente' }
				]
			},
			pair: {
				title: 'Cómo funciona la *sinastría*',
				body: [
					'La sinastría coloca dos cartas natales una junto a la otra. Lo que cuenta es cómo **los planetas de una persona** se encuentran con **los de la otra**: los ángulos entre ellos, llamados aspectos.',
					'Los trígonos y sextiles muestran dónde todo **fluye con facilidad**, las cuadraturas y oposiciones dónde hay **roces que hacen crecer**, y las conjunciones dónde **se funden**. La lectura los mira en el amor, la amistad o el trabajo en común.'
				],
				facts: [
					{ value: '5', label: 'tipos de aspecto entre las cartas' },
					{ value: '3', label: 'enfoques de lectura: amor, amistad, trabajo' },
					{ value: '0', label: 'datos de las dos personas guardados en un servidor' }
				]
			},
			vedic: {
				title: 'Por qué los signos se *mueven*',
				body: [
					'El zodiaco occidental empieza donde está el Sol en el equinoccio de primavera. Ese punto retrocede despacio respecto a las estrellas, cerca de **un grado cada 72 años**. El zodiaco védico sigue ligado a las estrellas, así que después de dos mil años hay unos **24° de diferencia** entre los dos.',
					'Así, un planeta en los **primeros 24° de un signo occidental** cae en el signo anterior en la carta védica. Un planeta más avanzado en el signo se queda donde está. Por eso algunos de tus signos se mueven y otros no, y por eso solo se mueven un signo hacia atrás.'
				],
				facts: [
					{ value: '24°', label: 'entre los dos zodiacos hoy' },
					{ value: '1°', label: 'más cada 72 años' },
					{ value: '~80%', label: 'de los Soles retroceden un signo' }
				]
			},
			astro: {
				title: 'Cómo se trazan las *líneas*',
				body: [
					'En el minuto en que naciste, cada planeta **salía** en algún lugar de la Tierra, **se ponía** en otro, estaba **en el Medio Cielo (MC)** a lo largo de un meridiano y **en el Fondo del Cielo (IC)** a lo largo del meridiano opuesto, al otro lado del globo. Al unir esos lugares salen cuatro líneas por planeta.',
					'Los astrólogos leen un lugar **cerca de una línea** como un sitio donde los temas de ese planeta pasan a primer plano. La Tierra gira un grado cada cuatro minutos, así que la **hora de nacimiento** decide por dónde pasan las líneas.'
				],
				facts: [
					{ value: '40', label: 'líneas: cuatro por cada uno de los diez planetas' },
					{ value: '~100 km', label: 'se desplaza una línea con 4 minutos de diferencia' },
					{ value: '0', label: 'servicios de mapas que ven dónde miras' }
				]
			}
		},
		natal: [
			{
				q: '¿NatalView es gratis?',
				a: 'Sí. La carta, la tabla completa de posiciones y la lectura de esta página son gratis, y no hace falta registrarse.'
			},
			{
				q: '¿Necesito mi hora exacta de nacimiento?',
				a: 'Para el Ascendente y las casas, sí: el Ascendente cambia más o menos cada dos horas. Sin la hora ves de todos modos cada planeta en su signo: basta con marcar “No sé la hora de nacimiento”.'
			},
			{
				q: '¿Qué zodiaco y qué sistema de casas usa?',
				a: 'El zodiaco tropical y las casas Placidus, como en la mayor parte de la astrología occidental. En Ajustes puedes cambiar al zodiaco sideral o a otro sistema de casas, como Signos enteros, Koch o Iguales.'
			},
			{
				q: '¿Qué precisión tiene la carta?',
				a: 'Usamos Sizuste Ephemeris para calcular las posiciones planetarias y las casas. Tenemos en cuenta la hora y el lugar de nacimiento, el huso horario y el horario de verano de ese día.'
			},
			{
				q: '¿Se guardan mis datos de nacimiento?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: '¿Cómo funciona aquí la compatibilidad?',
				a: 'Se calculan las dos cartas natales y se colocan una junto a la otra. Los aspectos entre los planetas de una persona y los de la otra muestran dónde todo fluye con facilidad y dónde hay roces, tal como se lee la sinastría en astrología.'
			},
			{
				q: '¿Hacen falta las dos horas exactas de nacimiento?',
				a: 'Ayuda, pero no es obligatorio. Sin la hora, el Ascendente y las casas de esa persona quedan fuera, pero los planetas se comparan igualmente.'
			},
			{
				q: '¿Es gratis?',
				a: 'Sí. Las dos cartas, la tabla de aspectos entre ellas y la lectura de esta página son gratis, sin registro.'
			},
			{
				q: '¿Se guarda algo?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: '¿Cuál de los dos es el correcto?',
				a: 'Los dos, para lo que miden. El zodiaco occidental sigue las estaciones; el védico, las estrellas. La astrología occidental lee el primero y el Jyotish siempre ha leído el segundo.'
			},
			{
				q: '¿Necesito mi hora de nacimiento?',
				a: 'El Ascendente, el navamsa y los dashas necesitan la hora de nacimiento. Sin ella, si un planeta cambia de signo ese día, te mostramos los signos posibles. Sin hora de nacimiento, las casas se cuentan desde la Luna (Chandra lagna) solo si permanece en un mismo signo todo el día.'
			},
			{
				q: '¿Por qué mi Sol se mueve y mi Ascendente no?',
				a: 'Cada punto se mueve solo si está en los primeros 24° de su signo occidental. Tus puntos están en grados distintos, así que pueden caer de forma distinta.'
			},
			{
				q: '¿Se guarda algo?',
				a: chartPrivacy
			},
			{
				q: '¿Qué ayanamsa y qué casas usa?',
				a: 'La ayanamsa Lahiri, la más usada en la India, y casas de signos enteros, como en el Jyotish clásico.'
			},
			{
				q: '¿Qué son los periodos (dashas)?',
				a: 'El sistema de dashas Vimshottari divide la vida en periodos, cada uno regido por un planeta. La página muestra el periodo en el que estás ahora, su subperiodo y cuándo termina ese subperiodo.'
			}
		],
		astro: [
			{
				q: '¿Qué es la astrocartografía?',
				a: 'Un mapa del mundo de tu carta natal, con las líneas donde cada planeta salía, se ponía, estaba en el Medio Cielo (MC) o en el Fondo del Cielo (IC) en el minuto en que naciste. Las líneas MC e IC de un planeta siguen dos meridianos opuestos. Los astrólogos lo usan para pensar en lugares donde vivir, trabajar o viajar.'
			},
			{
				q: '¿Necesito mi hora exacta de nacimiento?',
				a: 'Sí. La Tierra gira un grado cada cuatro minutos, así que 4 minutos de error mueven cada línea unos 100 km en el ecuador. Sin la hora no hay mapa.'
			},
			{
				q: '¿A qué distancia de una línea cuenta?',
				a: 'A menos de unos 300 km una línea suele considerarse fuerte, y hasta unos 700 km todavía se nota. Más allá no aparece en la lista de una ciudad.'
			},
			{
				q: '¿Debería mudarme por una línea?',
				a: 'No. Las líneas describen tendencias que los astrólogos ven en los lugares, para el autoconocimiento. Una mudanza depende de mucho más que de un mapa.'
			},
			{
				q: '¿Se envía algo a algún sitio?',
				a: 'Usamos Claude donde está disponible y DeepSeek en las demás regiones. Para la lectura de una ciudad, enviamos al proveedor de IA la ciudad que elegiste, el país si se conoce, las líneas cercanas y las posiciones calculadas de la carta, sin tu nombre ni tus datos de nacimiento. El mapa se dibuja en tu navegador. Cualquiera que tenga el enlace de un mapa compartido puede ver los datos de nacimiento que contiene.'
			}
		]
	}
};

export default es;
