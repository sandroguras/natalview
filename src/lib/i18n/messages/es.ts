import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// The price, as on Stripe's page.
	'year.price',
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
	'home.single', 'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
	// "Venus naciente": the planet, then the word for the line, as in English.
	'astro.line', 'astro.places.km', 'astro.kindShort.asc', 'astro.kindShort.dsc', 'astro.kindShort.mc', 'astro.kindShort.ic'
];

const es: Messages = {
	/** "Your 2027, month by month": the year ahead from the transits to the chart, January free, the rest paid. */
	year: {
		button: 'Tu 2027, mes a mes',
		price: '$9',
		title: 'Tu 2027, mes a mes',
		lead: 'Doce capítulos a partir de los tránsitos exactos sobre tu propia carta, con las fechas en que cada uno empieza, culmina y termina.',
		free: 'Gratis',
		writing: 'Escribiendo este mes…',
		quiet: 'Este mes ningún planeta lento toca tu carta: un mes más tranquilo para los temas de fondo.',
		begins: (date: string) => `empieza el ${date}`,
		exact: (date: string) => `exacto el ${date}`,
		since: (date: string) => `desde el ${date}`,
		until: (date: string) => `hasta el ${date}`,
		newMoon: (date: string, sign: string, house: number | null) => `Luna nueva el ${date}, en ${sign}${house ? `, tu casa ${house}` : ''}`,
		fullMoon: (date: string, sign: string, house: number | null) => `Luna llena el ${date}, en ${sign}${house ? `, tu casa ${house}` : ''}`,
		inShort: 'En pocas palabras',
		offerTitle: 'El año completo',
		points: [
			'Doce capítulos, uno por mes, escritos para tu carta',
			'Cada tránsito con sus fechas exactas, para que puedas comprobarlas en cualquier web de cartas astrales',
			'Un archivo de calendario con tus fechas clave, para tu teléfono',
			'Incluye el 2027 de otra persona, para tu pareja o para un amigo',
			'Reembolso durante 7 días, sin preguntas'
		],
		buy: 'Obtener el año completo',
		buyNote: 'Un solo pago a través de Stripe: tarjeta, Apple Pay o Google Pay. Sin cuenta y sin suscripción. Después vuelves aquí para leerlo.',
		opening: 'Abriendo la página de pago…',
		closed: 'Los pagos aún no están abiertos. Inténtalo más tarde.',
		paidTitle: 'El año completo es tuyo',
		paidLead: 'Gracias. Los meses se escriben uno a uno y puedes leerlos a medida que llegan. Se quedan en este navegador.',
		onePlus: 'Incluye una persona más: abre su carta (Mi gente o una carta nueva) y pulsa “Tu 2027” allí.',
		full: 'Esta compra ya cubre a dos personas. El año de otra persona es una compra nueva.',
		unpaid: 'No se pudo confirmar el pago. Si se te ha cobrado, escribe a privacy@natalview.com y lo solucionaremos.',
		failed: 'Ahora mismo no se pudo escribir este mes.',
		retry: 'Intentar de nuevo',
		saveCalendar: 'Archivo de calendario',
		savePdf: 'Guardar como PDF',
		saveText: 'Guardar como texto',
		calExact: (name: string) => `${name}: exacto`,
		calBegins: (name: string) => `${name}: empieza`,
		product: 'Tu 2027, mes a mes',
		productLine: 'Doce capítulos a partir de los tránsitos exactos sobre tu carta natal, con sus fechas, un archivo de calendario y una persona más incluida.',
		privacy: 'Tu carta (las posiciones de los planetas, nunca tu fecha de nacimiento ni tu nombre) y los planetas de cada mes se envían a Claude de Anthropic para escribir los capítulos. No guardamos ni lo uno ni lo otro.'
	},
	/** The About page: what the site is, who makes it, how charts and readings are made, what stays private. */
	about: {
		head: {
			title: 'Acerca de NatalView: cómo se hacen tu carta y tu lectura',
			description: 'Quién hace NatalView, cómo se calcula la carta con Swiss Ephemeris, cómo se escribe la lectura de la IA a partir de posiciones exactas y qué nunca sale de tu navegador.'
		}
	},
	head: {
		title: 'NatalView: tu carta natal exacta, gratis y hecha para la IA',
		description: 'Tu carta natal exacta, gratis y sin registro. Recibe una lectura gratuita aquí mismo o descárgala para tu propia IA.'
	},
	hero: {
		titleBefore: 'El cielo,',
		titleAccent: 'el momento',
		titleAfter: 'en que llegaste.',
		lede: 'Tu carta exacta, con una lectura gratuita aquí mismo. O descárgala para tu propia IA.',
		pairTitleBefore: 'Dos cielos,',
		pairTitleAccent: 'uno junto al otro.',
		pairLede: 'Tú y alguien que te importa: mira dónde se encuentran las dos cartas.'
	},
	home: {
		tabsLabel: 'Carta natal, compatibilidad, carta védica o mapa de astrocartografía',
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
		language: 'Idioma'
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
		overlap: (tz: string) => `Esta hora ocurrió dos veces en ${tz} porque se atrasaron los relojes. ¿Cuál de las dos?`,
		overlapFirst: (offset: string) => `La primera (${offset})`,
		overlapSecond: (offset: string) => `La segunda (${offset})`,
		gap: 'Aquí se adelantaron los relojes, así que esta hora no existió.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Podemos calcular nacimientos entre 1800 y 2399.',
		settings: 'Ajustes',
		zodiac: 'Zodiaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Signos enteros', koch: 'Koch', equal: 'Iguales',
			porphyry: 'Porfirio', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo verdadero',
		cast: 'Calcular mi carta',
		privacy: 'Se calcula en tu navegador. No se guarda nada en ningún servidor.'
	},
	place: {
		label: 'Lugar de nacimiento',
		placeholder: 'Ciudad, p. ej. Sevilla o Buenos Aires',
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
		timeZone: 'No hemos podido determinar la zona horaria de este lugar. Prueba a introducir a mano la diferencia con UTC.',
		calculation: 'Algo salió mal al calcular esta carta. Inténtalo de nuevo.'
	},
	result: {
		sun: 'Sol',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Carta compartida',
		mismatch: 'Algo no cuadra en este cálculo',
		polarHouses: 'Placidus no está definido tan lejos del ecuador, así que se muestran las casas Porfirio.',
		unknownTime: 'Hora de nacimiento desconocida: la Luna puede variar hasta 7°, y las casas y el Ascendente quedan ocultos.',
		readingFocus: 'Enfoque de la lectura',
		imageError: 'No se pudo crear la imagen. Prueba con el archivo de texto.'
	},
	buttons: {
		download: 'Descargar',
		preparingImage: 'Preparando imagen…',
		share: 'Compartir',
		copyLink: 'Copiar enlace',
		copied: 'Copiado',
		deep: 'Lectura profunda y el año que viene',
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
		incognito: 'Incógnito',
		incognitoHint: 'Sin enlace, fecha, hora ni lugar de nacimiento',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Modo incógnito activado'
	},
	deep: {
		title: 'Lectura profunda',
		body: 'Próximamente. Estamos viendo si a la gente le interesa. No se te ha cobrado nada.',
		hint: 'Mientras tanto, “Obtener mi lectura” te escribe gratis una lectura aquí mismo.'
	},
	question: {
		button: 'Hazle una pregunta a tu carta',
		buttonOf: (name: string) => `Pregunta sobre la carta de ${name}`,
		left: (n: number) => (n === 1 ? 'Hoy te queda 1 pregunta gratis' : `Hoy te quedan ${n} preguntas gratis`),
		noneLeft: 'Hoy ya no te quedan preguntas gratis',
		title: 'Pregúntale a tu carta',
		titleOf: (name: string) => `Pregunta sobre la carta de ${name}`,
		label: 'Tu pregunta',
		placeholder: 'Por ejemplo: ¿por qué me cuesta bajar el ritmo?',
		placeholderOther: 'Por ejemplo: ¿qué ayuda a esta persona a sentirse en paz?',
		examplesLabel: 'O elige una:',
		examples: ['¿Qué tipo de trabajo me va bien?', '¿Qué necesito en el amor?', '¿Cómo recargo mejor las energías?'],
		examplesOther: ['¿Qué tipo de trabajo le va bien a esta persona?', '¿Qué necesita esta persona en el amor?', '¿Cómo recarga mejor las energías esta persona?'],
		ask: 'Preguntar',
		privacy: 'Tu pregunta y la carta (las posiciones de los planetas, nunca un nombre) se envían a Claude de Anthropic para escribir la respuesta. No se usan para entrenar, y no guardamos ninguna de las dos. No escribas nada que no quieras enviar.',
		notice: 'No guardamos las respuestas. Copia una si quieres conservarla.',
		asked: 'Tu pregunta',
		short: 'En pocas palabras',
		writing: 'Escribiendo la respuesta…',
		limit: 'Ya usaste las 3 preguntas gratis de hoy. Cada una vuelve 24 horas después de su respuesta. Mientras tanto, puedes seguir preguntando en nuestro bot de Telegram.',
		limitBot: 'Preguntar en Telegram'
	},
	bot: {
		title: 'Tu carta en Telegram',
		sub: 'Guárdala en nuestro bot y hazle preguntas',
		pairTitle: 'Compatibilidad en Telegram',
		pairSub: 'Una lectura completa de compatibilidad en nuestro bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Obtener mi lectura',
		open: 'Abrir mi lectura',
		getPair: 'Obtener la lectura de compatibilidad',
		openPair: 'Abrir la lectura de compatibilidad',
		sub: (topic: string) => `escrita aquí, solo para ti: ${topic}`,
		privacy: 'Tu carta (las posiciones de los planetas, nunca tu nombre) se envía a Claude de Anthropic para escribir la lectura. No se usa para entrenar, y no guardamos ni tu carta ni tu lectura.',
		title: (topic: string) => `Tu lectura · ${topic}`,
		titlePair: (topic: string) => `Compatibilidad · ${topic}`,
		close: 'Cerrar',
		notice: 'No guardamos tu lectura. Si sales de esta página o la recargas, se pierde, así que guárdala antes de irte.',
		writing: 'Escribiendo tu lectura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Miramos el Sol, la Luna y los planetas…', 'Leemos los aspectos entre los planetas…', 'Vemos cómo se apoyan los planetas entre sí…', 'Notamos dónde tiran en direcciones opuestas…', 'Buscamos los temas más fuertes…'],
		strengths: 'Fortalezas',
		watchOut: 'A tener en cuenta',
		summary: 'En un párrafo',
		disclaimer: 'Una carta natal es un lenguaje simbólico para reflexionar, no un destino escrito.',
		keep: 'Esta lectura no se guarda en ningún sitio. Consérvala:',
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
		footer: 'Calculado con Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Código abierto (AGPL-3.0)',
		engine: 'Calculado con Swiss Ephemeris',
		places: 'Lugares: GeoNames (CC BY 4.0)',
		purpose: 'Para entretenimiento y autoconocimiento',
		bot: 'Bot de Telegram',
		/** Link to the About page. */
		about: 'Acerca de'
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
		unknownTime: 'La hora de nacimiento es desconocida: ignora las casas, el Ascendente y el MC.',
		answerIn: 'Responde en español.'
	},
	topics: {
		personality: 'Personalidad',
		love: 'Amor y relaciones',
		work: 'Trabajo y propósito',
		year: 'El año que viene'
	},
	signs: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
	bodies: {
		sun: 'Sol', moon: 'Luna', mercury: 'Mercurio', venus: 'Venus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno',
		uranus: 'Urano', neptune: 'Neptuno', pluto: 'Plutón', node: 'Nodo', lilith: 'Lilith', chiron: 'Quirón',
		fortune: 'Fortuna', vertex: 'Vértice', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjunción', sextile: 'sextil', square: 'cuadratura', trine: 'trígono', opposition: 'oposición' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilidad por fecha de nacimiento: carta de sinastría gratis para dos | NatalView',
			description: 'Compara dos cartas natales gratis y sin registro: las dos ruedas una junto a la otra, los aspectos entre las dos cartas y una lectura escrita en la página.'
		},
		add: 'Compatibilidad: añadir a una segunda persona',
		firstPerson: 'Primera persona',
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
			`${aLabel === null ? `tu ${aBody}` : `${aBody} de ${aLabel}`} en ${aspect} con ${bLabel === null ? `tu ${bBody}` : `${bBody} de ${bLabel}`}`,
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
		local: 'Se guarda solo en este navegador. Nada va a ningún servidor.',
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
		storage: 'Se guardan solo en este navegador, en este dispositivo. Si borras los datos del sitio en el navegador, también se borran.',
		failed: 'Este navegador no permitió guardar. Las ventanas privadas suelen bloquearlo.',
		orSomeoneNew: 'o alguien nuevo',
		newChart: 'Carta nueva',
		timeUnknown: 'hora desconocida'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Carta védica (Jyotish): carta natal gratis con nakshatras y dashas | NatalView',
			description: 'Tu carta natal védica, gratis y sin registro: la carta cuadrada, los nakshatras, tu periodo actual y una lectura escrita en la página.'
		},
		titleBefore: 'Tu carta,',
		titleAccent: 'a la manera védica.',
		lede: 'Jyotish, también conocido como astrología védica: el zodiaco sideral, la carta cuadrada, los nakshatras y los periodos de tu vida.',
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
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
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
			chandra: 'Las casas se cuentan desde el signo de la Luna (Chandra lagna), porque la hora de nacimiento es desconocida.',
			noHouses: 'Este día la Luna cambia de signo, así que sin la hora de nacimiento la carta no tiene casas.',
			southOnly: 'Se muestra en el estilo del sur de la India: el del norte necesita una primera casa.',
			noDasha: 'Los periodos y la navamsa necesitan la hora de nacimiento: una hora de diferencia mueve las fechas varios meses. Añade tu hora de nacimiento para verlos.'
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
			unknownTime: 'La hora de nacimiento es desconocida: no hay Lagna ni periodos. Las casas, si aparecen, se cuentan desde la Luna.'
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
			sun: 'tu Sol', moon: 'tu Luna', mercury: 'tu Mercurio', venus: 'tu Venus', mars: 'tu Marte',
			jupiter: 'tu Júpiter', saturn: 'tu Saturno', asc: 'tu Ascendente', mc: 'tu Medio Cielo'
		},
		theme: { jupiter: 'crecimiento y suerte', saturn: 'pruebas y estructura', uranus: 'cambio repentino', neptune: 'sueños y niebla', pluto: 'cambio profundo' },
		area: {
			sun: 'en quién eres', moon: 'en tus emociones', mercury: 'en cómo piensas y hablas', venus: 'en el amor y el dinero', mars: 'en tu impulso y tu enojo',
			jupiter: 'en tus esperanzas y creencias', saturn: 'en tus deberes', asc: 'en cómo te ven', mc: 'en tu carrera y tu reputación'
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
			title: 'Astrocartografía gratis: dónde son más fuertes tus planetas | NatalView',
			description: 'Tu mapa de astrocartografía, gratis y sin registro: dónde salía, se ponía o estaba en el cenit cada planeta de tu carta natal, y qué líneas pasan cerca de cualquier ciudad.'
		},
		titleBefore: 'Tus planetas,',
		titleAccent: 'en el mapa del mundo.',
		lede: 'Descubre las ciudades que mejor te van según la astrología: para el amor, la carrera, el hogar y más. Son los lugares cerca de las líneas de tus planetas en el minuto de tu nacimiento.',
		timeNote: 'El mapa necesita tu hora de nacimiento: cada 4 minutos de error mueven las líneas unos 100 km.',
		needTime: 'El mapa necesita una hora de nacimiento. La Tierra gira un grado cada cuatro minutos, así que sin ella las líneas podrían pasar por cualquier sitio. Añade la hora, aunque sea aproximada, o mira tu carta sin ella.',
		seeChart: 'Ver mi carta sin la hora',
		showMap: 'Ver mis mejores ciudades',
		/** Read after the planet's name: "Venus naciente", "Saturno en el nadir". */
		kinds: { asc: 'naciente', dsc: 'poniente', mc: 'en el cenit', ic: 'en el nadir' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: { overall: 'En general', love: 'Amor', career: 'Carrera', home: 'Hogar y calma', luck: 'Suerte y expansión', creative: 'Creatividad' },
		themesLabel: 'Para qué son los lugares',
		map: {
			label: 'Mapa del mundo con tus líneas planetarias y los lugares que te sientan bien',
			zoomIn: 'Acercar',
			zoomOut: 'Alejar',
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
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, a ${km} km al ${side === 'east' ? 'este' : 'oeste'}`,
			through: (line: string) => `${line}, que pasa por la ciudad`,
			also: (list: string) => `También cerca: ${list}.`
		},
		city: {
			label: 'Consultar una ciudad',
			placeholder: 'Ciudad, p. ej. Lisboa o Tokio',
			near: 'Líneas cerca de aquí',
			none: 'No hay líneas a menos de 700 km de aquí.',
			distance: (km: string, side: 'east' | 'west') => `${km} km al ${side === 'east' ? 'este' : 'oeste'}`,
			strong: 'fuerte aquí',
			felt: 'se nota aquí',
			angles: (rising: string, mc: string) => `Aquí tu Ascendente estaría en ${rising} y tu Medio Cielo en ${mc}.`
		},
		download: { text: 'Lugares como texto', imageSub: 'PNG · el mapa y tus lugares', textSub: '.txt · tus lugares para cada tema' },
		share: { nativeTitle: 'Mi mapa de astrocartografía' },
		image: { brand: 'Astrocartografía' },
		reading: {
			more: 'Esta ciudad para otro tema',
			get: 'Obtener mi lectura de la ciudad',
			open: 'Abrir mi lectura de la ciudad',
			privacy: 'Tu carta (las posiciones de los planetas, nunca tu nombre ni tus datos de nacimiento) y el nombre de esta ciudad se envían a Claude de Anthropic para escribir la lectura. No se usan para entrenar, y no guardamos ninguno de los dos.'
		},
		pair: { show: 'Ver lugares para los dos', title: 'Lugares para los dos', sub: 'Países según su mejor ciudad para ambos: cerca de las líneas de cada uno.', back: 'Volver a mi mapa' },
		reflect: 'Para el autoconocimiento: las líneas describen tendencias que los astrólogos ven en los lugares, no un consejo para mudarte o viajar.'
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
					'En el minuto en que naciste, cada planeta **salía** en algún lugar de la Tierra, **se ponía** en otro, estaba **en el cenit** a lo largo de un meridiano y **en el nadir** a lo largo del meridiano opuesto. Al unir esos lugares salen cuatro líneas por planeta.',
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
			{ q: '¿NatalView es gratis?', a: 'Sí. La carta, la tabla completa de posiciones y la lectura de esta página son gratis, y no hace falta registrarse.' },
			{ q: '¿Necesito mi hora exacta de nacimiento?', a: 'Para el Ascendente y las casas, sí: el Ascendente cambia más o menos cada dos horas. Sin la hora ves de todos modos cada planeta en su signo: basta con marcar “No sé la hora de nacimiento”.' },
			{ q: '¿Qué zodiaco y qué sistema de casas usa?', a: 'El zodiaco tropical y las casas Placidus, como en la mayor parte de la astrología occidental. En Ajustes puedes cambiar al zodiaco sideral o a otro sistema de casas, como Signos enteros, Koch o Iguales.' },
			{ q: '¿Qué precisión tiene la carta?', a: 'Las posiciones vienen de Swiss Ephemeris, los mismos datos que usa el software profesional de astrología, para el minuto y el lugar exactos de tu nacimiento, con la zona horaria y el horario de verano de esa fecha.' },
			{ q: '¿Se guardan mis datos de nacimiento?', a: 'No. Tu carta se calcula en tu navegador, y tu fecha, hora y lugar de nacimiento y tu nombre nunca salen de él. Una lectura envía solo la carta calculada, y no se guarda nada.' }
		],
		pair: [
			{ q: '¿Cómo funciona aquí la compatibilidad?', a: 'Se calculan las dos cartas natales y se colocan una junto a la otra. Los aspectos entre los planetas de una persona y los de la otra muestran dónde todo fluye con facilidad y dónde hay roces, tal como se lee la sinastría en astrología.' },
			{ q: '¿Hacen falta las dos horas exactas de nacimiento?', a: 'Ayuda, pero no es obligatorio. Sin la hora, el Ascendente y las casas de esa persona quedan fuera, pero los planetas se comparan igualmente.' },
			{ q: '¿Es gratis?', a: 'Sí. Las dos cartas, la tabla de aspectos entre ellas y la lectura de esta página son gratis, sin registro.' },
			{ q: '¿Se guarda algo?', a: 'No. Las dos cartas se calculan en tu navegador, y no se guarda nada de ninguna de las dos personas en ningún servidor. Una lectura envía solo las cartas calculadas, y no se guarda nada.' }
		],
		vedic: [
			{ q: '¿Cuál de los dos es el correcto?', a: 'Los dos, para lo que miden. El zodiaco occidental sigue las estaciones; el védico, las estrellas. La astrología occidental lee el primero y el Jyotish siempre ha leído el segundo.' },
			{ q: '¿Necesito mi hora de nacimiento?', a: 'Para el Ascendente, sí: cambia más o menos cada dos horas. El Sol no la necesita, y la Luna solo rara vez, el día en que cambia de signo. Sin la hora, las casas se cuentan desde el signo de la Luna (Chandra lagna).' },
			{ q: '¿Por qué mi Sol se mueve y mi Ascendente no?', a: 'Cada punto se mueve solo si está en los primeros 24° de su signo occidental. Tus puntos están en grados distintos, así que pueden caer de forma distinta.' },
			{ q: '¿Se guarda algo?', a: 'No. Tu carta se calcula en tu navegador y tus datos de nacimiento nunca salen de él. Una lectura envía solo la carta calculada, y no se guarda nada.' },
			{ q: '¿Qué ayanamsa y qué casas usa?', a: 'La ayanamsa Lahiri, la más usada en la India, y casas de signos enteros, como en el Jyotish clásico.' },
			{ q: '¿Qué son los periodos (dashas)?', a: 'El sistema de dashas Vimshottari divide la vida en periodos, cada uno regido por un planeta. La página muestra el periodo en el que estás ahora, su subperiodo y cuándo termina ese subperiodo.' }
		],
		astro: [
			{ q: '¿Qué es la astrocartografía?', a: 'Un mapa del mundo de tu carta natal: las líneas donde cada planeta salía, se ponía, estaba en el cenit o en el nadir en el minuto en que naciste. Los astrólogos lo usan para pensar en lugares donde vivir, trabajar o viajar.' },
			{ q: '¿Necesito mi hora exacta de nacimiento?', a: 'Sí. La Tierra gira un grado cada cuatro minutos, así que 4 minutos de error mueven cada línea unos 100 km en el ecuador. Sin la hora no hay mapa.' },
			{ q: '¿A qué distancia de una línea cuenta?', a: 'A menos de unos 300 km una línea suele considerarse fuerte, y hasta unos 700 km todavía se nota. Más allá no aparece en la lista de una ciudad.' },
			{ q: '¿Debería mudarme por una línea?', a: 'No. Las líneas describen tendencias que los astrólogos ven en los lugares, para el autoconocimiento. Una mudanza depende de mucho más que de un mapa.' },
			{ q: '¿Se envía algo a algún sitio?', a: 'Para el mapa, no: se dibuja en tu navegador a partir de datos cartográficos que vienen con la web, y tus datos de nacimiento y las ciudades que consultas nunca salen de él. Solo cuando pides la lectura de una ciudad, las posiciones de los planetas de tu carta y el nombre de esa ciudad se envían a Claude de Anthropic para escribirla, nunca tu nombre ni tus datos de nacimiento.' }
		]
	}
};

export default es;
